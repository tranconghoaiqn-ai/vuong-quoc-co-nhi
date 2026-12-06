"use strict";
/* ================= saved data ================= */
let DATA = { profiles: [], settings: {}, ts: 0 };
const DEF = { lang: "vi", voice: true, claudeVoice: true, clips: true, sound: true, duoSeat: matchMedia("(pointer:coarse)").matches ? "face" : "side", duoSpin: true, unlock: false, words: true, limit: 20, bedOn: false, bed: "20:30" };
let curId = null, cloudOK = false, db = null, docRef = null, tts = null, ttsOff = false, writing = Promise.resolve(), saveT = 0;
try {
  const d = JSON.parse(localStorage.getItem("coNhi") || "null");
  if (d && Array.isArray(d.profiles)) DATA = d;
  curId = localStorage.getItem("coNhi.cur");
} catch (e) {}
DATA.settings = Object.assign({}, DEF, DATA.settings || {});
const S = () => DATA.settings;
const me = () => DATA.profiles.find(p => p.id === curId) || null;
const stat = p => (p.st = p.st || { sec: 0, started: 0, finished: 0, moves: 0, wrong: 0, par: 0, pmoves: 0, fails: 0, comebacks: 0, hints: 0 });
function dayLog(p) {
  p.log = p.log || {}; const k = today();
  if (!p.log[k]) { p.log[k] = { sec: 0, done: 0, fails: 0, hints: 0, moves: 0, wrong: 0, games: 0, wins: 0 }; const ks = Object.keys(p.log); while (ks.length > 30) delete p.log[ks.shift()]; }
  return p.log[k];
}
function lvLog(p, key) { p.lv = p.lv || {}; return (p.lv[key] = p.lv[key] || { tries: 0, fails: 0, hints: 0 }); }
function today() { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function saveLocal() { try { localStorage.setItem("coNhi", JSON.stringify(DATA)); if (curId) localStorage.setItem("coNhi.cur", curId); } catch (e) {} }
function save() {
  DATA.ts = Date.now(); const cp = me(); if (cp) cp.upd = DATA.ts; saveLocal(); if (typeof Cloud !== "undefined") Cloud.dirty();
  if (!docRef) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const body = JSON.parse(JSON.stringify(DATA));
    writing = writing.then(() => docRef.set(body)).then(() => { cloudOK = true; }, () => { cloudOK = false; });
  }, 1500);
}
function adopt(raw) {
  let d; try { d = JSON.parse(JSON.stringify(raw)); } catch (e) { return; }
  if (!d || !Array.isArray(d.profiles)) return;
  if ((d.ts || 0) < DATA.ts) { save(); return; }
  if ((d.ts || 0) === DATA.ts) return;
  for (const p of d.profiles) {
    const mine = DATA.profiles.find(x => x.id === p.id);
    p.done = Object.assign({}, mine ? mine.done : {}, p.done || {});
  }
  for (const p of DATA.profiles) if (!d.profiles.some(x => x.id === p.id) && (p.created || 0) > (d.ts || 0)) d.profiles.push(p);
  DATA = { profiles: d.profiles, settings: Object.assign({}, DEF, DATA.settings, d.settings || {}), ts: d.ts || 0, deleted: Object.assign({}, DATA.deleted, d.deleted) };
  saveLocal(); refreshText();
  if (on("profiles")) openProfiles(true); else if (on("world")) openWorld(true);
}
async function initCloud() {
  try {
    if (!window.claude || !window.claude.use) return;
    window.claude.use("tts").then(t => {
      tts = t; voiceNote(); if (!t) return;
      try { t.onState(e => { talking = e.state === "speaking" || e.state === "starting"; if (e.state === "idle" && e.reason === "not_granted") { ttsOff = true; voiceNote(); } }); } catch (e) {}
      try { if (t.soundButton) t.soundButton($("soundSlot")).catch(() => {}); } catch (e) {}
    }, () => {});
    db = await window.claude.use("db");
    if (!db) return;
    docRef = db.doc("app/state");
    docRef.onSnapshot(snap => {
      cloudOK = true;
      if (!snap.exists) { if (DATA.profiles.length) save(); return; }
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      adopt(snap.data());
    }, () => { cloudOK = false; docRef = null; });
    matchRef = db.doc("matches/room");
    matchRef.onSnapshot(snap => { let m = null; try { m = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null; } catch (e) {} if (m && !Array.isArray(m.moves)) m.moves = []; onMatch(m); }, () => { matchRef = null; });
  } catch (e) {}
}

