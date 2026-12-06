"use strict";
/* ================= helpers ================= */
const $ = id => document.getElementById(id);
const rand = a => a[Math.floor(Math.random() * a.length)];
const ui = () => (S().lang === "en" ? "en" : "vi");
const tx = o => o[ui()];
const on = id => $(id).classList.contains("on");
const two = (vi, en) => (ui() === "vi" ? vi : en);
function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.classList.toggle("on", s.id === id);
  $("win").classList.remove("on"); $("numPad").hidden = true; $("reviewBar").hidden = true; $("game").classList.remove("review");
  $("whoBtn").style.display = id === "world" ? "" : "none";
  clearTimeout(idleT);
}
function refreshText() {
  document.documentElement.lang = ui();
  document.title = tx(T.title);
  $("homeTitle").textContent = tx(T.title);
  $("profTitle").textContent = tx(T.who);
  $("worldTitle").textContent = tx(T.title);
  $("arenaTitle").textContent = tx(T.arena);
}

