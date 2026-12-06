"use strict";
/* ================= play time: daily limit and bedtime ================= */
let graceUntil = 0, locked = false;
function usedToday(p) { if (p.day !== today()) { p.day = today(); p.daySec = 0; } return p.daySec || 0; }
function lockReason() {
  if (Date.now() < graceUntil) return null;
  const p = me(); if (!p) return null;
  if (S().bedOn) { const d = new Date(), now = d.getHours() * 60 + d.getMinutes(), [h, m] = (S().bed || "20:30").split(":").map(Number), bed = h * 60 + m; if (now >= bed || now < 300) return "night"; }
  if (S().limit > 0 && usedToday(p) >= S().limit * 60) return "enough";
  return null;
}
function checkLock() {
  const r = lockReason();
  if (!r) { if (locked) { locked = false; $("lock").classList.remove("on"); } return false; }
  if (!locked) {
    locked = true; G = null; clearTimeout(idleT);
    $("lockIcon").textContent = r === "night" ? "🌙" : "⏰";
    $("lock").classList.add("on"); say(T[r]);
  }
  return true;
}
let tickN = 0;
setInterval(() => {
  const p = me();
  if (!p || document.visibilityState !== "visible" || on("home") || on("profiles") || locked || $("parent").classList.contains("on")) return;
  usedToday(p); p.daySec += 5; stat(p).sec += 5; dayLog(p).sec += 5;
  if (++tickN % 12 === 0) save(); else saveLocal();
  checkLock();
}, 5000);

