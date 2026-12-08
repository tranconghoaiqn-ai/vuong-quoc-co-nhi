"use strict";
/* ================= coach: what to play next ================= */
function keyName(key) {
  const [a, b] = key.split("-"), i = Number(b);
  if (a === "a") return tx(T.arena) + ": " + tx(BOTS[i].name);
  if (a === "c") return two("Đấu Với Máy, cấp ", "Computer, level ") + (i + 1);
  if (a[0] === "t" && TACTICS[Number(a.slice(1))]) return tx(TACTICS[Number(a.slice(1))].name) + two(", bài ", ", puzzle ") + (i + 1);
  if (a === "duo" || a === "d") return tx(TD.title);
  return tx(LANDS[Number(a)].name) + two(", màn ", ", level ") + (i + 1);
}
function coachPick(p) {
  const lv = p.lv || {};
  for (let li = 0; li < LANDS.length; li++) {
    if (!landOpen(p, li)) break;
    const n = LANDS[li].levels.length;
    for (let i = 0; i < n; i++) if (!p.done[li + "-" + i]) {
      const l = lv[li + "-" + i];
      if (l && l.fails >= 3 && i > 0 && !l.eased) return { li, i: i - 1, ease: li + "-" + i, msg: TD.coachBack, label: LANDS[li].icon + " " + i };
      const bi = BOTS.findIndex((_, k) => !p.done["a-" + k]);
      if (l && l.fails >= 5 && bi >= 0 && botOpen(p, bi)) return { li: "a", i: bi, msg: TD.coachBot(BOTS[bi].name), label: BOTS[bi].av };
      return { li, i, msg: TD.coachNext(LANDS[li].name), label: LANDS[li].icon + " " + (i + 1) };
    }
  }
  const bi = BOTS.findIndex((_, k) => !p.done["a-" + k]);
  if (bi >= 0 && botOpen(p, bi)) return { li: "a", i: bi, msg: TD.coachBot(BOTS[bi].name), label: BOTS[bi].av };
  return { li: "a", i: BOTS.length - 1, msg: TD.coachBot(BOTS[BOTS.length - 1].name), label: BOTS[BOTS.length - 1].av };
}
function streak(p) {
  const log = p.log || {}; let n = 0; const d = new Date();
  for (let k = 0; k < 60; k++) { const key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); if (log[key] && log[key].done > 0) n++; else if (k > 0) break; d.setDate(d.getDate() - 1); }
  return n;
}

