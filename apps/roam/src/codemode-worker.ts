// The entry of a code-mode script's worker thread: a-pi-codemode's worker, loaded as `worker.ts` (`codemodeWorker`) says.
// In the release it is a bundle of its own (`dist/codemode-worker.js`): bundled, a-pi-codemode would look for its worker
// file next to the bundle that holds it, which is the session worker itself.
import "@earendil-works/a-pi-codemode/worker";
