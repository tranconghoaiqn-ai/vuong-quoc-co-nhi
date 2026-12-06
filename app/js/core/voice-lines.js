/* Recorded voice: every spoken line is cut into sentences, and each sentence gets a stable id from its language and text.
   A clip file named after that id (audio/vi/vi-1a2b3c4d.mp3) is played instead of the device voice when it exists. */
(function (root) {
  "use strict";
  function norm(text) { return String(text).replace(/\s+/g, " ").trim(); }
  /* FNV-1a, 32 bit, over the UTF-16 code units of "lang|text". Short and stable across browsers and Node. */
  function lineId(lang, text) {
    var s = lang + "|" + norm(text), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return lang + "-" + ("0000000" + h.toString(16)).slice(-8);
  }
  /* "Giỏi quá! Đi tiếp nào." -> ["Giỏi quá!", "Đi tiếp nào."] */
  function sentences(text) {
    var t = norm(text); if (!t) return [];
    var out = [], re = /[^.!?…]+(?:[.!?…]+|$)/g, m;
    while ((m = re.exec(t))) { var s = m[0].trim(); if (s) out.push(s); }
    return out.length ? out : [t];
  }
  /* lines: [[lang, text], ...] -> [{ lang, text, id }, ...] one per sentence */
  function segments(lines) {
    var out = [];
    lines.forEach(function (l) { sentences(l[1]).forEach(function (s) { out.push({ lang: l[0], text: s, id: lineId(l[0], s) }); }); });
    return out;
  }
  var api = { lineId: lineId, sentences: sentences, segments: segments, norm: norm };
  root.VoiceLines = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
