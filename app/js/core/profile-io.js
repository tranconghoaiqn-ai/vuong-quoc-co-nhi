/* Progress backup: build an export file, read one back, and merge two copies of the saved data without losing progress.
   Pure functions, no DOM, so they run in the browser and in Node tests alike. */
(function (root) {
  "use strict";
  var FORMAT = "vuong-quoc-co-nhi.progress";
  var VERSION = 1;

  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function isObj(o) { return !!o && typeof o === "object" && !Array.isArray(o); }

  function makeExport(data, appVersion, now) {
    return { format: FORMAT, version: VERSION, app: appVersion || "", exportedAt: new Date(now || Date.now()).toISOString(), data: copy(data) };
  }

  /* Returns { ok: true, data } or { ok: false, error } where error is one of: json, format, newer, profiles. */
  function parseImport(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "json" }; }
    var d = null;
    if (isObj(o) && o.format === FORMAT) {
      if ((o.version || 0) > VERSION) return { ok: false, error: "newer" };
      d = o.data;
    } else if (isObj(o) && Array.isArray(o.profiles)) d = o;   /* a raw copy of localStorage "coNhi" also works */
    else return { ok: false, error: "format" };
    if (!isObj(d) || !Array.isArray(d.profiles)) return { ok: false, error: "profiles" };
    var profiles = d.profiles.filter(function (p) { return isObj(p) && typeof p.id === "string" && typeof p.name === "string"; });
    if (!profiles.length && d.profiles.length) return { ok: false, error: "profiles" };
    profiles.forEach(function (p) { if (!isObj(p.done)) p.done = {}; });
    var out = { profiles: profiles, settings: isObj(d.settings) ? d.settings : {}, ts: Number(d.ts) || 0 };
    if (isObj(d.deleted)) out.deleted = d.deleted;
    return { ok: true, data: out };
  }

  function num(a, b) { return Math.max(Number(a) || 0, Number(b) || 0); }

  /* Two copies of the same child: keep every finished level, the bigger counters and every diary day. */
  function mergeProfile(a, b) {
    var newer = (b.upd || 0) > (a.upd || 0) ? b : a, older = newer === a ? b : a;
    var p = copy(newer);
    p.done = Object.assign({}, older.done || {}, newer.done || {});
    ["games", "wins", "created"].forEach(function (k) { if (k in a || k in b) p[k] = k === "created" ? Math.min(a[k] || Infinity, b[k] || Infinity) : num(a[k], b[k]); });
    if (p.created === Infinity) delete p.created;
    if (a.stickers || b.stickers) p.stickers = Array.from(new Set([].concat(older.stickers || [], newer.stickers || [])));
    if (a.st || b.st) { p.st = {}; var ks = Object.keys(Object.assign({}, a.st || {}, b.st || {})); ks.forEach(function (k) { p.st[k] = num((a.st || {})[k], (b.st || {})[k]); }); }
    if (a.lv || b.lv) {
      p.lv = {};
      Object.keys(Object.assign({}, a.lv || {}, b.lv || {})).forEach(function (k) {
        var x = (a.lv || {})[k], y = (b.lv || {})[k];
        if (!x || !y) { p.lv[k] = copy(x || y); return; }
        p.lv[k] = copy((y.tries || 0) > (x.tries || 0) ? y : x);
        if (x.best || y.best) p.lv[k].best = Math.min(x.best || 999, y.best || 999);
      });
    }
    if (a.cpu || b.cpu) {
      p.cpu = {};
      Object.keys(Object.assign({}, a.cpu || {}, b.cpu || {})).forEach(function (k) {
        var x = (a.cpu || {})[k] || {}, y = (b.cpu || {})[k] || {};
        p.cpu[k] = { w: num(x.w, y.w), l: num(x.l, y.l), d: num(x.d, y.d) };
      });
    }
    if (a.log || b.log) {
      p.log = {};
      Object.keys(Object.assign({}, a.log || {}, b.log || {})).forEach(function (k) {
        var x = (a.log || {})[k], y = (b.log || {})[k];
        p.log[k] = copy(!x ? y : !y ? x : (y.sec || 0) > (x.sec || 0) ? y : x);
      });
    }
    return p;
  }

  /* Result keeps the local settings unless the incoming copy is newer. Profiles are matched by id. */
  function mergeData(local, incoming) {
    local = local || { profiles: [], settings: {}, ts: 0 };
    incoming = incoming || { profiles: [], settings: {}, ts: 0 };
    var out = { profiles: [], settings: {}, ts: num(local.ts, incoming.ts) };
    var seen = {};
    /* a profile deleted on one device stays deleted everywhere: deleted = { id: time } */
    var gone = Object.assign({}, incoming.deleted || {}, local.deleted || {});
    Object.keys(incoming.deleted || {}).forEach(function (k) { gone[k] = num(gone[k], incoming.deleted[k]); });
    (local.profiles || []).forEach(function (p) {
      var q = (incoming.profiles || []).find(function (x) { return x.id === p.id; });
      out.profiles.push(q ? mergeProfile(p, q) : copy(p)); seen[p.id] = true;
    });
    (incoming.profiles || []).forEach(function (q) { if (!seen[q.id]) out.profiles.push(copy(q)); });
    out.profiles = out.profiles.filter(function (p) { return !gone[p.id] || (p.created || 0) > gone[p.id]; });
    if (Object.keys(gone).length) out.deleted = gone;
    out.settings = Object.assign({}, (incoming.ts || 0) > (local.ts || 0) ? Object.assign({}, local.settings, incoming.settings) : Object.assign({}, incoming.settings, local.settings));
    return out;
  }

  function fileName(now) {
    var d = new Date(now || Date.now()), z = function (n) { return (n < 10 ? "0" : "") + n; };
    return "co-nhi-tien-do-" + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + ".json";
  }

  var api = { FORMAT: FORMAT, VERSION: VERSION, makeExport: makeExport, parseImport: parseImport, mergeData: mergeData, mergeProfile: mergeProfile, fileName: fileName };
  root.ProfileIO = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
