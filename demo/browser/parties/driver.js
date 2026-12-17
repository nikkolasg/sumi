// The driver of the page: it starts the workers, splits the parties over them, carries the requests between them and to the
// chain, and gives the page one object. No dependency. The types are in `driver.d.ts`.
//
// What the driver does with the chain: a worker asks for the chain with a request to the authority `chain.local`, and the
// driver passes it to `chain.request`. The chain stays with the page. The wallet functions run in a worker of their own, so
// the proofs of a voter never wait behind a party.

const textEncoder = new TextEncoder();

/**
 * The chain of the page that zcash-devchain provides (`WasmChain` of its module). The chain gets a funded phrase, and a block
 * each `blockSeconds` until `close`. The page owns the chain: nothing else makes blocks.
 */
export function devChain(WasmChain, { entropy, blockSeconds = 1, preset = 'testnet-like' } = {}) {
  const chain = WasmChain.funded(entropy ?? crypto.getRandomValues(new Uint8Array(32)), preset);
  // The chain wants each block time above the time of the parent. The funded chain made 101 blocks one second apart.
  return chainObject(chain, blockSeconds, Math.floor(Date.now() / 1000) + 102);
}

/** The entropy of the funded wallet of the seeded demo chain. It is public test data (zcash-devchain, `devchain-seed`). */
export const FAUCET_ENTROPY = new TextEncoder().encode('zcash-devchain demo faucet entr!');

/**
 * Reads the files of a seeded chain from one folder: `demo-chain.snapshot` and `voters-public.json`. The folder name is the only
 * thing that tells which seed the demo uses. The keys of the voters are not read here: the wallet worker reads
 * `voters-test-spending-keys.json` from the same folder itself, and the page never holds them.
 */
export async function loadSeed(baseUrl, fetchFn = fetch) {
  const base = baseUrl.replace(/\/$/, '');
  const get = async (name) => {
    const r = await fetchFn(`${base}/${name}`);
    if (!r.ok) throw { code: 'SeedMissing', file: name };
    return r;
  };
  const [snapshot, voters] = await Promise.all([
    get('demo-chain.snapshot').then(async (r) => new Uint8Array(await r.arrayBuffer())),
    get('voters-public.json').then((r) => r.json()),
  ]);
  return { snapshot, voters, folder: base };
}

/** One worker of the chain, with the calls and the answers matched by number. */
class ChainChannel {
  constructor(worker) {
    this.worker = worker;
    this.next = 1;
    this.pending = new Map();
    this.progress = new Map();
    worker.onmessage = (e) => {
      const m = e.data ?? e;
      if (m.type === 'reply') {
        const p = this.pending.get(m.id);
        this.pending.delete(m.id);
        this.progress.delete(m.id);
        if (p) (m.ok ? p.resolve(m.value) : p.reject(m.error));
      } else if (m.type === 'progress') {
        this.progress.get(m.id)?.(m.value);
      } else if (m.type === 'tip') {
        this.onTip?.(m.tip);
      }
    };
  }

  call(msg, onProgress) {
    return new Promise((resolve, reject) => {
      const id = this.next++;
      this.pending.set(id, { resolve, reject });
      if (onProgress) this.progress.set(id, onProgress);
      this.worker.postMessage({ ...msg, id });
    });
  }
}

/**
 * The chain of the page in a worker of its own, restored from the snapshot of a seeded chain with every check. The page keeps
 * painting during the restore. The funded wallet of the seed pays the parties. `onProgress` gets
 * `{kind: 'chain_verifying', stage: 'start' | 'block' | 'done', done?, total?, blocks?, ms?}`.
 * `chainModule` is `{module, wasm}` (the URLs of `zcash_devchain.js` and its `.wasm` file), and `createChainWorker` makes the
 * worker (the default is a module worker from `chain-worker.js`; a test gives another).
 */
