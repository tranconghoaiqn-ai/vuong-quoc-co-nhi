"use strict";
/* ================= voice and sound ================= */
/* recorded clips: packaged ones listed in audio/clips.json, and the parent's own recordings (studio.js, IndexedDB) */
const CLIPS = { pack: {}, own: new Map() };
let lastMsg = null, voices = [], talking = false, talkEnd = 0;
function hasDevice() { return "speechSynthesis" in window; }
function voiceKind() { return tts && !ttsOff && S().claudeVoice ? "claude" : hasDevice() ? "device" : "none"; }
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) {} voiceNote(); }
if (hasDevice()) { loadVoices(); try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {} }
function voiceNote() {
  const k = voiceKind(), el = $("voiceNote"); if (!el) return;
  el.textContent = k === "none" ? "🔇 Ứng dụng này không phát được giọng đọc. Hãy mở trò chơi bằng trình duyệt Chrome để Rồng Nhỏ nói được. · No voice here. Open the game in Chrome to hear Little Dragon." : "";
  const st = $("voiceState"); if (!st) return;
  const vi = voices.some(v => v.lang && v.lang.toLowerCase().startsWith("vi"));
  const nClips = Object.keys(CLIPS.pack).length + CLIPS.own.size;
  st.textContent = (nClips && S().clips !== false ? "Có " + nClips + " câu thu sẵn, các câu còn lại dùng giọng máy. · " + nClips + " recorded lines. " : "") + (k === "claude" ? "Đang dùng: giọng Claude. · Using: Claude's voice."
    : k === "device" ? "Đang dùng: giọng của thiết bị" + (vi ? " (có tiếng Việt)." : " (chưa thấy giọng tiếng Việt, hãy cài thêm trong cài đặt của máy).") + " · Using: this device's voice."
    : "Không có giọng đọc ở đây. Hãy mở bằng Chrome. · No voice available here. Open in Chrome.");
}
function deviceSay(lines) {
  if (!hasDevice()) return;
  try {
    speechSynthesis.cancel();
    setTimeout(() => { try {
      for (const [l, text] of lines) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = l === "vi" ? "vi-VN" : "en-US";
        const v = voices.find(v => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith(l));
        if (v) u.voice = v;
        u.rate = .88; u.pitch = 1.15; speechSynthesis.speak(u);
      }
    } catch (e) {} }, 70);
  } catch (e) {}
}
fetch("audio/clips.json").then(r => (r.ok ? r.json() : null)).then(j => { if (j && j.clips) { CLIPS.pack = j.clips; voiceNote(); } }).catch(() => {});
const clipUrl = id => CLIPS.own.get(id) || CLIPS.pack[id] || null;
let playTok = 0, clipAudio = null;
function playClip(url, tok) {
  return new Promise(res => {
    if (tok !== playTok) return res();
    const a = new Audio(url); clipAudio = a;
    const done = () => { clearTimeout(t); res(); }, t = setTimeout(done, 20000);
    a.onended = done; a.onerror = done;
    a.play().catch(done);
  });
}
function speakLine(lang, text, tok) {
  return new Promise(res => {
    if (tok !== playTok || !hasDevice()) return res();
    const done = () => { clearTimeout(t); res(); }, t = setTimeout(done, 2500 + text.length * 120);
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "vi" ? "vi-VN" : "en-US";
      const v = voices.find(v => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith(lang));
      if (v) u.voice = v;
      u.rate = .88; u.pitch = 1.15; u.onend = done; u.onerror = done; speechSynthesis.speak(u);
    } catch (e) { done(); }
  });
}
async function playMixed(segs, tok) {
  talking = true;
  for (const sg of segs) {
    if (tok !== playTok) return;
    const url = clipUrl(sg.id);
    if (url) await playClip(url, tok); else await speakLine(sg.lang, sg.text, tok);
  }
  if (tok === playTok) talking = false;
}
function stopClips() { playTok++; if (clipAudio) { try { clipAudio.pause(); } catch (e) {} clipAudio = null; } talking = false; }
function utter(lines) {
  const len = lines.reduce((n, l) => n + l[1].length, 0);
  talkEnd = performance.now() + 500 + len * 75;
  stopClips();
  if (!S().voice) return;
  if (S().clips !== false) {
    const segs = VoiceLines.segments(lines);
    if (segs.some(sg => clipUrl(sg.id))) {
      try { if (tts) tts.stop().catch(() => {}); } catch (e) {} try { if (hasDevice()) speechSynthesis.cancel(); } catch (e) {}
      playMixed(segs, playTok);
      return;
    }
  }
  if (voiceKind() === "claude") {
    try { if (hasDevice()) speechSynthesis.cancel(); } catch (e) {}
    const token = lines;
    utter.last = token;
    tts.speak(lines.map(([l, text]) => ({ text, language: l, rate: .9 })), { voice: "airy" }).catch(e => {
      const c = e && e.code;
      if (c === "not_granted") { ttsOff = true; voiceNote(); return; }
      if ((c === "rate_limited" || c === "unavailable" || c === "upstream_error" || c === "invalid_argument") && utter.last === token) deviceSay(lines);
    });
    return;
  }
  deviceSay(lines);
}
function say(msg) {
  lastMsg = msg;
  const mix = msg.mix && S().lang === "vi" && S().words;
  for (const b of document.querySelectorAll(".bubble")) {
    b.textContent = "";
    if (S().lang === "both") { b.append(msg.vi); const e = document.createElement("span"); e.className = "en"; e.lang = "en"; e.textContent = msg.en; b.append(e); }
    else b.textContent = mix ? msg.mix.map(l => l[1]).join(" ") : msg[S().lang];
  }
  utter(mix ? msg.mix : S().lang === "both" ? [["vi", msg.vi], ["en", msg.en]] : [[S().lang, msg[S().lang]]]);
}
let chipT = 0;
function sayWord(key) {
  const n = PN[key]; if (!n) return;
  const chip = $("wordChip");
  chip.textContent = S().lang === "en" ? n.en : S().words || S().lang === "both" ? n.vi + " · " + n.en : n.vi;
  chip.classList.add("on"); clearTimeout(chipT); chipT = setTimeout(() => chip.classList.remove("on"), 2200);
  if (G && G.pvp && G.pvp.table) Table.chip(chip.textContent);
  if (talking || performance.now() < talkEnd) return;
  utter(S().lang === "en" ? [["en", n.en]] : S().words || S().lang === "both" ? [["vi", n.vi], ["en", n.en]] : [["vi", n.vi]]);
}
function hush() { stopClips(); try { if (tts) tts.stop().catch(() => {}); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} talkEnd = 0; }
let actx = null;
function tone(freq, dur, delay = 0, type = "sine") {
  if (!S().sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .05);
  } catch (e) {}
}
const sfx = {
  tap: () => tone(520, .08, 0, "triangle"),
  move: () => tone(440, .12, 0, "triangle"),
  star: () => { tone(880, .15); tone(1320, .2, .1); },
  cap: () => { tone(300, .1, 0, "square"); tone(520, .15, .08, "triangle"); },
  no: () => tone(180, .18, 0, "sawtooth"),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, i * .13, "triangle"))
};

