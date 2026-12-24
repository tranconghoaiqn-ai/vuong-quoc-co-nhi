"use strict";
/* ================= start ================= */
refreshText();
if (V.init($("board3d"))) {
  for (const k of ["P", "R", "B", "N", "Q", "K"]) PORTRAIT[k] = V.portrait(k);
}
voiceNote();
initCloud();
Bridge.boot();
Bridge.emit("ready", { version: APP.version });

