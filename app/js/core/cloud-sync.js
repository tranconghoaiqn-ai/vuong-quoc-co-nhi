/* Cloud sync, one round: read the family's copy, merge it with this device's copy, write the result back.
   The write only succeeds if nobody else wrote in between (rev check); otherwise it reads again and retries.
   api: { get() -> { data, rev } | null, insert(data) -> rev, update(data, rev) -> newRev | 0 when rev was stale }
   Pure logic, no network code, so Node tests can drive it with a fake api. */
(function (root) {
  "use strict";
  var IO = root.ProfileIO || (typeof require === "function" ? require("./profile-io.js") : null);
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  /* returns { data: merged copy for this device, rev, changedLocal, wrote } */
  async function syncOnce(api, local, opts) {
    var tries = (opts && opts.tries) || 4;
    for (var k = 0; k < tries; k++) {
      var remote = await api.get();
      var merged = remote && remote.data ? IO.mergeData(local, remote.data) : JSON.parse(JSON.stringify(local));
      var changedLocal = !same(stripTs(merged), stripTs(local));
      if (remote && same(stripTs(merged), stripTs(remote.data || {}))) return { data: merged, rev: remote.rev, changedLocal: changedLocal, wrote: false };
      var rev = remote ? await api.update(merged, remote.rev) : await api.insert(merged);
      if (rev) return { data: merged, rev: rev, changedLocal: changedLocal, wrote: true };
    }
    throw new Error("sync-conflict");
  }
  /* ts only orders copies; two copies that differ only in ts hold the same progress */
  function stripTs(d) { var c = Object.assign({}, d); delete c.ts; return c; }
  var api = { syncOnce: syncOnce };
  root.CloudSync = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
