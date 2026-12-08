// The computer opponent (engine.js) follows the game's own rules, finds the obvious, gets stronger by level;
// every tactics puzzle is legal in the game and its line can be played to the end.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Chess, Engine, TACTICS } from "./helpers.mjs";

const FULL = ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"];
const FO = { double: true, promo: true, full: true };
const MINI = ["..k.r", ".ppp.", ".....", ".PPP.", "R.KQ."];
const sqi = s => (8 - Number(s[1])) * 8 + (s.charCodeAt(0) - 97);
const grid = fen => fen.split("/").map(r => r.replace(/\d/g, d => ".".repeat(Number(d))));
function seeded(n) { return () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648); }

test("engine move lists match the game's rules on random games (8×8, 5×5, rocks)", () => {
  const rnd = seeded(7);
  for (const [g, o] of [[FULL, FO], [MINI, { promo: true }], [["*.#.p", "..#..", "R...*", "..#..", "p.#.*"], {}]]) {
    for (let game = 0; game < 15; game++) {
      let s = Chess.parse(g, o), side = "w";
      for (let ply = 0; ply < 100; ply++) {
        const a = Chess.legal(s, side);
        assert.equal(Engine.countLegal(s, side), a.length);
        if (!a.length) break;
        s = Chess.apply(s, a[Math.floor(rnd() * a.length)]); side = side === "w" ? "b" : "w";
      }
    }
  }
});
test("engine returns a legal game move, takes a free queen and mates in one", () => {
  const s0 = Chess.parse(FULL, FO);
  const r = Engine.pick(s0, "w", Engine.LEVELS[4]);
  assert.ok(Chess.legal(s0, "w").some(m => m.from === r.move.from && m.to === r.move.to));
  const free = Chess.parse(["....k...", "........", "........", "...q....", "........", "........", "...R....", "....K..."], {});
  assert.equal(Engine.pick(free, "w", { depth: 2 }).move.to, sqi("d5"));
  const mate = Chess.parse(["......k.", ".....ppp", "........", "........", "........", "........", "........", "R.....K."], {});
  const m = Engine.pick(mate, "w", { depth: 3 }).move;
  assert.equal(m.to, sqi("a8"));
});
test("eight computer levels, the strongest beats the weakest on the small board", () => {
  assert.equal(Engine.LEVELS.length, 8);
  let strongWins = 0;
  for (let game = 0; game < 4; game++) {
    let s = Chess.parse(MINI, { promo: true }), side = "w", result = 0;
    for (let ply = 0; ply < 120 && !result; ply++) {
      const lv = side === "w" ? Engine.LEVELS[6] : Engine.LEVELS[0];
      const r = Engine.pick(s, side, Object.assign({}, lv, { ms: 150, depth: Math.min(lv.depth, 4) }));
      if (!r.move) { result = Chess.inCheck(s, side) ? (side === "w" ? -1 : 1) : 2; break; }
      s = Chess.apply(s, r.move); side = side === "w" ? "b" : "w";
    }
    if (result === 1) strongWins++;
  }
  assert.ok(strongWins >= 3, "level 7 won " + strongWins + "/4 against level 1");
});

const LEGAL = JSON.parse(readFileSync(new URL("./tactics-legal.json", import.meta.url), "utf8"));
test("tactics: eight themes in both languages, each with at least 8 puzzles", () => {
  assert.equal(TACTICS.length, 8);
  for (const t of TACTICS) {
    for (const k of ["name", "intro", "ask", "tip", "then", "wrong", "wrong2", "done"]) assert.ok(t[k] && t[k].vi && t[k].en, t.id + " " + k);
    assert.ok(t.p.length >= 8, t.id);
  }
});
test("tactics: every puzzle is legal in the game and its line plays to the end", () => {
  for (const t of TACTICS) t.p.forEach((z, i) => {
    const name = t.id + " #" + (i + 1);
    let s = Chess.parse(grid(z[0]), { double: true, promo: true, std: true });
    assert.equal(Chess.inCheck(s, "w"), false, name + ": child starts in check");
    assert.equal(Chess.legal(s, "w").length, LEGAL[t.id][i], name + ": move count differs from real chess");
    const line = z[1].split(" ");
    line.forEach((u, k) => {
      const side = k % 2 ? "b" : "w", m = Chess.legal(s, side).find(x => x.from === sqi(u.slice(0, 2)) && x.to === sqi(u.slice(2, 4)));
      assert.ok(m, name + ": move " + u + " is not legal");
      s = Chess.apply(s, m);
    });
    if (t.mate) assert.ok(Chess.inCheck(s, "b") && !Chess.legal(s, "b").length, name + ": does not end in checkmate");
    else assert.ok(line.length === 1 ? true : Chess.legal(s, "b").length > 0, name);
  });
});
