// The code of one worker, free of the way that the module is loaded. `attach` gets the functions of the module (`wasm`) and
// `post`, the function that sends a message to the page. It returns the function that handles a message of the page.
//
// A worker holds one instance of the module. The instance hosts some parties (a part of the world), or the wallet functions
// only (the wallet worker). A message and its answer hold plain values: strings, numbers and bytes.

import { scanVoter, chainTip, sendTransaction, transactionHeight, lightdInfo, blockRangeRequest, treeStateRequest, treeStateBody } from './scan.js';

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

  // ---- the voter records the ballot on Zcash itself (document 3, Section 6) ----

  // ---- the testnet path: the visitor's shielded wallet pays the voters and the parties ----

  let wallet = null; // the `WalletSession` of the phrase
  let found = null; // what `find_funds` found, for the payment
  let testnetStart = null; // the tree state before the payment: the start of the round

  const SERVICE_PATH = '/cash.z.wallet.sdk.rpc.CompactTxStreamer/';

  async function findFunds(msg) {
    const step = (value) => post({ type: 'progress', id: msg.id, value });
    if (!wallet) throw { code: 'wallet_session_unavailable' };
    // Ironwood coins only. The finder counts the notes of both pools, so a search that stops with enough value in total is
    // repeated with a larger target while the Ironwood notes alone do not cover the payment.
    const base = msg.baseZat;
    const tip = await chainTip(chainCall);
    const chunk = 10_000;
    const parts = Math.max(1, Math.ceil(tip / chunk));
    if (!extras.loadRecord) throw { code: 'self_cast_unavailable' };
    const rec = await extras.loadRecord();
    const covers = (list) => {
      try {
        rec.chooseIronwoodNotes(list.filter((x) => !x.spent).map((x) => Number(x.value_zat)), base, msg.partyOutputs, msg.voterCount);
        return true;
      } catch (e) {
        if (e?.code === 'pay_not_enough_ironwood') return false;
        throw e;
      }
    };
    let target = base;
    let coins = [];
    let unspent = 0;
    for (let round = 0; round < 6; round++) {
      wallet.startFind(tip, chunk, BigInt(target), 1);
      let part = 0;
      let status = 'need_more';
      while (status === 'need_more') {
        const request = wallet.nextRequest();
        if (!request) break;
        const { start, end } = JSON.parse(request);
        part += 1;
        step({ kind: 'range', from: start, to: end, part, parts });
        const body = await chainCall(`${SERVICE_PATH}GetBlockRange`, blockRangeRequest(start, end));
        const r = JSON.parse(wallet.pushBlocks(body));
        status = r.status;
        for (const e of r.events) if (e.event === 'note_found' && e.pool === 'ironwood') step({ kind: 'coin', value_zat: Number(e.value), pool: e.pool, height: e.height });
      }
      coins = JSON.parse(wallet.coins()).filter((x) => x.pool === 'ironwood');
      unspent = coins.filter((x) => !x.spent).reduce((n, x) => n + Number(x.value_zat), 0);
      const other = JSON.parse(wallet.coins()).filter((x) => x.pool !== 'ironwood' && !x.spent).reduce((n, x) => n + Number(x.value_zat), 0);
      if (covers(coins) || other === 0 || status === 'reached_limit') break;
      target += other;
    }
    // The fee of ZIP 317 and the choice of the notes are rules of the crate `sumi-record-tx` (`plan.rs`). This code asks it.
    const values = coins.filter((x) => !x.spent).map((x) => Number(x.value_zat));
    let chosen = [];
    let choice = null;
    let notEnough = null;
    try {
      choice = rec.chooseIronwoodNotes(values, base, msg.partyOutputs, msg.voterCount);
    } catch (e) {
      if (e?.code !== 'pay_not_enough_ironwood') throw e;
      notEnough = e;
    }
    if (choice) {
      const state = await chainCall(`${SERVICE_PATH}GetTreeState`, treeStateRequest(wallet.treeStateHeight()));
      chosen = JSON.parse(wallet.prepare(state, BigInt(choice.total_zat)));
      // The wallet module picks the largest Ironwood notes first, as the plan does. A different pick would change the fee.
      if (chosen.length !== choice.notes || chosen.some((c) => c.pool !== 'ironwood')) throw { code: 'pay_selection_differs' };
    }
    found = { need_zat: choice?.total_zat ?? base, chosen, fee_zat: choice?.fee_zat ?? null };
    step({ kind: 'done', balance_zat: unspent });
    return { balance_zat: unspent, need_zat: choice?.total_zat ?? base, enough: choice !== null, fee_zat: choice?.fee_zat ?? null, total_zat: choice?.total_zat ?? null, notes: chosen.map((c) => ({ pool: c.pool, value_zat: c.value_zat, height: c.height })), coins: coins.filter((x) => !x.spent) };
  }

  async function payVotersAndParties(msg) {
    const step = (value) => post({ type: 'progress', id: msg.id, value });
    if (!wallet) throw { code: 'wallet_session_unavailable' };
    if (!found || found.chosen.length === 0) throw { code: 'pay_no_coins_chosen' };
    if (!extras.loadRecord) throw { code: 'self_cast_unavailable' };
    const rec = await extras.loadRecord();
    // Five new voters: random keys that live in this worker only (the page shows no key and no phrase).
    const voters = rec.newVoters(crypto.getRandomValues(new Uint8Array(32)), msg.voters.length);
    const plan = {
      voters: voters.map((v, i) => ({ address: v.address, zat: msg.voters[i].zat })),
      parties: msg.parties.map((p) => ({ script: p.script, zat: p.zat })),
    };
    step({ kind: 'step', step: 'prepare' });
    wallet.buildProvingKey();
    const info = await lightdInfo(chainCall);
    const tip = await chainTip(chainCall);
    step({ kind: 'step', step: 'prove' });
    const built = JSON.parse(
      wallet.buildPayment(JSON.stringify(plan), tip + 1, parseInt(info.branch, 16), Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join(''), (text) => {
        const e = JSON.parse(text);
        step({ kind: 'prove', event: e.event, actions: e.actions });
      }),
    );
    if (found && found.fee_zat !== null && built.fee_zat !== found.fee_zat) throw { code: 'pay_fee_changed', planned: found.fee_zat, built: built.fee_zat };
    step({ kind: 'step', step: 'send' });
    const txHex = built.tx_hex;
    const txBytes = Uint8Array.from(txHex.match(/../g).map((b) => parseInt(b, 16)));
    await sendTransaction(extras.scan, chainCall, txBytes);
    const txid = built.txid;
    step({ kind: 'tx', txid, height: null, party: 'wallet' });
    // Confirmations: the block of the transaction and the blocks above it.
    const want = msg.confirmations ?? 3;
    let height = null;
    let confirmed = 0;
    for (;;) {
      height = height ?? (await transactionHeight(extras.scan, chainCall, txid));
      if (height !== null) {
        const now = await chainTip(chainCall);
        const n = now - height + 1;
        if (n !== confirmed) {
          confirmed = n;
          if (n === 1) step({ kind: 'tx', txid, height, party: 'wallet' });
          step({ kind: 'step', step: 'confirm', confirmed: Math.min(n, want) });
        }
        if (n >= want) break;
      }
      await new Promise((ok) => setTimeout(ok, msg.pollMs ?? 2000));
    }
    // The start of the round is the block before the payment: the voters' coins are created after it.
    const start = height - 1;
    testnetStart = { height: start, body: await treeStateBody(chainCall, start) };
    // The voters are known to the wallet now.
    viewing.clear();
    spendingKeys = new Map();
    msg.voters.forEach((v, i) => {
      viewing.set(v.name, voters[i].viewing_key);
      spendingKeys.set(v.name, voters[i].spending_key);
    });
    found = null;
    step({ kind: 'step', step: 'done', confirmed: want });
    return { txid, height, start_height: start, fee_zat: built.fee_zat, total_zat: msg.voters.reduce((n, v) => n + v.zat, 0) + msg.parties.reduce((n, p) => n + p.zat, 0) + built.fee_zat };
  }

  const chainCall = async (path, body) => (await link('chain.local', 'POST', path, [], body, 30000, 0)).body;

  // The prover of the Zcash transaction. It is built once in this worker (about 4 s) and kept.
  let payer = null;
  async function ensurePayer() {
    if (!extras.makePayer) throw { code: 'self_cast_unavailable' };
    payer ??= await extras.makePayer();
    return payer;
  }

  // One request to a clerk through the relay, repeated while the round is not open yet. A refusal is a typed error.
  async function toClerk(clerk, path, body, what) {
    const t0 = Date.now();
    for (;;) {
      const r = await link('relay.local', 'POST', `/${clerk}/zpq/v1/${path}`, [['content-type', 'application/octet-stream']], body, 30000, 0);
      if (r.status === 200) return;
      // The clerk reads the tip at its own tick, so it can say `not_open` for a moment after the opening.
      if (Date.now() - t0 > 60000) throw { code: 'clerk_refused', what, clerk, status: r.status };
      await new Promise((ok) => setTimeout(ok, 300));
    }
  }

  async function castSelf(msg) {
    let where = 'start';
    try {
      return await castSelfSteps(msg, (w) => { where = w; });
    } catch (e) {
      // The failed step is public data. A typed error of the steps keeps its own code.
      throw e && typeof e === 'object' && 'code' in e ? { ...e, step: where } : { code: 'self_cast_failed', step: where };
    }
  }

  async function castSelfSteps(msg, at) {
    const { name, roundFile, roundHex, choices } = msg;
    const step = (value) => post({ type: 'progress', id: msg.id, value });
    const key = spendingKeys?.get(name);
    const snapshotScan = scans.get(name);
    if (!key) throw { code: 'sync_key_rejected' };
    if (!snapshotScan) throw { code: 'sync_needed' };
    at('ballot');
    // 1. The ballot, as always. It is proved against the snapshot of the round.
    const made = wasm.make_ballot_shielded(roundFile, hexBytes(key), snapshotScan.snapshot, choices, (e) => step({ step: 'ballot_proofs', done: { authentication_proof: 0, vote_proof: 1, encode: 2 }[e.stage] ?? 0, total: 2 }));
    step({ step: 'ballot_proofs', done: 2, total: 2 });
    const record = wasm.self_record(roundFile, made.ballot_hash);
    at('clerks');
    // 2. The ballot and the leaf list go to both clerks, so that the trustees can fetch them (document 3, Section 10).
    for (const clerk of ['a', 'b']) {
      await toClerk(clerk, `${roundHex}/ballot`, made.ballot, 'ballot');
      await toClerk(clerk, `${roundHex}/leaves`, record.leaves_payload, 'leaves');
    }
    step({ step: 'sent_to_clerks' });
    at('scan');
    // 3. The wallet reads the chain to its tip: the note, its path to the anchor of the tip, and the nullifiers. The ballot stays
    // valid, because the round counts the notes of its own snapshot.
    const fresh = await scanVoter({ scan: extras.scan, fvk: viewing.get(name), chain: chainCall, start: testnetStart });
    const unspent = fresh.snapshot.notes;
    if (unspent.length === 0) throw { code: 'self_cast_no_note' };
    if (unspent.length > 1) throw { code: 'self_cast_too_many_notes', found: unspent.length };
    at('prover_key');
    const p = await ensurePayer();
    at('tx_proof');
    step({ step: 'tx_proof', done: 0, total: 1 });
    const built = await p.buildRecordTx({
      spendingKey: key,
      scan: fresh.snapshot,
      note: unspent[0],
      roundScript: record.round_script,
      payloadScript: record.payload_script,
      recordAmount: record.record_amount,
      nextHeight: fresh.snapshot_height + 1,
      branch: await consensusBranch(),
      seed: crypto.getRandomValues(new Uint8Array(32)),
      onProgress: (e) => step({ step: 'tx_proof', done: e.step === 'proving' ? 0 : 1, total: 1, actions: e.actions }),
    });
    at('send');
    // 4. The transaction goes through the chain source.
    await sendTransaction(extras.scan, chainCall, built.bytes);
    const txid = built.txid;
    step({ step: 'sent', txid });
    at('in_block');
    let height = null;
    for (let i = 0; i < 600 && height === null; i++) {
      height = await transactionHeight(extras.scan, chainCall, txid);
      if (height === null) await new Promise((ok) => setTimeout(ok, 300));
    }
    if (height === null) throw { code: 'self_cast_not_in_block', txid };
    step({ step: 'in_block', height });
    return { ballot_hash: Array.from(made.ballot_hash, (b) => b.toString(16).padStart(2, '0')).join(''), batch_root: record.batch_root, txid, height, fee_zat: built.fee_zat };
  }

  const consensusBranch = async () => (await lightdInfo(chainCall)).branch;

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
        case 'tx_height':
          return reply(await transactionHeight(extras.scan, chainCall, msg.txid));
        case 'funding_plan':
          return reply(wasm.funding_plan_for_parties(msg.public, msg.maxVoters));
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
        case 'set_phrase':
          // The phrase of the visitor goes into this worker and nowhere else. The session derives the keys from it.
          if (!extras.scan?.WalletSession) return fail({ code: 'wallet_session_unavailable' });
          wallet = new extras.scan.WalletSession(msg.phrase);
          return reply(null);
        case 'find_funds':
          return reply(await findFunds(msg));
        case 'pay_voters_and_parties':
          return reply(await payVotersAndParties(msg));
        case 'cast_self':
          return reply(await castSelf(msg));
        case 'prepare_payer':
          await ensurePayer();
          return reply(null);
        case 'tip':
          return reply(await chainTip(async (path, body) => (await link('chain.local', 'POST', path, [], body, 30000, 0)).body));
        case 'chain_facts':
          // The anchor and the nullifiers of the chain, read by the Rust code of the parties (`sumi_board_zcash::ironwood`).
          return reply(await wasm.chain_facts(msg.anchor ?? undefined, msg.firstPosition ?? 0));
        case 'chain_tree_size':
          return reply(await wasm.chain_tree_size(msg.height));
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
          const result = await scanVoter({ scan: extras.scan, fvk, chain, to: msg.to ?? undefined, start: testnetStart, onEvent });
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
