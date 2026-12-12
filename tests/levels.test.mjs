// Every level is well formed and can be finished, so an upgrade never leaves a child stuck on a broken level.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess, LANDS, BOTS, VOCAB } from "./helpers.mjs";
const CHESS_LANDS = LANDS.filter(l => !l.free);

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

test("six chess lands, each with a story demo and a naming game", () => {
  assert.equal(CHESS_LANDS.length, 6);
  for (const L of CHESS_LANDS) { assert.ok(L.demo && L.demo.t.vi && L.demo.t.en); assert.ok(L.levels.some(lv => lv.goal === "find")); }
});
test("every level grid is a rectangle of known symbols, with both languages", () => {
  for (const [li, L] of CHESS_LANDS.entries()) L.levels.forEach((lv, i) => {
    const w = lv.g[0].length;
    for (const row of lv.g) { assert.equal(row.length, w, `land ${li} level ${i}`); assert.match(row, /^[.*#PRBNQKprbnqk]+$/); }
    assert.ok(lv.t && lv.t.vi && lv.t.en, `text for land ${li} level ${i}`);
    assert.ok(lv.g.join("").match(/[PRBNQK]/), `white piece in land ${li} level ${i}`);
  });
});
test("every puzzle level without an opponent can be finished", () => {
  for (const [li, L] of CHESS_LANDS.entries()) L.levels.forEach((lv, i) => {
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

test("Word Garden: always open, every level has a known goal, enough room and both languages", () => {
  const L = LANDS.find(l => l.free);
  assert.ok(L && L === LANDS[LANDS.length - 1], "Word Garden is the last land");
  for (const [i, lv] of L.levels.entries()) {
    assert.ok(["color", "count", "dir"].includes(lv.goal), "level " + (i + 1));
    assert.ok(lv.t.vi && lv.t.en && lv.rounds >= 3);
    const cells = lv.g.join("").length;
    if (lv.goal === "color") { for (const c of lv.colors) assert.ok(VOCAB.COLORS[c], c); assert.ok(lv.colors.length <= cells); }
    if (lv.goal === "count") { assert.ok(lv.max >= 2 && lv.max <= 6 && lv.max <= cells); }
    if (lv.goal === "dir") { assert.equal((lv.g.join("").match(/K/g) || []).length, 1); for (const d of lv.dirs) assert.ok(VOCAB.DIRS[d]); }
  }
});
test("sticker book: 3 albums of 8, unique ids, names in both languages", () => {
  const all = VOCAB.STICKERS.flatMap(a => a.items);
  assert.equal(VOCAB.STICKERS.length, 3); assert.equal(all.length, 24);
  assert.equal(new Set(all.map(s => s.id)).size, 24);
  for (const s of all) assert.ok(s.e && s.vi && s.en);
});

test("each story demo moves its piece only the way that piece really moves", () => {
  for (const [li, L] of LANDS.entries()) {
    if (!L.demo) continue;
    const s0 = Chess.parse(L.demo.g, {}), from0 = s0.sq.findIndex(q => q && q.t === L.piece);
    assert.ok(from0 >= 0, `land ${li}: demo has no ${L.piece}`);
    let s = s0, at = from0;
    for (const [r, c] of L.demo.path) {
      const to = r * s.cols + c;
      const ok = Chess.pseudo(s, at, false).some(m => m.to === to);
      assert.ok(ok, `land ${li} (${L.piece}) demo: ${at} -> ${to} is not a real ${L.piece} move`);
      const n = Chess.clone(s); n.sq[to] = n.sq[at]; n.sq[at] = null; s = n; at = to;
    }
  }
});
