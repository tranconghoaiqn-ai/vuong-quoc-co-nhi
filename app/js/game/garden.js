"use strict";
/* ================= Word Garden: colours, numbers and directions in English ================= */
const Garden = (() => {
  const C = VOCAB.COLORS, N = VOCAB.NUMBERS, D = VOCAB.DIRS;
  const GOALS = new Set(["color", "count", "dir"]);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const empties = () => shuffle(G.s.sq.map((q, i) => i).filter(i => !G.s.sq[i] && !G.s.rocks.has(i)));
  /* how long Little Dragon needs to say a message, so the next question does not cut it off */
  const talkMs = m => 700 + (S().lang === "both" ? m.vi.length + m.en.length : (m[S().lang] || m.vi).length) * 70;
  const pad = $("numPad");
  function chip(vi, en) {
    const c = $("wordChip"); c.textContent = S().lang === "en" ? en : vi + " · " + en;
    c.classList.add("on"); clearTimeout(chip.t); chip.t = setTimeout(() => c.classList.remove("on"), 2600);
  }
  const is = lv => !!lv && GOALS.has(lv.goal);
  function later(ms, fn) { const tk = G; setTimeout(() => { if (G === tk && !G.over) fn(); }, ms); }
  const right = () => rand(T.right);

  function start() {
    const lv = G.lv; G.left = lv.rounds; G.busy = true; G.want = null; G.stars = new Set();
    if (lv.goal === "color") { G.items = new Map(); const cells = empties(); lv.colors.forEach((k, n) => { G.items.set(cells[n], k); V.balloon(cells[n], C[k].hex); }); }
    if (lv.goal === "dir") { G.king = G.s.sq.findIndex(q => q && q.t === "K"); }
    if (lv.goal === "count") buildPad(lv.max);
    say(lv.t); later(talkMs(lv.t), next);
  }
  function next() {
    const lv = G.lv, last = G.want;
    if (lv.goal === "color") {
      const have = [...new Set(G.items.values())].filter(k => k !== last); G.want = rand(have); const c = C[G.want];
      say({ vi: "Quả bóng màu " + c.vi + " ở đâu? Chạm vào quả bóng màu " + c.vi + " nào!", en: "Where is the " + c.en + " balloon? Tap the " + c.en + " balloon!",
        mix: [["vi", "Màu " + c.vi + " tiếng Anh là"], ["en", c.en + "."], ["vi", "Chạm vào quả bóng"], ["en", c.en], ["vi", "nào!"]] });
      chip(c.vi, c.en);
    } else if (lv.goal === "count") {
      for (const i of G.stars) V.takeStar(i);
      let n; do n = 1 + Math.floor(Math.random() * lv.max); while (n === last && lv.max > 1);
      G.want = n; G.stars = new Set(empties().slice(0, n));
      setTimeout(() => { for (const i of G.stars) V.star(i); }, 450);
      pad.hidden = false;
      say({ vi: "Có mấy ngôi sao? Đếm cùng Rồng Nhỏ rồi chạm vào số đúng nhé!", en: "How many stars? Count with Little Dragon, then tap the number!" });
    } else {
      const can = lv.dirs.filter(k => step(G.king, k) >= 0 && k !== last);
      G.want = rand(can.length ? can : lv.dirs.filter(k => step(G.king, k) >= 0)); const d = D[G.want];
      V.marks(["up", "down", "left", "right"].map(k => step(G.king, k)).filter(i => i >= 0).map(idx => ({ idx, kind: "move" })));
      say({ vi: "Đưa Đức Vua đi " + d.vi + " một ô nào!", en: "Move the King one square " + d.en + "!",
        mix: [["vi", cap(d.vi) + " tiếng Anh là"], ["en", d.en + "."], ["vi", "Đưa Vua đi"], ["en", d.en], ["vi", "nào!"]] });
      chip(d.vi, d.en);
    }
    G.busy = false;
  }
  /* square one step from i in direction k, or -1 off the board */
  function step(i, k) {
    const c = G.s.cols, r = Math.floor(i / c) + D[k].dr, cc = (i % c) + D[k].dc;
    return r < 0 || cc < 0 || r >= G.s.rows || cc >= c ? -1 : r * c + cc;
  }
  function good(msg) {
    const p = me(); if (p) { stat(p).moves++; dayLog(p).moves++; }
    G.left--;
    if (G.left <= 0) { pad.hidden = true; V.marks([]); if (G.items) G.items.forEach((k, i) => V.pop(i, C[k].hex)); return win({}); }
    say(msg); later(Math.max(2600, talkMs(msg)), next);
  }
  function bad(msg) {
    const p = me(); if (p) { stat(p).wrong++; dayLog(p).wrong++; }
    sfx.no(); say(msg); G.busy = false;
  }
  function tap(idx) {
    if (G.busy || G.over || !G.want) return;
    const lv = G.lv;
    if (lv.goal === "color") {
      const k = G.items.get(idx); if (!k) return;
      const c = C[G.want];
      if (k === G.want) {
        G.busy = true; sfx.star(); V.burst(idx, c.hex); V.wiggle(idx); const r = right();
        return good({ vi: r.vi + " Đây là màu " + c.vi + ".", en: r.en + " This is " + c.en + ".", mix: [["vi", r.vi + " Màu " + c.vi + " là"], ["en", c.en + "."]] });
      }
      const w = C[k]; V.wiggle(idx);
      return bad({ vi: "Đây là màu " + w.vi + ". Mình tìm màu " + c.vi + " nhé!", en: "This is " + w.en + ". Let's find " + c.en + "!",
        mix: [["vi", "Đây là màu " + w.vi + ","], ["en", w.en + "."], ["vi", "Mình tìm màu"], ["en", c.en], ["vi", "nhé!"]] });
    }
    if (lv.goal === "dir") {
      const k = ["up", "down", "left", "right"].find(x => step(G.king, x) === idx);
      if (!k) { if (idx !== G.king) V.shake(G.king); else V.nudge(G.king); return; }
      const d = D[G.want];
      if (k === G.want) {
        G.busy = true; sfx.move(); V.marks([]);
        G.s.sq[idx] = G.s.sq[G.king]; G.s.sq[G.king] = null; const from = G.king; G.king = idx;
        const r = right();
        return V.move(from, idx, false).then(() => good({ vi: r.vi + " Vua đã đi " + d.vi + ".", en: r.en + " The King went " + d.en + ".", mix: [["vi", r.vi + " " + cap(d.vi) + " là"], ["en", d.en + "."]] }));
      }
      const w = D[k]; V.shake(G.king);
      return bad({ vi: "Đó là đi " + w.vi + ". Mình cần đi " + d.vi + " nhé!", en: "That is " + w.en + ". We need to go " + d.en + "!",
        mix: [["vi", "Đó là đi " + w.vi + ","], ["en", w.en + "."], ["vi", "Mình cần đi"], ["en", d.en], ["vi", "nhé!"]] });
    }
  }
  function answer(n) {
    if (!G || G.over || G.busy || G.lv.goal !== "count" || !G.want) return;
    const w = N[n];
    if (n === G.want) {
      G.busy = true; pad.hidden = true; sfx.star();
      [...G.stars].forEach((i, k) => setTimeout(() => { V.burst(i, 0xffe27a); tone(520 + k * 90, .12); }, 350 * k));
      const vis = N.slice(1, n + 1), viList = vis.map(x => x.vi).join(", "), enList = vis.map(x => x.en).join(", ");
      chip(String(n) + " " + w.vi, w.en);
      return good({ vi: cap(viList) + "! " + cap(w.vi) + " ngôi sao.", en: cap(enList) + "! " + cap(w.en) + (n > 1 ? " stars." : " star."),
        mix: [["vi", "Đúng rồi! Có " + w.vi + " ngôi sao."], ["en", cap(enList) + "!"]] });
    }
    chip(String(n) + " " + w.vi, w.en);
    bad({ vi: "Đó là số " + w.vi + ". Chưa đúng rồi, mình đếm lại thật chậm nhé!", en: "That is " + w.en + ". Not quite, let's count again slowly!" });
  }
  function buildPad(max) {
    pad.textContent = "";
    for (let n = 1; n <= max; n++) {
      const b = el("button", "num-btn block"); b.type = "button"; b.setAttribute("aria-label", n + " · " + N[n].vi + " · " + N[n].en);
      b.append(el("span", "d", String(n)), el("span", "w", S().lang === "en" ? N[n].en : N[n].vi + " · " + N[n].en));
      b.onclick = () => answer(n); pad.append(b);
    }
  }
  return { is, start, tap, answer, next };
})();
