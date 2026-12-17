// The chain of the page in a worker of its own. The module of zcash-devchain (`mod`, with `WasmChain`) is loaded and started by
// the caller. `post` sends a message to the page. The function that this file returns handles one message of the page.
//
// The messages: `init` (starts the chain: from a snapshot with every check and a progress message for each block, or a funded
// chain), `fetch` (the gRPC-web function of the chain), `rpc` (the JSON-RPC function) and `mine`. Each reply carries the tip.

export function attachChain(mod, post) {
  let chain = null;
  // The blocks come from a timer of this worker, so a page that is slow to answer does not slow the chain.
  let timer = null;
  let lastTime = 0;
  return async function handle(m) {
    const reply = (value) => post({ type: 'reply', id: m.id, ok: true, value });
    try {
      switch (m.type) {
        case 'init': {
          if (m.snapshot) {
            // The funded wallet of the seed pays the parties: the funded chain of the same entropy has its phrase.
            const funded = mod.WasmChain.funded(m.faucetEntropy, m.preset);
            const phrase = funded.phrase();
            funded.free();
            const progress = (done, total) => post({ type: 'progress', id: m.id, value: { done, total } });
            chain = mod.WasmChain.importSnapshotWithProgress(m.snapshot, progress);
            chain.attachWallet(phrase);
            return reply({ phrase, tip: chain.tipHeight() });
          }
          chain = mod.WasmChain.funded(m.entropy, m.preset);
          return reply({ phrase: chain.phrase(), tip: chain.tipHeight() });
        }
        case 'fetch':
          return reply({ body: chain.fetch(m.path, m.body), tip: chain.tipHeight() });
        case 'rpc':
          return reply({ text: chain.rpc(m.request, m.now), tip: chain.tipHeight() });
        case 'start': {
          if (timer === null) {
            lastTime = Math.max(m.time, lastTime);
            timer = setInterval(() => {
              lastTime = Math.max(Math.floor(Date.now() / 1000), lastTime + 1);
              try {
                chain.mine(1, lastTime);
                post({ type: 'tip', tip: chain.tipHeight() });
              } catch (e) {
                post({ type: 'tip-error', error: { code: e && e.name ? String(e.name) : 'ChainError' } });
              }
            }, m.ms);
          }
          return reply({ tip: chain.tipHeight() });
        }
        case 'stop':
          if (timer !== null) clearInterval(timer);
          timer = null;
          return reply({ tip: chain.tipHeight() });
        case 'mine':
          chain.mine(m.n, m.time);
          return reply({ tip: chain.tipHeight() });
        default:
          return post({ type: 'reply', id: m.id, ok: false, error: { code: 'UnknownMessage' } });
      }
    } catch (e) {
      // The message of an error of the chain holds no secret.
      post({ type: 'reply', id: m.id, ok: false, error: { code: e && e.name ? String(e.name) : 'ChainError', message: e && e.message ? String(e.message).slice(0, 300) : undefined } });
    }
  };
}
