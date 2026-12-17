// The module worker of a page. The first message is `{type: 'boot', module, wasm}`: the URL of the JavaScript file that
// `wasm-pack build --target web` made, and the URL of its `.wasm` file. The next messages are handled by `worker-core.js`.
import { attach } from './worker-core.js';
import { wrapPayer } from './record-payer.js';

let handle = null;
self.onmessage = async (event) => {
  const msg = event.data;
  if (msg.type === 'boot') {
    try {
      const wasm = await import(msg.module);
      await wasm.default({ module_or_path: msg.wasm });
      // The wallet scan of zcash-devchain, for the worker of the wallet. It is a second module with its own memory.
      let scan = null;
      if (msg.scan) {
        scan = await import(msg.scan.module);
        await scan.default({ module_or_path: msg.scan.wasm });
      }
      // The wallet worker reads the test keys of the voters from the folder of the seed itself.
      const loadKeys = msg.seedFolder ? async () => (await fetch(`${msg.seedFolder}/voters-test-spending-keys.json`)).json() : null;
      // The module that builds the Zcash transaction of a voter who records the ballot himself. Its proving key (about 4 s) is
      // built at the first use.
      let recordModule = null;
      const loadRecord = msg.record
        ? async () => {
            if (!recordModule) {
              recordModule = await import(msg.record.module);
              await recordModule.default({ module_or_path: msg.record.wasm });
            }
            return recordModule;
          }
        : null;
      const makePayer = loadRecord ? async () => wrapPayer(new (await loadRecord()).RecordPayer()) : null;
      handle = attach(wasm, (m) => self.postMessage(m), { scan, loadKeys, makePayer, loadRecord });
      self.postMessage({ type: 'reply', id: msg.id, ok: true, value: null });
    } catch (e) {
      self.postMessage({ type: 'reply', id: msg.id, ok: false, error: { code: 'BootFailed' } });
    }
    return;
  }
  if (handle) handle(msg);
};
