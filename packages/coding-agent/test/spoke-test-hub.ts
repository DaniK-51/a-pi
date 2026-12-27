/**
 * A minimal WebSocket hub for spoke tests: enough RFC 6455 server to accept one or more spoke
 * connections, read their JSON frames, and answer with hub-shaped frames (`registered`, `error`,
 * `action`, `ping`). No dependencies: the handshake and frame codec are hand-rolled like
 * `hub.mjs` and `test-hub.sh` in the a-pi-hub repository.
 */

import { createHash, randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export interface FakeHubConnection {
	/** JSON messages received on this connection, in order. */
	messages: unknown[];
	/** True once the socket has closed (from either side). */
	closed: boolean;
	send(message: unknown): void;
	close(): void;
}

export interface FakeHub {
	/** ws:// URL a spoke dials. */
	url: string;
	/** Connections in the order they opened. */
	connections: FakeHubConnection[];
	/** Every JSON message received, with its connection. */
	received: Array<{ connection: FakeHubConnection; message: unknown }>;
	/** The `register` messages received, in order. */
	registers: Array<Record<string, unknown>>;
	/** Send `{kind: "action", aid, action, params}` and resolve with the matching ack result. */
	request(connection: FakeHubConnection, action: string, params: unknown): Promise<unknown>;
	/** Wait until `predicate` matches something received; returns the match. */
	waitFor<T>(predicate: () => T | undefined, label: string): Promise<T>;
	close(): Promise<void>;
}

export interface FakeHubOptions {
	/** Answer `register` frames with `registered` (default) or with an `error` frame plus a
	 * socket close, like the real hub does when it refuses a registration. */
	onRegister?: "registered" | "error";
}

/** Start a fake hub on a random localhost port. Close it in afterEach. */
export async function startFakeHub(options: FakeHubOptions = {}): Promise<FakeHub> {
	const onRegister = options.onRegister ?? "registered";
	const server: Server = createServer((_req, res) => {
		res.writeHead(404);
		res.end();
	});
	const sockets = new Set<Socket>();
	server.on("connection", (socket) => {
		sockets.add(socket);
		socket.on("close", () => sockets.delete(socket));
	});

	const received: Array<{ connection: FakeHubConnection; message: unknown }> = [];
	const registers: Array<Record<string, unknown>> = [];
	const connections: FakeHubConnection[] = [];
	const acks = new Map<string, (result: unknown) => void>();
	const waiters: Array<{ predicate: () => unknown; resolve: (value: unknown) => void }> = [];

	const notify = () => {
		for (const waiter of waiters.splice(0)) {
			const match = waiter.predicate();
			if (match !== undefined) waiter.resolve(match);
			else waiters.push(waiter);
		}
	};

	const makeConnection = (socket: Socket): FakeHubConnection => {
		const connection: FakeHubConnection = {
			messages: [],
			closed: false,
			send(message: unknown) {
				writeFrame(socket, 0x1, Buffer.from(JSON.stringify(message)));
			},
			close() {
				writeFrame(socket, 0x8, Buffer.alloc(0));
				socket.end();
			},
		};
		socket.on("close", () => {
			connection.closed = true;
		});
		let buffer = Buffer.alloc(0);
		socket.on("data", (chunk) => {
			buffer = Buffer.concat([buffer, chunk]);
			for (;;) {
				const frame = readFrame(buffer);
				if (!frame) break;
				buffer = buffer.subarray(frame.frameBytes);
				if (frame.opcode === 0x8) {
					socket.end();
					return;
				}
				if (frame.opcode === 0x9) {
					writeFrame(socket, 0xa, frame.payload);
					continue;
				}
				if (frame.opcode !== 0x1) continue;
				let message: unknown;
				try {
					message = JSON.parse(frame.payload.toString("utf8"));
				} catch {
					continue;
				}
				connection.messages.push(message);
				received.push({ connection, message });
				const kind = (message as { kind?: unknown }).kind;
				if (kind === "register") {
					registers.push(message as Record<string, unknown>);
					if (onRegister === "registered") {
						connection.send({ kind: "registered", sessionId: (message as { sessionId?: unknown }).sessionId });
					} else {
						connection.send({ kind: "error", error: "rejected by test hub" });
						socket.end();
					}
				} else if (kind === "ping") {
					connection.send({ kind: "pong", t: (message as { t?: unknown }).t });
				} else if (kind === "ack") {
					const aid = String((message as { aid?: unknown }).aid);
					const resolve = acks.get(aid);
					if (resolve) {
						acks.delete(aid);
						resolve((message as { result?: unknown }).result);
					}
				}
				notify();
			}
		});
		return connection;
	};

	server.on("upgrade", (req, socket) => {
		const key = req.headers["sec-websocket-key"];
		if (typeof key !== "string" || !key) {
			socket.destroy();
			return;
		}
		const accept = createHash("sha1")
			.update(key + WS_GUID)
			.digest("base64");
		socket.write(
			"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
				`Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
		);
		connections.push(makeConnection(socket as Socket));
	});

	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	const port = (server.address() as AddressInfo).port;

	return {
		url: `ws://127.0.0.1:${port}/spoke`,
		connections,
		received,
		registers,
		request(connection, action, params) {
			const aid = randomUUID();
			return new Promise((resolve, reject) => {
				const timeout = setTimeout(() => reject(new Error(`no ack for ${action} (aid ${aid})`)), 10_000);
				timeout.unref?.();
				acks.set(aid, (result) => {
					clearTimeout(timeout);
					resolve(result);
				});
				connection.send({ kind: "action", aid, action, params });
			});
		},
		waitFor<T>(predicate: () => T | undefined, label: string): Promise<T> {
			return new Promise((resolve, reject) => {
				const timeout = setTimeout(() => reject(new Error(`timed out waiting for ${label}`)), 10_000);
				timeout.unref?.();
				waiters.push({
					predicate,
					resolve: (value) => {
						clearTimeout(timeout);
						// The waiter's predicate is the caller's `() => T | undefined`.
						resolve(value as T);
					},
				});
				notify();
			});
		},
		async close() {
			for (const socket of sockets) socket.destroy();
			await new Promise<void>((resolve) => server.close(() => resolve()));
		},
	};
}

/** Write one unmasked server-to-client frame. */
function writeFrame(socket: Socket, opcode: number, payload: Buffer): void {
	if (socket.destroyed) return;
	const header: number[] = [0x80 | opcode];
	if (payload.length < 126) {
		header.push(payload.length);
	} else if (payload.length < 65536) {
		header.push(126, (payload.length >> 8) & 0xff, payload.length & 0xff);
	} else {
		header.push(127);
		for (let shift = 56; shift >= 0; shift -= 8) header.push((payload.length / 2 ** shift) & 0xff);
	}
	socket.write(Buffer.concat([Buffer.from(header), payload]));
}

interface ReadFrame {
	opcode: number;
	payload: Buffer;
	frameBytes: number;
}

/** Read one client frame (masked, per RFC 6455); undefined when the buffer holds a partial frame. */
function readFrame(buffer: Buffer): ReadFrame | undefined {
	if (buffer.length < 2) return undefined;
	const opcode = buffer[0] & 0x0f;
	const masked = (buffer[1] & 0x80) !== 0;
	let length = buffer[1] & 0x7f;
	let offset = 2;
	if (length === 126) {
		if (buffer.length < offset + 2) return undefined;
		length = buffer.readUInt16BE(offset);
		offset += 2;
	} else if (length === 127) {
		if (buffer.length < offset + 8) return undefined;
		length = Number(buffer.readBigUInt64BE(offset));
		offset += 8;
	}
	const maskBytes = masked ? 4 : 0;
	if (buffer.length < offset + maskBytes + length) return undefined;
	const mask = masked ? buffer.subarray(offset, offset + 4) : undefined;
	offset += maskBytes;
	const payload = Buffer.from(buffer.subarray(offset, offset + length));
	if (mask) {
		for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
	}
	return { opcode, payload, frameBytes: offset + length };
}
