<p align="center">
  <a href="https://github.com/DaniK-51/a-pi">
    <img alt="a-pi logo" src="https://pi.dev/logo-auto.svg" width="128">
  </a>
</p>
<p align="center">
  <a href="https://discord.com/invite/3cU7Bz4UPx"><img alt="Discord" src="https://img.shields.io/badge/discord-community-5865F2?style=flat-square&logo=discord&logoColor=white" /></a>
  <a href="https://www.npmjs.com/package/@danik-51/a-pi-coding-agent"><img alt="npm" src="https://img.shields.io/npm/v/@danik-51/a-pi-coding-agent?style=flat-square" /></a>
</p>

> New issues and PRs from new contributors are auto-closed by default. Maintainers review auto-closed issues daily. See [CONTRIBUTING.md](CONTRIBUTING.md).

# A-Pi

A-Pi is a minimal, extensible agent harness that you can make your own.

Adapt A-Pi to your workflows, not the other way around. Customize A-Pi with [extensions](packages/coding-agent/docs/extensions.md), [skills](packages/coding-agent/docs/skills.md), [prompt templates](packages/coding-agent/docs/prompt-templates.md), and [themes](packages/coding-agent/docs/themes.md). Bundle them as [A-Pi packages](packages/coding-agent/docs/packages.md) and share via npm or git.

A-Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask A-Pi to build what you want, or install a package that does it your way.

