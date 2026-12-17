// The wallet scan of one voter over the lightwalletd interface of the chain (gRPC-web). It runs in the wallet worker, with the
// module `wallet-scan` of zcash-devchain. No dependency. The chain is a function: `chain(path, body)` gives the bytes of the
// answer to a framed request.
//
// The events have the shape that the page uses (`web/src/lib/walletSync.ts`):
//   {kind: 'block', height, tip}, {kind: 'note_found', value, height}, {kind: 'note_spent', value, height, spent_height},
//   {kind: 'done', notes, balance, snapshot_height, ...}
// A value is in ZEC. A failure is thrown as `{code}`: `sync_chain_unreachable`, `sync_key_rejected`, `sync_chain_invalid`.

const SERVICE = '/cash.z.wallet.sdk.rpc.CompactTxStreamer/';
const ZAT = 100_000_000;
/** The number of blocks of one request, so that the page sees the progress. */
const CHUNK = 8;

function varint(n) {
  const out = [];
  let v = BigInt(n);
  while (v >= 0x80n) {
    out.push(Number(v & 0x7fn) | 0x80);
    v >>= 7n;
  }
  out.push(Number(v));
  return out;
}

const framed = (proto) => {
  const out = new Uint8Array(5 + proto.length);
  new DataView(out.buffer).setUint32(1, proto.length);
  out.set(proto, 5);
  return out;
};

const blockId = (height) => [0x08, ...varint(height)];
const field = (tag, bytes) => [tag, ...varint(bytes.length), ...bytes];

/** The request `GetBlockRange` for the heights `from` to `to`. */
export function blockRangeRequest(from, to) {
  return framed(Uint8Array.from([...field(0x0a, blockId(from)), ...field(0x12, blockId(to))]));
}

/** The request `GetTreeState` for the height. */
export function treeStateRequest(height) {
  return framed(Uint8Array.from(blockId(height)));
}

/** The height in the answer of `GetLatestBlock`: the first data frame holds a `BlockID`. */
export function latestHeight(body) {
  if (body.length < 5 || body[0] !== 0) throw { code: 'sync_chain_invalid' };
  const len = new DataView(body.buffer, body.byteOffset, body.byteLength).getUint32(1);
  const proto = body.subarray(5, 5 + len);
  let at = 0;
  while (at < proto.length) {
    const tag = proto[at++];
    if (tag === 0x08) {
      let v = 0n;
      let shift = 0n;
      for (;;) {
        const b = proto[at++];
        v |= BigInt(b & 0x7f) << shift;
        if (b < 0x80) break;
        shift += 7n;
      }
      return Number(v);
    }
    // Skip another field of the `BlockID`: the hash, a length-delimited field.
    const n = proto[at++];
    at += n;
  }
  throw { code: 'sync_chain_invalid' };
}

/** The height of the tip of the chain. */
export async function chainTip(chain) {
  let body;
  try {
    body = await chain(`${SERVICE}GetLatestBlock`, framed(new Uint8Array()));
  } catch {
    throw { code: 'sync_chain_unreachable' };
  }
  return latestHeight(body);
}

// `Block { height: 5, index: 1, of: 16 }`, `NoteFound { value: 1, height: 2, position: 3, internal: false }` and
// `NoteSpent { value: 1, position: 3, height: 9 }`: the events of the scanner as text lines.
function parseEvent(line) {
  const m = /^(\w+) \{ (.*) \}$/.exec(line.trim());
  if (!m) return null;
  const fields = Object.fromEntries(m[2].split(', ').map((kv) => kv.split(': ')));
  const num = (k) => Number(fields[k]);
  switch (m[1]) {
    case 'Block': return { kind: 'Block', height: num('height') };
    case 'NoteFound': return { kind: 'NoteFound', value: num('value'), height: num('height'), position: num('position'), internal: fields.internal === 'true' };
    case 'NoteSpent': return { kind: 'NoteSpent', value: num('value'), position: num('position'), height: num('height') };
    default: return null;
  }
}

/**
 * Scans the blocks 1 to `to` (the tip when `to` is missing) for the viewing key `fvk` (hexadecimal, 96 bytes). `scan` is the
 * module of wallet-scan (it needs `WasmScanner`). It calls `onEvent` for each block and each coin, and returns the result:
 * `{snapshot, notes, balance, snapshot_height}`. `snapshot` is what the module gave for the height: the anchor, the nullifiers
 * and the unspent notes with their paths. It holds data that only the wallet may keep.
 */
