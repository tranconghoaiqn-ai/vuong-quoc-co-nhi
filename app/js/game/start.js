"use strict";
/* ================= start ================= */
refreshText();
if (V.init($("board3d"))) {
  for (const k of ["P", "R", "B", "N", "Q", "K", "dragon"]) PORTRAIT[k] = V.portrait(k);
  if (PORTRAIT.dragon) for (const d of document.querySelectorAll(".dragon")) { d.textContent = ""; const im = el("img"); im.src = PORTRAIT.dragon; im.alt = ""; d.append(im); }
}
voiceNote();
initCloud();
Bridge.boot();
Bridge.emit("ready", { version: APP.version });

