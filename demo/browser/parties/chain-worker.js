// The module worker of the chain of the page. The first message is `{type: 'boot', module, wasm}`: the URL of `zcash_devchain.js`
// and of its `.wasm` file. The next messages are handled by `chain-worker-core.js`.
import { attachChain } from './chain-worker-core.js';

let handle = null;
self.onmessage = async (event) => {
  const msg = event.data;
  if (msg.type === 'boot') {
    try {
      const mod = await import(msg.module);
      await mod.default({ module_or_path: msg.wasm });
      handle = attachChain(mod, (m) => self.postMessage(m));
      self.postMessage({ type: 'reply', id: msg.id, ok: true, value: null });
    } catch {
      self.postMessage({ type: 'reply', id: msg.id, ok: false, error: { code: 'BootFailed' } });
    }
    return;
  }
  if (handle) handle(msg);
};