export async function scanVoter({ scan, fvk, chain, to, start = null, onEvent = () => {} }) {
  // `start` is `{height, body}` for a chain that holds many coins: the scan starts after the block `height`, with the tree state
  // `body` (the answer of `GetTreeState`). Without it the scan starts at the first block of the pool.
  const first = start ? start.height + 1 : 1;
  let tip;
  try {
    tip = to ?? (await chainTip(chain));
  } catch (e) {
    throw e && e.code ? e : { code: 'sync_chain_unreachable' };
  }
  let scanner;
  try {
    scanner = new scan.WasmScanner(fvk, start ? start.body : new Uint8Array());
  } catch {
    throw { code: 'sync_key_rejected' };
  }
  const found = new Map(); // position -> {value, height, spent_height}
  try {
    for (let from = first; from <= tip; from += CHUNK) {
      const upTo = Math.min(tip, from + CHUNK - 1);
      let body;
      try {
        body = await chain(`${SERVICE}GetBlockRange`, blockRangeRequest(from, upTo));
      } catch {
        throw { code: 'sync_chain_unreachable' };
      }
      let lines;
      try {
        lines = scanner.scanBlocks(body);
      } catch {
        throw { code: 'sync_chain_invalid' };
      }
      for (const line of lines.split('\n')) {
        const ev = parseEvent(line);
        if (!ev) continue;
        if (ev.kind === 'Block') {
          onEvent({ kind: 'block', height: ev.height, tip });
        } else if (ev.kind === 'NoteFound') {
          found.set(ev.position, { value: ev.value / ZAT, height: ev.height, spent_height: null });
          onEvent({ kind: 'note_found', value: ev.value / ZAT, height: ev.height });
        } else {
          const n = found.get(ev.position);
          if (n) {
            n.spent_height = ev.height;
            onEvent({ kind: 'note_spent', value: n.value, height: n.height, spent_height: ev.height });
          }
        }
      }
      // The page paints between two requests.
      await new Promise((r) => setTimeout(r, 0));
    }
  } catch (e) {
    throw e && e.code ? e : { code: 'sync_chain_invalid' };
  }
  const snapshot = JSON.parse(scanner.snapshot(tip));
  const notes = [...found.values()];
  const balance = snapshot.notes.reduce((s, n) => s + n.value, 0) / ZAT;
  const result = { snapshot, notes, balance, snapshot_height: tip };
  onEvent({ kind: 'done', notes, balance, snapshot_height: tip, unspent_notes: snapshot.notes.length });
  return result;
}

// ---- sending a transaction and finding it in a block ----

/** The first message of an answer in gRPC-web, or `null` when the answer holds a trailer with a status other than 0. */
function firstMessage(body) {
  if (body.length < 5) return { status: 2, message: null };
  let at = 0;
  let message = null;
  let status = 0;
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  while (at + 5 <= body.length) {
    const flag = body[at];
    const len = view.getUint32(at + 1);
    const payload = body.subarray(at + 5, at + 5 + len);
    if (flag & 0x80) {
      const m = /grpc-status:\s*(\d+)/.exec(new TextDecoder().decode(payload));
      if (m) status = Number(m[1]);
    } else if (message === null) {
      message = payload;
    }
    at += 5 + len;
  }
  return { status, message };
}

/** Reads the varint fields of a small message: `{tag: value | bytes}`. */
function readFields(bytes) {
  const out = {};
  let at = 0;
  while (at < bytes.length) {
    // The key of a field is a varint: a field number of 16 or more has two bytes.
    let key = 0;
    for (let shiftK = 0; ; shiftK += 7) {
      const b = bytes[at++];
      key |= (b & 0x7f) << shiftK;
      if (b < 0x80) break;
    }
    const tag = key >> 3;
    const wire = key & 7;
    if (wire === 0) {
      let v = 0n;
      let shift = 0n;
      for (;;) {
        const b = bytes[at++];
        v |= BigInt(b & 0x7f) << shift;
        if (b < 0x80) break;
        shift += 7n;
      }
      out[tag] = v;
    } else if (wire === 2) {
      let n = 0;
      let shift = 0;
      for (;;) {
        const b = bytes[at++];
        n |= (b & 0x7f) << shift;
        if (b < 0x80) break;
        shift += 7;
      }
      out[tag] = bytes.subarray(at, at + n);
      at += n;
    } else if (wire === 1) {
      at += 8;
    } else if (wire === 5) {
      at += 4;
    } else {
      throw { code: 'sync_chain_invalid' };
    }
  }
  return out;
}

/**
 * Sends a transaction through the chain function. The requests and the answers are read by the wallet module of the chain crate
 * (`wallet-scan`, `send.rs`): `scan` is that module. It throws `{code: 'transaction_refused'}` when the chain refuses the
 * transaction, and gives back nothing else, because the module checks the answer.
 */
export async function sendTransaction(scan, chain, bytes) {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  let body;
  try {
    body = await chain(`${SERVICE}SendTransaction`, scan.sendRequest(hex));
  } catch {
    throw { code: 'sync_chain_unreachable' };
  }
  try {
    scan.parseSendResponse(body);
  } catch {
    throw { code: 'transaction_refused' };
  }
}

/** The height of the block that holds the transaction, or `null` when it is not in a block. `txidText` is in display order. */
export async function transactionHeight(scan, chain, txidText) {
  let tx;
  let latest;
  try {
    tx = await chain(`${SERVICE}GetTransaction`, scan.transactionRequest(txidText));
    latest = await chain(`${SERVICE}GetLatestBlock`, scan.latestBlockRequest());
  } catch {
    throw { code: 'sync_chain_unreachable' };
  }
  let state;
  try {
    state = JSON.parse(scan.confirmation(tx, latest));
  } catch {
    throw { code: 'sync_chain_invalid' };
  }
  return state.state === 'confirmed' ? Number(state.height) : null;
}

/** The consensus branch of the next block (text, 8 hexadecimal digits) and the height of the tip, from `GetLightdInfo`. */
export async function lightdInfo(chain) {
  let body;
  try {
    body = await chain(`${SERVICE}GetLightdInfo`, framed(new Uint8Array()));
  } catch {
    throw { code: 'sync_chain_unreachable' };
  }
  const { status, message } = firstMessage(body);
  if (status !== 0 || message === null) throw { code: 'sync_chain_invalid' };
  const f = readFields(message);
  const text = (b) => (b === undefined ? '' : new TextDecoder().decode(b));
  return { branch: text(f[6]), height: Number(f[7] ?? 0n) };
}

// ---- the start of a round on a chain that already holds many coins ----

/** The answer of `GetTreeState` at `height`, as it is (the scanner of the module reads it). */
export async function treeStateBody(chain, height) {
  try {
    return await chain(`${SERVICE}GetTreeState`, treeStateRequest(height));
  } catch {
    throw { code: 'sync_chain_unreachable' };
  }
}