export async function seededChain(seed, { chainModule, createChainWorker, blockSeconds = 1, preset = 'testnet-like', onProgress = () => {} } = {}) {
  const make = createChainWorker ?? (async () => ({ worker: new Worker(new URL('./chain-worker.js', import.meta.url), { type: 'module' }), boot: { type: 'boot', module: chainModule.module, wasm: chainModule.wasm } }));
  const made = await make();
  const channel = new ChainChannel(made.worker ?? made);
  if (made.boot) await channel.call(made.boot);
  onProgress({ kind: 'chain_verifying', stage: 'start' });
  const t0 = Date.now();
  const started = await channel.call(
    { type: 'init', snapshot: seed.snapshot, faucetEntropy: FAUCET_ENTROPY, preset },
    ({ done, total }) => onProgress({ kind: 'chain_verifying', stage: 'block', done, total }),
  );
  onProgress({ kind: 'chain_verifying', stage: 'done', blocks: started.tip, ms: Date.now() - t0 });
  return workerChain(channel, started, blockSeconds, Math.floor(Date.now() / 1000));
}

/** The chain object of the driver, over a worker. The same shape as `chainObject`, with a tip that the last answer gave. */
function workerChain(channel, started, blockSeconds, startTime) {
  let tip = started.tip;
  // The worker of the chain makes the blocks and tells each new tip.
  channel.onTip = (h) => { tip = h; };
  let lastTime = startTime;
  const now = () => (lastTime = Math.max(Math.floor(Date.now() / 1000), lastTime + 1));
  let timer = null;
  return {
    kind: 'in-page',
    phrase: started.phrase,
    get blocks() {
      return tip - started.tip;
    },
    /** The JSON-RPC function of the chain. It is asynchronous because the chain is in a worker. */
    chain: {
      async rpc(request, at) {
        const r = await channel.call({ type: 'rpc', request, now: at });
        tip = r.tip;
        return r.text;
      },
    },
    async request(method, path, headers, body) {
      const r = await channel.call({ type: 'fetch', path, body });
      tip = r.tip;
      return { status: 200, headers: [], body: r.body };
    },
    tip: () => tip,
    mine(n = 1) {
      const time = now();
      lastTime += n - 1;
      channel.call({ type: 'mine', n, time }).then((r) => { tip = r.tip; }, () => {});
    },
    start() {
      // The timer is in the worker of the chain, not in this thread.
      channel.call({ type: 'start', ms: blockSeconds * 1000, time: now() }).then((r) => { tip = r.tip; }, () => {});
    },
    close() {
      channel.call({ type: 'stop' }).catch(() => {});
      channel.worker.terminate?.();
    },
  };
}

function chainObject(chain, blockSeconds, startTime) {
  let lastTime = startTime;
  const now = () => (lastTime = Math.max(Math.floor(Date.now() / 1000), lastTime + 1));
  let timer = null;
  return {
    kind: 'in-page',
    chain,
    phrase: chain.phrase(),
    blocks: 0,
    async request(method, path, headers, body) {
      return { status: 200, headers: [], body: chain.fetch(path, body) };
    },
    tip: () => chain.tipHeight(),
    mine(n = 1) {
      chain.mine(n, now());
      // The chain gives the n blocks the times t, t + 1, ... so the next block must be above the last of them.
      lastTime += n - 1;
      this.blocks += n;
    },
    start() {
      if (!timer) timer = setInterval(() => this.mine(1), blockSeconds * 1000);
    },
    close() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}

/** A chain server that speaks lightwalletd over gRPC-web, for example a gateway. The page needs a phrase to pay. */
export function urlChain(url) {
  const base = url.replace(/\/$/, '');
  return {
    kind: 'url',
    async request(method, path, headers, body) {
      const r = await fetch(base + path, {
        method: 'POST',
        headers: { 'content-type': 'application/grpc-web+proto', 'x-grpc-web': '1', accept: 'application/grpc-web+proto' },
        body,
      });
      return { status: r.status, headers: [...r.headers.entries()], body: new Uint8Array(await r.arrayBuffer()) };
    },
    close() {},
  };
}

/** The chain of the page that the module itself provides: a stand-in until the chain of the page answers the same requests. */
export function simChain(wasm) {
  wasm.chain_new();
  return {
    request: (method, path, headers, body) => wasm.chain_serve(method, path, headers, body),
    mine: (blocks = 1) => wasm.chain_mine(blocks),
    tip: () => wasm.chain_tip(),
  };
}

/** One worker, with the calls and the answers matched by number. */
class Channel {
  constructor(worker, name, driver) {
    this.worker = worker;
    this.name = name;
    this.driver = driver;
    this.next = 1;
    this.pending = new Map();
    this.progress = new Map();
    this.lastTick = Date.now();
    this.lastTickMs = 0;
    worker.onmessage = (e) => this.onmessage(e.data ?? e);
  }

  post(msg) {
    this.worker.postMessage(msg);
  }

  call(msg, onProgress) {
    return new Promise((resolve, reject) => {
      const id = this.next++;
      this.pending.set(id, { resolve, reject });
      if (onProgress) this.progress.set(id, onProgress);
      this.post({ ...msg, id });
    });
  }

  onmessage(m) {
    switch (m.type) {
      case 'reply': {
        const p = this.pending.get(m.id);
        this.pending.delete(m.id);
        this.progress.delete(m.id);
        if (p) (m.ok ? p.resolve(m.value) : p.reject(m.error));
        break;
      }
      case 'progress':
        this.progress.get(m.id)?.(m.value);
        break;
      case 'remote':
        this.driver.route(m, this);
        break;
      case 'events':
        this.driver.events(m.list, this);
        break;
      case 'ticked':
        this.lastTick = Date.now();
        this.lastTickMs = m.ms;
        break;
      case 'tick-error':
        this.driver.tickError(m.error, this);
        break;
      default:
        break;
    }
  }
}

function withTimeout(promise, ms) {
  if (!(ms > 0)) return promise;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timeout')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function sha256(...parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const all = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', all));
}

