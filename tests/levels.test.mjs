// Every level is well formed and can be finished, so an upgrade never leaves a child stuck on a broken level.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess, LANDS, BOTS } from "./helpers.mjs";

function solvable(lv) {
  const s0 = Chess.parse(lv.g, lv.o || {}), q = [[s0, new Set(s0.stars), 0]], seen = new Set();
  let nodes = 0;
  while (q.length && nodes < 60000) {
    const [s, st, d] = q.shift(), k = s.sq.map(p => (p ? p.s + p.t : ".")).join("") + [...st].join(",");
    if (seen.has(k) || d > 10) continue; seen.add(k);
    for (const m of Chess.legal(s, "w")) {
      nodes++; const a = Chess.apply(s, m), st2 = new Set(st); st2.delete(m.to); if (m.jump !== undefined) st2.delete(m.jump);
      const won = (lv.goal === "stars" && !st2.size) || (lv.goal === "capture" && !a.sq.some(p => p && p.s === "b")) ||
        (lv.goal === "promote" && a.sq[m.to].t !== s.sq[m.from].t) || (lv.goal === "check" && Chess.inCheck(a, "b"));
      if (won) return d + 1;
      q.push([a, st2, d + 1]);
    }
  }
  return 0;
}

test("six lands, each with a story demo and a naming game", () => {
  assert.equal(LANDS.length, 6);
  for (const L of LANDS) { assert.ok(L.demo && L.demo.t.vi && L.demo.t.en); assert.ok(L.levels.some(lv => lv.goal === "find")); }
});
test("every level grid is a rectangle of known symbols, with both languages", () => {
  for (const [li, L] of LANDS.entries()) L.levels.forEach((lv, i) => {
    const w = lv.g[0].length;
    for (const row of lv.g) { assert.equal(row.length, w, `land ${li} level ${i}`); assert.match(row, /^[.*#PRBNQKprbnqk]+$/); }
    assert.ok(lv.t && lv.t.vi && lv.t.en, `text for land ${li} level ${i}`);
    assert.ok(lv.g.join("").match(/[PRBNQK]/), `white piece in land ${li} level ${i}`);
  });
});
test("every puzzle level without an opponent can be finished", () => {
  for (const [li, L] of LANDS.entries()) L.levels.forEach((lv, i) => {
    if (lv.bot || lv.goal === "find" || lv.goal === "mate") return;
    assert.ok(solvable(lv) > 0, `land ${li} level ${i + 1} (${lv.goal}) cannot be finished`);
  });
});
test("naming games have at least two different things to find", () => {
  for (const L of LANDS) for (const lv of L.levels.filter(l => l.goal === "find")) {
    const kinds = new Set(lv.g.join("").replace(/\./g, "").split(""));
    assert.ok(kinds.size >= 2);
  }
});
test("ten arena friends, each board kind from easiest to hardest", () => {
  assert.equal(BOTS.length, 10);
  for (let i = 1; i < BOTS.length; i++) if (BOTS[i].kind === BOTS[i - 1].kind) assert.ok(BOTS[i].blunder <= BOTS[i - 1].blunder, BOTS[i].name.en);
  for (const b of BOTS) assert.ok(b.lv && b.lv.arena && b.name.vi && b.name.en);
});
