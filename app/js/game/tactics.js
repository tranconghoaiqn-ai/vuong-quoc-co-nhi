"use strict";
/* ================= Trường Chiến Thuật: short puzzles by theme (free pieces, mates, forks, pins, skewers...) ================= */
const Tactics = (() => {
  const LOOK = { css: "#d9497a", tile: 0xf4b6cb };
  const sqi = s => (8 - Number(s[1])) * 8 + (s.charCodeAt(0) - 97);
  const mv = u => ({ from: sqi(u.slice(0, 2)), to: sqi(u.slice(2, 4)) });
  const themeOf = li => TACTICS[Number(String(li).slice(1))];
  const isT = li => typeof li === "string" && li[0] === "t";
  const keyOf = (k, i) => "t" + k + "-" + i;
  const doneIn = (p, k) => TACTICS[k].p.filter((_, i) => p.done[keyOf(k, i)]).length;
  const total = () => TACTICS.reduce((n, t) => n + t.p.length, 0);
  /* a theme opens when the one before it has at least half its puzzles solved */
  const open = (p, k) => k === 0 || S().unlock || doneIn(p, k - 1) >= Math.ceil(TACTICS[k - 1].p.length / 2);

  function level(li, i) {
    const t = themeOf(li), z = t.p[i];
    const g = z[0].split("/").map(r => r.replace(/\d/g, d => ".".repeat(Number(d))));
    return { g, goal: "tactic", o: { double: true, promo: true, std: true }, awake: true, tactic: t,
      line: z[1].split(" ").map(mv), ok: (z[2] ? z[2].split(" ") : []).map(mv), t: t.ask };
  }
  function openHome() {
    const p = me(); if (!p) return openProfiles();
    curLand = "T"; show("tactics");
    $("tacTitle").textContent = two("Trường Chiến Thuật", "Tactics School");
    const box = $("tacThemes"); box.textContent = "";
    TACTICS.forEach((t, k) => {
      const n = doneIn(p, k), b = card(t.css, t.icon, null, tx(t.name), "⭐ " + n + "/" + t.p.length, open(p, k), n >= t.p.length);
      b.onclick = () => { sfx.tap(); openTheme(k); }; box.append(b);
    });
    say({ vi: "Chào mừng tới Trường Chiến Thuật! Mỗi lớp dạy một mẹo hay. Chọn một lớp nhé!", en: "Welcome to the Tactics School! Each class teaches one clever trick. Pick a class!" });
  }
  function openTheme(k) {
    const p = me(); if (!p) return openProfiles();
    const t = TACTICS[k], li = "t" + k;
    curLand = li; show("land");
    $("landTitle").textContent = t.icon + " " + tx(t.name); $("land").style.setProperty("--c", t.css);
    const box = $("houses"); box.textContent = "";
    t.p.forEach((_, i) => {
      const done = !!p.done[keyOf(k, i)], ok = i === 0 || S().unlock || !!p.done[keyOf(k, i - 1)] || i < 3;
      const b = el("button", "house" + (done ? " done" : ""), ok ? String(i + 1) : "🔒"); b.disabled = !ok;
      b.setAttribute("aria-label", two("Bài ", "Puzzle ") + (i + 1));
      if (done) b.append(el("span", "badge", "⭐"));
      b.onclick = () => startLevel(li, i, true);
      box.append(b);
    });
    say(t.intro);
  }
  function enter() {
    G.step = 0; G.tries = 0; G.start = G.s;
    $("foe").style.display = "none";
    say(G.lv.t);
  }
  const same = (a, b) => a.from === b.from && a.to === b.to;
  /* our move was played: right one goes on, a wrong one is explained and taken back */
  function after(side, ev, m) {
    const lv = G.lv, last = G.step === lv.line.length - 1;
    if (side === "b") { G.step++; G.busy = false; say(lv.tactic.then); armIdle(); return; }
    const mate = Chess.inCheck(G.s, "b") && !Chess.legal(G.s, "b").length;
    const right = same(m, lv.line[G.step]) || (last && lv.ok.some(o => same(o, m))) || (last && lv.tactic.mate && mate);
    if (right) {
      if (last || mate) return win(ev);
      sfx.star(); V.burst(m.to, 0xffe27a);
      say(rand(T.right));
      G.step++;
      const tk = G, reply = lv.line[G.step];
      setTimeout(() => { if (G !== tk || G.over) return; const r = Chess.legal(G.s, "b").find(x => same(x, reply)); if (r) doMove(r); }, 1100);
      return;
    }
    const p = me(); if (p) { stat(p).wrong++; dayLog(p).wrong++; }
    G.tries++; sfx.no();
    say(G.tries >= 2 ? lv.tactic.wrong2 : lv.tactic.wrong);
    const tk = G;
    setTimeout(() => {
      if (G !== tk || G.over) return;
      G.s = G.before; G.sel = -1; G.selMoves = []; G.n = Math.max(0, G.n - 1);
      V.build(G.s, G.stars, lv, LOOK.tile);
      G.busy = false;
      if (G.tries >= 2) { G.hint = 1; hintStep(); }
      armIdle();
    }, 2200);
  }
  /* the move the hint points at, and what Little Dragon says about it */
  function hint() { const h = G.lv.line[G.step]; return Chess.legal(G.s, "w").find(x => same(x, h)) || null; }
  function why() { return G.lv.tactic.tip; }
  return { LOOK, level, openHome, openTheme, enter, after, hint, why, isT, themeOf, total, count: li => themeOf(li).p.length };
})();