Use A-Pi [interactively](packages/coding-agent/docs/usage.md), automate it in [print or JSON mode](packages/coding-agent/docs/cli.md), control it over [RPC](packages/coding-agent/docs/rpc.md), or build apps with the [A-Pi TypeScript SDK](packages/coding-agent/docs/sdk.md). See [OpenClaw](https://github.com/OpenClaw/OpenClaw) for a real-world integration.

## Getting started

Install the command-line interface:

```bash
curl -fsSL https://pi.dev/install.sh | sh
```

On Windows:

```shell
powershell -c "irm https://pi.dev/install.ps1 | iex"
```

The installer pins all dependencies and updates A-Pi with `a-pi update`. Alternatively, install directly with npm, which does not pin transitive dependencies:

```bash
npm install -g --ignore-scripts @danik-51/a-pi-coding-agent
```

A-Pi requires Node.js 22.19 or newer. The macOS, Linux, and Windows installers can install it if needed. A-Pi does not require dependency lifecycle scripts for a normal npm installation.

Start A-Pi in the directory where you want it to work:

```bash
cd /path/to/project
a-pi
```

For a built-in AI provider, run `/login` inside A-Pi to connect a subscription or API key. Then give A-Pi a task.

See the [documentation](https://pi.dev/docs/latest) for full setup and usage instructions, or [visit pi.dev](https://pi.dev) for demos.

## Session hub

A-Pi is a spoke of the [a-pi-hub](https://github.com/DaniK-51/a-pi-hub) session manager: every run
registers itself with the hub over WebSocket, and hub clients can see the transcript and live
events and drive the session (prompts, steer, follow-up, abort, and the other session operations)
through the hub's API. Without a hub A-Pi works like plain pi.

Connection settings come from the environment (`A_PI_HUB_URL`, `A_PI_HUB_TOKEN`) and fall back to
the hub's config file `~/.config/a-pi-hub/env` (`A_PI_HUB_URL`, `A_PI_HUB_SPOKE_TOKEN`), written by
the a-pi-hub installer. A plain `a-pi` run therefore connects to the hub on its own, even from a
shell or launcher that never saw the hub's environment. Set `A_PI_SPOKE=off` to opt out. See
[Session Hub](packages/coding-agent/docs/environment-variables.md#session-hub-spoke) for the full
contract.

## Run with Nix

```bash
nix run github:DaniK-51/a-pi/stable
```

`stable` points at the latest release. Install it with `nix profile add github:DaniK-51/a-pi/stable` and update with `nix profile upgrade a-pi`. Use a release tag such as `github:DaniK-51/a-pi/v1.0.0` to pin a version, or `github:DaniK-51/a-pi` for unreleased changes on `main`. Nix builds A-Pi from source.

Supports ARM64 and x86-64 on Linux and macOS. Use `nix build .` or `nix run .` to build or run your checkout.

Nix builds are offline, so the bundled model data comes from a pi.dev model catalog revision pinned in `nix/model-catalog.json`. At runtime, A-Pi still overlays newer catalog data from pi.dev as usual. The Nix workflow replaces the pin on `main` when it no longer matches the checkout, for example after a provider is added or gains a new model type. To refresh it by hand:

```bash
npm run update:model-catalog-pin
```

## Packages

This monorepo contains the A-Pi CLI and its supporting libraries.

| Package | Description |
|---------|-------------|
| **[@danik-51/chord](packages/chord)** | Object runtime for apps across processes: contracts, documents, a store, links, plugins with hot reload, HTTP, workers, web and terminal clients |
| **[@danik-51/a-pi-telemetry](packages/telemetry)** | Vendor-neutral telemetry contracts, reference adapter, conformance tests, and typed schemas |
| **[@danik-51/a-pi-ai](packages/ai)** | Unified multi-provider LLM API (OpenAI, Anthropic, Google, etc.) |
| **[@danik-51/a-pi-durable](packages/durable)** | Durable conversation, task, and document runtime |
| **[@danik-51/a-pi-agent-core](packages/agent)** | Agent runtime with tool calling and state management |
| **[@danik-51/a-pi-coding-agent](packages/coding-agent)** | Interactive coding agent CLI |
| **[@danik-51/a-pi-tui](packages/tui)** | Terminal UI library with differential rendering |

For Slack/chat automation and workflows see [DaniK-51/a-pi-chat](https://github.com/DaniK-51/a-pi-chat).

## Permissions & Containerization

A-Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default, it runs with the permissions of the user and process that launched it.

If you need stronger boundaries, containerize or sandbox A-Pi. See [packages/coding-agent/docs/containerization.md](packages/coding-agent/docs/containerization.md) for three patterns:

- **Gondolin extension**: keep `a-pi` and provider auth on the host while routing built-in tools and `!` commands into a local Linux micro-VM.
- **Plain Docker**: run the whole `a-pi` process in a local container for simple isolation.
- **OpenShell**: run the whole `a-pi` process in a policy-controlled sandbox.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and [AGENTS.md](AGENTS.md) for project-specific rules (for both humans and agents).  Longer term plans for A-Pi can also be found in [RFCs](https://rfc.earendil.com/keyword/a-pi).

## Development

```bash
npm install --ignore-scripts  # Install all dependencies without running lifecycle scripts
npm run build         # Refresh model data, then build all packages
npm run build:offline # Rebuild using existing model data without network access
npm run check         # Lint, format, and type check
./test.sh            # Run tests (skips LLM-dependent tests without API keys)
./a-pi-test.sh         # Run a-pi from sources (can be run from any directory)
```

### Using local packages outside the monorepo

Build every public package into one coherent local artifact set:

```bash
npm run pack:packages -- --out .artifacts/a-pi-packages
```

This refreshes model data before building `a-pi-ai`. To avoid network access when
model data is already hydrated, pass `--offline-model-data`.

Then configure an external project to consume one package and resolve all of
its A-Pi dependencies from the same artifact set. npm is the default:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/a-pi-packages/manifest.json \
  --consumer ../my-project \
  --package @danik-51/a-pi-durable \
  --package @danik-51/a-pi-agent-core
cd ../my-project
npm install --ignore-scripts
```

For a pnpm project, point `--consumer` at the workspace root:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/a-pi-packages/manifest.json \
  --consumer ../my-project \
  --package @danik-51/a-pi-agent-core \
  --package-manager pnpm
cd ../my-project
pnpm install --ignore-scripts
```

Repeat `--package` for each direct dependency. The command updates the
consumer's `package.json` with content-addressed local `file:` references. It
writes transitive overrides to `package.json` for npm or `pnpm-workspace.yaml`
for pnpm. Keep the artifact directory available while installing or updating
the consumer. Re-run both commands after changing A-Pi source.

## Building standalone binaries from release source

GitHub releases include a versioned source archive covered by the release's `SHA256SUMS` file. Extract it and run the same build script used for the official standalone binaries:

```bash
VERSION="<release-version>"
tar -xzf "a-pi-${VERSION}-source.tar.gz"
cd "a-pi-${VERSION}"
./scripts/build-binaries.sh --offline-model-data --platform linux-x64 --out "$PWD/out"
```

The archive includes release model data and native prebuilds. `--offline-model-data` uses that model data without refreshing provider catalogs. The script installs dependencies and builds the executable with its runtime assets; pass `--skip-install` if dependencies are already provided.

## Supply-chain hardening

We treat npm dependency changes as reviewed code changes.

- Direct external dependencies are pinned to exact versions. Internal workspace packages remain version-ranged.
- `.npmrc` sets `save-exact=true` and `min-release-age=2` to avoid same-day dependency releases during npm resolution.
- `package-lock.json` is the dependency ground truth. Pre-commit blocks accidental lockfile commits unless `PI_ALLOW_LOCKFILE_CHANGE=1` is set.
- `npm run check` verifies pinned direct deps, native TypeScript import compatibility, and the generated coding-agent install lock.
- The pi.dev installer installs from `packages/coding-agent/install-lock/`, generated from the root lockfile, to pin transitive deps. The npm package does not pin transitive deps.
- Local release smoke tests and npm publication use the same tarball packer; npm publishes the validated tarballs rather than repacking workspace directories.
- Local release installs, documented npm installs, and `a-pi update --self` use `--ignore-scripts` where supported.
- CI installs with `npm ci --ignore-scripts`, and a scheduled GitHub workflow runs `npm audit --omit=dev` plus `npm audit signatures --omit=dev`.
- Install lock generation has an explicit allowlist for dependency lifecycle scripts; new lifecycle-script deps fail checks until reviewed.

## Share your OSS coding agent sessions

If you use A-Pi or other coding agents for open source work, please share your sessions.

Public OSS session data helps improve coding agents with real-world tasks, tool use, failures, and fixes instead of toy benchmarks.

For the full explanation, see [this post on X](https://x.com/badlogicgames/status/2037811643774652911).

To publish sessions, use [`badlogic/pi-share-hf`](https://github.com/badlogic/pi-share-hf). Read its README.md for setup instructions. All you need is a Hugging Face account, the Hugging Face CLI, and `pi-share-hf`.

You can also watch [this video](https://x.com/badlogicgames/status/2041151967695634619), where I show how I publish my `pi-mono` sessions.

I regularly publish my own `pi-mono` work sessions here:

- [badlogicgames/pi-mono on Hugging Face](https://huggingface.co/datasets/badlogicgames/pi-mono)

## License

MIT

### Forks and the Google AI Ultra plan sign-in

a-pi's Google AI Ultra plan sign-in uses a Google OAuth client that Google approved for a-pi only (`PI_GOOGLE_AI_ULTRA_CLIENT` in [`packages/coding-agent/src/core/client-identity.ts`](packages/coding-agent/src/core/client-identity.ts)). Forks and other apps built on a-pi's packages must register their own Google OAuth client and replace a-pi's. `@danik-51/a-pi-ai` ships no client; see "OAuth Providers" in [`packages/ai/README.md`](packages/ai/README.md#oauth-providers).

<p align="center">
  <a href="https://pi.dev">pi.dev</a> domain graciously donated by
  <br /><br />
  <a href="https://exe.dev"><img src="packages/coding-agent/docs/images/exy.png" alt="Exy mascot" width="48" /><br />exe.dev</a>
</p>
