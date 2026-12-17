// The adapter between the wallet worker and the module `sumi-record-tx` (the proving key of the Zcash transaction that records a
// ballot). `payer` is a `RecordPayer` of that module. The spending key goes into the module call and nowhere else.

/** Wraps a `RecordPayer`. `buildRecordTx` takes what the worker has: the note of the scan, the anchor and the record scripts. */
export function wrapPayer(payer) {
  return {
    buildRecordTx({ spendingKey, scan, note, roundScript, payloadScript, recordAmount, nextHeight, branch, seed, onProgress }) {
      return payer.build(
        {
          spending_key: spendingKey,
          note: { recipient: note.recipient, value: note.value, rho: note.rho, rseed: note.rseed, position: note.position, commitment: note.commitment, path: note.path },
          anchor: scan.anchor,
          round_script: roundScript,
          payload_script: payloadScript,
          record_amount: recordAmount,
          next_height: nextHeight,
          branch,
          seed,
        },
        onProgress,
      );
    },
  };
}
