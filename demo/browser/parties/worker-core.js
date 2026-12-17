// The code of one worker, free of the way that the module is loaded. `attach` gets the functions of the module (`wasm`) and
// `post`, the function that sends a message to the page. It returns the function that handles a message of the page.
//
// A worker holds one instance of the module. The instance hosts some parties (a part of the world), or the wallet functions
// only (the wallet worker). A message and its answer hold plain values: strings, numbers and bytes.

import { scanVoter, chainTip, chainFacts } from './scan.js';

const hexBytes = (h) => Uint8Array.from(h.match(/../g).map((b) => parseInt(b, 16)));

export function attach(wasm, post, extras = {}) {
  // The viewing keys of the voters (public data) and the last scan of each voter. A scan holds the coins of a voter with their
  // paths, so it stays in this worker.
  const viewing = new Map();
  const scans = new Map();
  // The spending keys of the voters of the seed (test data). They stay in this worker: no message carries one.
  let spendingKeys = null;
  let nextRemote = 1;
  const remote = new Map(); // rid -> {resolve, reject}
  let running = false;
  let tickMs = 1000;
  let lastSeq = 0;
  let ticks = 0;

  // The function that the module calls for a request to another worker or to the chain. It goes to the page.
  function link(authority, method, path, headers, body, timeoutMs, maxResponse) {
    return new Promise((resolve, reject) => {
      const rid = nextRemote++;
      remote.set(rid, { resolve, reject });
      post({ type: 'remote', rid, authority, method, path, headers, body, timeoutMs, maxResponse });
    });
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // One step of time for the parties of this worker, then the loop waits for the rest of the interval. A tick that takes
  // longer than the interval is followed at once by the next one, and the next tick reads the new tip: it catches up.
  async function tickLoop() {
    while (running) {
      const t0 = Date.now();
      let report = null;
      try {
        report = await wasm.tick();
        ticks++;
        const list = await wasm.events(lastSeq);
        if (list.length > 0) {
          lastSeq = list[list.length - 1].seq;
          post({ type: 'events', list });
        }
      } catch (e) {
        post({ type: 'tick-error', error: describe(e) });
      }
      post({ type: 'ticked', report, ms: Date.now() - t0 });
      const wait = Math.max(0, tickMs - (Date.now() - t0));
      await sleep(wait);
    }
  }

  // An error of the module is `{code, detail?}`. Any other error is reported by its name only.
  function describe(e) {
    if (e && typeof e === 'object' && 'code' in e) return e;
    // The message of an error of the engine (a panic, a limit) holds no secret of the party.
    return { code: e && e.name ? String(e.name) : 'WorkerError', message: e && e.message ? String(e.message).slice(0, 300) : undefined };
  }

  async function handle(msg) {
    const reply = (value) => post({ type: 'reply', id: msg.id, ok: true, value });
    const fail = (e) => post({ type: 'reply', id: msg.id, ok: false, error: describe(e) });
    try {
      switch (msg.type) {
        case 'prepare':
          return reply(wasm.prepare(msg.options, msg.hosts, msg.seed));
        case 'finish':
          await wasm.finish(msg.public, link, msg.seed);
          return reply(null);
        case 'warm':
          return reply(wasm.warm_up(msg.suite, msg.voters));
        case 'fund_start':
          return reply(wasm.fund_start(msg.mnemonic, msg.public, msg.maxVoters, msg.seed));
        case 'fund_step':
          return reply(await wasm.fund_step());
        case 'fund_peek':
          return reply(await wasm.fund_peek());
        case 'serve':
          return reply(await wasm.serve_remote(msg.authority, msg.method, msg.path, msg.headers, msg.body));
        case 'request':
          return reply(await wasm.request(msg.party, msg.method, msg.path, msg.headers, msg.body));
        case 'stop':
          await wasm.stop(msg.party);
          return reply(null);
        case 'start':
          await wasm.start(msg.party);
          return reply(null);
        case 'run':
          tickMs = msg.tickMs ?? tickMs;
          if (!running) {
            running = true;
            tickLoop();
          }
          return reply(null);
        case 'pause':
          running = false;
          return reply(null);
        case 'stats':
          // The wallet worker has no world, so it has no busy times.
          return reply({ memory: wasm.memory_bytes(), busy: await wasm.party_times().catch(() => ({})), ticks });
        case 'wallet': {
          // The wallet functions of the module. The optional last argument of `make_ballot` and `verify_result` is a
          // callback: the worker sends each value to the page as a progress message.
          const args = msg.args.slice();
          // The wallet functions of the shielded module take the name of a voter in place of the key and the scan. This worker
          // holds both: the spending key (test data) and the last scan of the voter. Neither one leaves the worker.
          if (msg.fn === 'make_ballot_shielded' || msg.fn === 'shielded_voter_info') {
            const name = args[1];
            const scan = scans.get(name);
            if (!scan) return fail({ code: 'sync_needed' });
            const key = spendingKeys?.get(name);
            if (!key) return fail({ code: 'sync_key_rejected' });
            args.splice(1, 1, hexBytes(key), scan.snapshot);
          }
          if (msg.progress) args.push((value) => post({ type: 'progress', id: msg.id, value }));
          return reply(wasm[msg.fn](...args));
        }
        case 'remote-reply': {
          const p = remote.get(msg.rid);
          remote.delete(msg.rid);
          if (!p) return;
          if (msg.ok) p.resolve(msg.response);
          else p.reject(new Error(msg.error));
          return;
        }
        case 'tip':
          return reply(await chainTip(async (path, body) => (await link('chain.local', 'POST', path, [], body, 30000, 0)).body));
        case 'chain_facts': {
          // The facts of the chain for a verifier. Any viewing key serves: the facts do not depend on it.
          const fvk = viewing.values().next().value;
          if (!fvk) return fail({ code: 'sync_key_rejected' });
          const chain = async (path, body) => (await link('chain.local', 'POST', path, [], body, 30000, 0)).body;
          return reply(await chainFacts({ scan: extras.scan, fvk, chain, anchor: msg.anchor }));
        }
        case 'seed_voters':
          viewing.clear();
          for (const v of msg.voters) viewing.set(v.name, v.fvk);
          if (extras.loadKeys) spendingKeys = new Map((await extras.loadKeys()).voters.map((k) => [k.name, k.spending_key]));
          return reply(null);
        case 'sync': {
          const fvk = viewing.get(msg.name);
          if (!fvk) return fail({ code: 'sync_key_rejected' });
          const chain = async (path, body) => {
            const r = await link('chain.local', 'POST', path, [], body, 30000, 0);
            return r.body;
          };
          const onEvent = (value) => post({ type: 'progress', id: msg.id, value });
          const result = await scanVoter({ scan: extras.scan, fvk, chain, to: msg.to ?? undefined, onEvent });
          scans.set(msg.name, result);
          return reply({ snapshot_height: result.snapshot_height, balance: result.balance, balance_zat: result.snapshot.notes.reduce((s, n) => s + n.value, 0), notes: result.notes, anchor: result.snapshot.anchor, unspent_notes: result.snapshot.notes.length });
        }
        case 'close':
          running = false;
          return reply(null);
        default:
          return fail({ code: 'UnknownMessage' });
      }
    } catch (e) {
      fail(e);
    }
  }
  return handle;
}