function defaultCreateWorker(moduleUrl, wasmUrl, workerUrl, scan, seedFolder, record) {
  return async (kind) => {
    const worker = new Worker(workerUrl ?? new URL('./worker.js', import.meta.url), { type: 'module' });
    // Only the wallet worker scans the chain.
    return { worker, boot: { type: 'boot', module: moduleUrl, wasm: wasmUrl, ...(scan && kind === 'wallet' ? { scan, seedFolder, ...(record ? { record } : {}) } : {}) } };
  };
}

export async function startDemo(opts) {
  const started = Date.now();
  const options = opts.options ?? {};
  const trustees = options.trustees ?? 4;
  const tickMs = opts.tickMs ?? 1000;
  const seed = opts.seed ?? null;
  // `shieldedFunding: {phrase, voters, confirmations}`: the visitor's shielded wallet pays the voters and the parties. The phrase goes
  // to the wallet worker only, and the transparent funding from a phrase does not exist.
  const shielded = opts.shieldedFunding ?? null;
  const createWorker = opts.createWorker ?? defaultCreateWorker(opts.moduleUrl, opts.wasmUrl, opts.workerUrl, (seed || shielded) && opts.scanUrl ? { module: opts.scanUrl, wasm: opts.scanWasmUrl } : null, seed?.folder, (seed || shielded) && opts.recordUrl ? { module: opts.recordUrl, wasm: opts.recordWasmUrl } : null);
  // `chain` is `{kind: 'in-page', WasmChain}`, `{url}`, or a chain object (`request`, and for the simulated board `mine`).
  let chain = opts.chain;
  if (chain && chain.WasmChain) {
    chain = devChain(chain.WasmChain, { entropy: chain.entropy, blockSeconds: opts.blockSeconds ?? 1, preset: chain.preset });
  } else if (chain && chain.url && !chain.request) {
    chain = urlChain(chain.url);
  }
  const isZcash = chain.kind === 'in-page' || chain.kind === 'url';
  // `shieldedFunding: {phrase, voters, confirmations}`: the visitor's shielded wallet pays the voters and the parties. The phrase goes
  // to the wallet worker only, and the transparent funding from a phrase does not exist.
  const mnemonic = shielded ? null : (opts.mnemonic ?? chain.phrase);
  if (isZcash && !mnemonic && !shielded) throw { code: 'MnemonicNeeded' };
  const chainCounts = { requests: 0, byPath: {} };
  const entropy = opts.entropy ?? crypto.getRandomValues(new Uint8Array(32));

  // The wallet worker comes first: it also tells the default split (one source for the rule, the Rust function).
  const spawn = async (kind, index) => {
    const made = await createWorker(kind, index);
    const worker = made.worker ?? made;
    const channel = new Channel(worker, `${kind}-${index}`, driver);
    if (made.boot) await channel.call(made.boot);
    return channel;
  };
  const listeners = new Set();
  const hostOf = new Map();
  const channels = [];
  let globalSeq = 0;
  let closed = false;
  // Every transaction of every party goes out as a `transaction` event: `data {party, kind, txid, height}`. The txid is in display
  // order. `height` is null until the block of the transaction is known: a second event with the same txid carries the block.
  const knownTx = new Map(); // txid -> {height, pending}
  const report = ({ party, kind, txid, height = null }) => {
    if (!txid) return;
    const known = knownTx.get(txid);
    if (known && (known.height !== null || height === null)) return;
    knownTx.set(txid, { height });
    for (const l of listeners) l({ seq: ++globalSeq, worker: -1, process: party, round_id: null, kind: 'transaction', height, data: { party, kind, txid, height } });
    if (height === null) pendingTx.set(txid, { party, kind });
    else pendingTx.delete(txid);
  };
  const pendingTx = new Map();
  const ownTx = new Map();
  const heightTimer = setInterval(async () => {
    if (closed) return clearInterval(heightTimer);
    for (const [txid, info] of [...pendingTx]) {
      try {
        const height = await walletChannel.call({ type: 'tx_height', txid });
        if (height !== null && height !== undefined) report({ ...info, txid, height });
      } catch { /* the chain did not answer: the next tick asks again */ }
    }
  }, 2000);

  const driver = {
    async route(m, from) {
      const reply = (ok, response, error) => from.post({ type: 'remote-reply', rid: m.rid, ok, response, error });
      try {
        let response;
        if (m.authority === 'chain.local') {
          chainCounts.requests++;
          const name = m.path.split('/').pop().split('?')[0];
          chainCounts.byPath[name] = (chainCounts.byPath[name] ?? 0) + 1;
          response = await withTimeout(chain.request(m.method, m.path, m.headers, m.body), m.timeoutMs > 0 ? m.timeoutMs : 30000);
        } else {
          const party = m.authority.replace(/\.local$/, '');
          const target = hostOf.get(party);
          if (!target) throw new Error('NoParty');
          response = await withTimeout(
            target.call({ type: 'serve', authority: m.authority, method: m.method, path: m.path, headers: m.headers, body: m.body }),
            m.timeoutMs > 0 ? m.timeoutMs : 30000,
          );
        }
        opts.onTraffic?.({ authority: m.authority, method: m.method, path: m.path, request: m.body, response: response.body });
        if (m.maxResponse > 0 && response.body.length > m.maxResponse) throw new Error('TooLarge');
        reply(true, { status: response.status, headers: response.headers ?? [], body: response.body });
      } catch (e) {
        reply(false, null, e && e.message ? String(e.message) : 'Unreachable');
      }
    },
    events(list, from) {
      for (const e of list) {
        // `at` is the time (ms since 1970) at which the driver got the event: at most one tick after the party made it.
        const event = { ...e, seq: ++globalSeq, worker: channels.indexOf(from), at: Date.now() };
        // The hub keeps the state for the page of the administrator. An event of another worker goes to it from here, so that
        // a step of a worker never waits for the hub.
        if (hostOf.get('hub') !== from) {
          const body = textEncoder.encode(JSON.stringify({ process: e.process, round_id: e.round_id, kind: e.kind, height: e.height, data: e.data }));
          demo.request('hub', 'POST', '/demo/events', [['content-type', 'application/json']], body).catch(() => {});
        }
        for (const l of listeners) l(event);
        // The records that the clerks and the trustees post on Zcash.
        // The parties write the identifier in the order that a block explorer uses (`Board::txid_text` in Rust).
        if (e.kind === 'batch_root_posted') report({ party: e.process, kind: 'clerk record', txid: e.data?.txid });
        if (e.kind === 'certificate_posted') for (const txid of e.data?.txids ?? []) report({ party: e.process, kind: 'trustee record', txid });
      }
    },
    tickError(error, from) {
      for (const l of listeners) l({ seq: ++globalSeq, worker: channels.indexOf(from), process: 'driver', round_id: null, kind: 'error', height: null, data: error });
    },
  };

  const snapshotHeights = new Map();
  let lastConfigId = null;
  let lastSnapshotHeight = null;
  const tipOf = async () => {
    const h = await walletChannel.call({ type: 'tip' });
    lastSnapshotHeight = h;
    return h;
  };
  let walletChannel = await spawn('wallet', 0);
  if (seed) await walletChannel.call({ type: 'seed_voters', voters: seed.voters.voters.map((v) => ({ name: v.name, fvk: v.fvk })) });
  if (shielded) await walletChannel.call({ type: 'set_phrase', phrase: shielded.phrase });
  const split = opts.split
    ?? (await walletChannel.call({ type: 'wallet', fn: 'default_split', args: opts.workers
      ? [opts.workers + 2, trustees, opts.workers]
      : [opts.hardwareConcurrency ?? (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 4) ?? 4, trustees, opts.maxWorkers ?? 5] }));
  // `walletInParty`: the wallet functions run in the first party worker, so that the keys of the circuits exist once in the
  // memory of that worker and not twice. A proof of the wallet then stops the parties of that worker for its time.
  const inParty = !!opts.walletInParty;
  for (let i = 0; i < split.length; i++) {
    const ch = await (inParty && i === 0 ? spawn('wallet', 0) : spawn('party', i));
    channels.push(ch);
    for (const party of split[i]) hostOf.set(party, ch);
  }
  if (inParty) {
    walletChannel.worker.terminate?.();
    walletChannel = channels[0];
    if (seed) await walletChannel.call({ type: 'seed_voters', voters: seed.voters.voters.map((v) => ({ name: v.name, fvk: v.fvk })) });
  }

  // Step 1: each worker makes the keys of its parties and gives back the public values. Step 2: every worker gets all of them
  // and starts its parties. The workers do each step at the same time.
  // The numbers of blocks of a round: the preset `demo` unless the page says otherwise (a preset name or the numbers).
  // A seeded chain gives the voters real coins. The hub tells the page the name of the module, and the weight of a voter is
  // the value of the unspent coins in the chain at the snapshot height.
  // On the testnet the amounts are 1000 times smaller than on the chain of the page, so a vote unit is 100 zatoshis there.
  const coins = seed || shielded ? { coins_module: opts.coinsModule ?? 'ironwood-notes-demo-1', unit: opts.unit ?? (shielded ? 100 : 100_000) } : {};
  const base = { ...options, ...coins, timing: opts.timing ?? options.timing ?? 'demo', block_seconds: opts.blockSeconds ?? options.block_seconds ?? 1, suite: opts.suite ?? options.suite, chain: isZcash ? 'zcash' : 'sim', max_voters: opts.maxVoters ?? options.max_voters };
  const seeds = await Promise.all(split.map((_, i) => sha256(entropy, new Uint8Array([i]))));
  const publics = await Promise.all(channels.map((ch, i) => ch.call({ type: 'prepare', options: base, hosts: split[i], seed: seeds[i] })));
  const merged = { admin_keys: [], token_hashes: {}, addresses: {} };
  for (const p of publics) {
    if (p.admin_keys.length > 0) merged.admin_keys = p.admin_keys;
    Object.assign(merged.token_hashes, p.token_hashes);
    Object.assign(merged.addresses, p.addresses);
  }
  await Promise.all(channels.map((ch, i) => ch.call({ type: 'finish', public: merged, seed: seeds[i] })));
  if (isZcash && chain.start) chain.start();
  // The testnet path: the plan of the payment, and the result of the payment once it is done.
  let paid = null;
  let planCache = null;
  const planOfPayment = async () => {
    if (planCache) return planCache;
    const hub = hostOf.get('hub');
    const f = await hub.call({ type: 'funding_plan', public: merged, maxVoters: opts.maxVoters ?? 8 });
    const voters = shielded.voters.map((v) => ({ name: v.name, zat: v.zat }));
    const parties = f.parties.map((p) => ({ ...p, output_amount: f.output_amount, zat: p.outputs * f.output_amount }));
    const transparentOutputs = f.parties.reduce((n, p) => n + p.outputs, 0);
    const base = voters.reduce((n, v) => n + v.zat, 0) + parties.reduce((n, p) => n + p.zat, 0);
    return (planCache = { voters, parties, base_zat: base, party_outputs: transparentOutputs, fee_zat: null, total_zat: null, exact: false });
  };
  let funding = null;
  let payRequested = !opts.confirmFunding;
  if (isZcash && !shielded) {
    // The worker of the hub pays. The phrase goes to that worker only, and it stays there.
    const payer = hostOf.get('hub');
    funding = { ...(await payer.call({ type: 'fund_start', mnemonic, public: merged, maxVoters: opts.maxVoters ?? 8, seed: seeds[0] })), state: 'waiting', have: null, txid: null };
    const fundTimer = setInterval(async () => {
      if (closed || funding.state === 'sent') return clearInterval(fundTimer);
      try {
        // With `confirmFunding`, the driver only reads the balance until the page calls `payParties`: no coin moves before that.
        const s = await payer.call({ type: opts.confirmFunding && !payRequested ? 'fund_peek' : 'fund_step' });
        if (s.state !== funding.state || s.have !== funding.have) {
          Object.assign(funding, s);
          for (const l of listeners) l({ seq: ++globalSeq, worker: -1, process: 'funding', round_id: null, kind: 'funding', height: null, data: { ...funding } });
        }
      } catch { /* the chain did not answer: the next step tries again */ }
    }, tickMs);
  }

  // The warm-up compiles what does not depend on a round, in every worker and in the wallet worker, one after the other in each,
  // while the administrator fills in the form. The call is safe at any time and a second call gives the same promise. The
  // keys of the round itself come after the poll exists.
  let warm = null;
  const warmUp = (voters = 8) => {
    if (!warm) {
      const all = inParty ? [...channels] : [walletChannel, ...channels];
      warm = Promise.all(all.map((ch) => ch.call({ type: 'warm', suite: opts.suite ?? options.suite, voters }))).then((ms) => {
        const report = { ms, max_ms: Math.max(...ms) };
        for (const l of listeners) l({ seq: ++globalSeq, worker: -1, process: 'driver', round_id: null, kind: 'ready', height: null, data: report });
        return report;
      });
    }
    return warm;
  };

  // A worker that has made no step for a long time is stuck (a proof that never ends, a panic). The page can show it.
  const stallMs = opts.stallMs ?? 60000;
  const stalled = new Set();
  const watchdog = setInterval(() => {
    channels.forEach((ch, i) => {
      const silent = Date.now() - ch.lastTick;
      if (silent > stallMs && !stalled.has(i)) {
        stalled.add(i);
        for (const l of listeners) l({ seq: ++globalSeq, worker: i, process: 'driver', round_id: null, kind: 'error', height: null, data: { error: 'WorkerStalled', worker: i, parties: split[i], seconds: Math.round(silent / 1000) } });
      } else if (silent <= stallMs) {
        stalled.delete(i);
      }
    });
  }, 5000);
  watchdog.unref?.();

  const demo = {
    split,
    /** The phrase that pays the parties (the phrase of the chain of the page, or the one that the page gave). */
    phrase: mnemonic ?? null,
    warmUp,
    /** Resolves when the parties run and, if `warmUp` was called, when the warm-up is done. */
    get ready() {
      return Promise.resolve(warm).then(() => true);
    },
    /** The funding of the parties: the address that pays, the amount, and the state. `null` on the simulated board. */
    get funding() {
      return funding;
    },
    /** The requests that the parties sent to the chain function so far, in total and for each method of the protocol. */
    chainStats() {
      return { requests: chainCounts.requests, byPath: { ...chainCounts.byPath }, blocks: chain.blocks ?? null };
    },
    startupMs: Date.now() - started,
    async request(party, method, path, headers = [], body = new Uint8Array()) {
      const ch = hostOf.get(party);
      if (!ch) throw { code: 'UnknownParty' };
      // With a seeded chain, the voters of a poll are the voters of the seed, and their weights come from their coins.
      if ((seed || shielded) && party === 'hub' && method === 'POST' && path === '/admin/rounds') {
        const poll = JSON.parse(new TextDecoder().decode(body));
        const height = await tipOf();
        // Only the names and the public balances go to the hub. The spending keys stay in the wallet worker.
        poll.voters = [];
        if (shielded) {
          // The round starts at the block before the payment: the tree size there is the first position of the round.
          if (!paid) throw { code: 'pay_not_done' };
          poll.first_position = paid.first_position;
        }
        for (const v of seed ? seed.voters.voters : shielded.voters) {
          const found = await walletChannel.call({ type: 'sync', name: v.name, to: height });
          if (found.balance_zat > 0) poll.voters.push({ name: v.name, balance: found.balance_zat });
        }
        const r = await ch.call({ type: 'request', party, method, path, headers, body: textEncoder.encode(JSON.stringify(poll)) });
        if (r.status === 200) {
          const created = JSON.parse(new TextDecoder().decode(r.body));
          snapshotHeights.set(created.config_id, height);
          lastConfigId = created.config_id;
        }
        return r;
      }
      const answer = await ch.call({ type: 'request', party, method, path, headers, body });
      opts.onTraffic?.({ authority: `${party}.local`, method, path, request: body, response: answer.body });
      return answer;
    },
    /**
     * The wallet of a voter of the seed reads the chain up to the snapshot height of the round (the height of the tip when the
     * poll was made, or the tip now when there is no poll). `onEvent` gets the events of `web/src/lib/walletSync.ts`.
     */
    /**
     * The voter records the ballot on Zcash without a clerk (document 3, Section 6): the wallet makes the ballot, gives the ballot
     * and the leaf list to both clerks, builds one transaction that spends the coin of the voter, writes the batch root of the
     * leaf list as its transparent outputs and returns the change to the voter, and sends it through the chain. `onEvent` gets
     * `{step, done?, total?, height?}` with `ballot_proofs`, `sent_to_clerks`, `tx_proof` (`done` 0 then 1, `total` 1, `actions`),
     * `sent` (`txid`) and `in_block` (`height`). The key of the voter stays in the wallet worker.
     */
    async castSelf(name, choices, onEvent = () => {}, configId = null) {
      if (!seed && !shielded) throw { code: 'sync_key_rejected' };
      const cid = configId ?? lastConfigId;
      if (!cid) throw { code: 'self_cast_no_poll' };
      const r = await this.request('hub', 'GET', `/admin/rounds/${cid}`);
      const st = r.status === 200 ? JSON.parse(new TextDecoder().decode(r.body)) : null;
      if (!st?.round_file || !st.round_id) throw { code: 'self_cast_round_not_ready' };
      const hexBytes = (h) => Uint8Array.from(h.match(/../g).map((b) => parseInt(b, 16)));
      const relay = (e) => {
        onEvent(e);
        if (e.step === 'sent') report({ party: name, kind: 'own record', txid: e.txid });
        if (e.step === 'in_block') report({ party: name, kind: 'own record', txid: lastOwn.get(name), height: e.height });
      };
      const lastOwn = ownTx;
      const wrapped = (e) => {
        if (e.step === 'sent') ownTx.set(name, e.txid);
        relay(e);
      };
      return walletChannel.call({ type: 'cast_self', name, roundFile: hexBytes(st.round_file), roundHex: st.round_id, choices }, wrapped);
    },
    /** Builds the prover of the Zcash transaction in the wallet worker, so that a later `castSelf` does not wait for it. */
    async preparePayer() {
      return walletChannel.call({ type: 'prepare_payer' });
    },
    /**
     * The plan of the payment of the testnet path, before anything is sent: what each voter gets, what each party gets, the fee and
     * the total that leaves the wallet. `{voters:[{name,zat}], parties:[{party,address,outputs,output_amount,zat}], base_zat,
     * fee_zat, total_zat, exact}`. The fee depends on the notes that the payment spends, so `fee_zat` and `total_zat` are null and
     * `exact` is false until `findFunds` has chosen the notes. After it, they are the numbers that will be paid.
     */
    async paymentPlan() {
      return planOfPayment();
    },
    /**
     * Finds the Ironwood and Orchard coins of the phrase, newest blocks first, until they cover the payment. `onEvent` gets
     * `{kind:'range', from, to, part, parts}`, `{kind:'coin', value_zat, pool, height}` and `{kind:'done', balance_zat}`.
     * Returns `{balance_zat, need_zat, enough, coins}`. The phrase is in the wallet worker only.
     */
    async findFunds(onEvent = () => {}) {
      if (!shielded) throw { code: 'pay_no_phrase' };
      const plan = await planOfPayment();
      const r = await walletChannel.call({ type: 'find_funds', baseZat: plan.base_zat, partyOutputs: plan.party_outputs, voterCount: plan.voters.length }, onEvent);
      // The fee is exact now: the notes are chosen. `paymentPlan()` gives the numbers that are paid.
      if (r.fee_zat !== null) planCache = { ...plan, fee_zat: r.fee_zat, total_zat: r.total_zat, exact: true };
      return r;
    },
    /**
     * Pays five new voters and the parties with one shielded payment, after an explicit call. `onEvent` gets
     * `{kind:'step', step:'prepare'|'prove'|'send'|'confirm'|'done', confirmed?}`, `{kind:'prove', event, actions}` and
     * `{kind:'tx', txid, height, party}`. The new keys of the voters are made in the wallet worker and are shown nowhere.
     */
    async payVotersAndParties(onEvent = () => {}) {
      if (!shielded) throw { code: 'pay_no_phrase' };
      const plan = await planOfPayment();
      if (!plan.exact) throw { code: 'pay_no_coins_chosen' };
      const parties = [];
      for (const p of plan.parties) for (let i = 0; i < p.outputs; i++) parties.push({ script: p.script, zat: p.output_amount });
      const emit = (e) => {
        onEvent(e);
        if (e.kind === 'tx') report({ party: e.party, kind: 'payment', txid: e.txid, height: e.height });
      };
      const result = await walletChannel.call({ type: 'pay_voters_and_parties', voters: plan.voters, parties, confirmations: shielded.confirmations ?? 3 }, emit);
      // The round starts at the block before the payment: the number of commitments there is the first position of the round.
      const first_position = await hostOf.get('hub').call({ type: 'chain_tree_size', height: result.start_height });
      paid = { ...result, first_position };
      return paid;
    },
    /** The anchor and the ordered nullifiers of the chain at the last block with the root `anchorHex`, for a verifier. */
    async chainFacts(anchorHex, firstPosition = 0) {
      if (!seed && !shielded) throw { code: 'sync_key_rejected' };
      // The hub worker reads the chain with the Rust code that the native programs use.
      return hostOf.get('hub').call({ type: 'chain_facts', anchor: anchorHex ?? null, firstPosition });
    },
    async syncWallet(name, onEvent = () => {}, configId = null) {
      if (!seed && !shielded) throw { code: 'sync_key_rejected' };
      const to = (configId && snapshotHeights.get(configId)) ?? lastSnapshotHeight ?? undefined;
      return walletChannel.call({ type: 'sync', name, to }, onEvent);
    },
    onEvent(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    /** With `confirmFunding`: allows the payment of the parties. The payment is sent at the next step, when the balance is enough. */
    payParties() {
      payRequested = true;
    },
    async stopParty(party) {
      const ch = hostOf.get(party);
      if (!ch) throw { code: 'UnknownParty' };
      await ch.call({ type: 'stop', party });
    },
    async startParty(party) {
      const ch = hostOf.get(party);
      if (!ch) throw { code: 'UnknownParty' };
      await ch.call({ type: 'start', party });
    },
    async stats() {
      const workers = await Promise.all(channels.map((ch) => ch.call({ type: 'stats' })));
      // With `walletInParty` the wallet is a party worker, which `workers` already counts.
      const wallet = inParty ? { memory: 0, busy: {}, ticks: 0 } : await walletChannel.call({ type: 'stats' });
      return { workers, wallet, memory: workers.reduce((n, w) => n + w.memory, 0) + wallet.memory };
    },
    /** A wallet function in the wallet worker. The last argument may be a progress callback of `make_ballot` or `verify_result`. */
    wallet: new Proxy({}, {
      get: (_, fn) => (...args) => {
        const last = args[args.length - 1];
        const progress = typeof last === 'function' ? args.pop() : null;
        return walletChannel.call({ type: 'wallet', fn, args, progress: progress !== null }, progress);
      },
    }),
    async close() {
      if (closed) return;
      closed = true;
      clearInterval(watchdog);
      chain.close?.();
      await Promise.all(channels.map((ch) => ch.call({ type: 'close' }).catch(() => {})));
      for (const ch of [...channels, walletChannel]) ch.worker.terminate?.();
    },
  };
  // The steps start when the object exists, because the first events go to it.
  await Promise.all(channels.map((ch) => ch.call({ type: 'run', tickMs })));
  if (opts.warmUp) warmUp(opts.maxVoters ?? 8);
  return demo;
}
