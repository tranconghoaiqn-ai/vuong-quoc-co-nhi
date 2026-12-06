// Rules engine: the moves each piece may make, check, mate, and the special moves of the full board.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "./helpers.mjs";
const at = (s, r, c) => r * s.cols + c;
const tos = (s, from, side = "w") => Chess.legal(s, side).filter(m => m.from === from).map(m => m.to).sort((a, b) => a - b);

test("pawn walks one square forward, two on its first move only when allowed", () => {
  let s = Chess.parse(["...", "...", "...", ".P."]);
  assert.deepEqual(tos(s, at(s, 3, 1)), [at(s, 2, 1)]);
  s = Chess.parse(["...", "...", "...", ".P."], { double: true });
  assert.deepEqual(tos(s, at(s, 3, 1)), [at(s, 1, 1), at(s, 2, 1)]);
});
test("pawn captures diagonally, never straight ahead, and stops at rocks", () => {
  const s = Chess.parse(["...", "ppp", ".P."]);
  assert.deepEqual(tos(s, at(s, 2, 1)), [at(s, 1, 0), at(s, 1, 2)]);
  const r = Chess.parse(["...", ".#.", ".P."]);
  assert.deepEqual(tos(r, at(r, 2, 1)), []);
});
test("rook slides straight until a rock or a piece", () => {
  const s = Chess.parse(["*.#*", "..#.", "R...", "..#."]);
  assert.deepEqual(tos(s, at(s, 2, 0)), [at(s, 0, 0), at(s, 1, 0), at(s, 2, 1), at(s, 2, 2), at(s, 2, 3), at(s, 3, 0)]);
});
test("bishop slides on diagonals, knight jumps in an L over rocks", () => {
  const b = Chess.parse(["...", "...", "B.."]);
  assert.deepEqual(tos(b, at(b, 2, 0)), [at(b, 0, 2), at(b, 1, 1)]);
  const n = Chess.parse(["....", "..*.", "###.", ".N.."]);
  assert.ok(tos(n, at(n, 3, 1)).includes(at(n, 1, 2)));
});
test("king may not step into an attacked square", () => {
  const s = Chess.parse(["..*.", ".#.r", "....", "K..."]);
  const k = at(s, 3, 0);
  for (const to of tos(s, k)) assert.equal(Chess.attacked(Chess.apply(s, Chess.legal(s, "w").find(m => m.from === k && m.to === to)), to, "b"), false);
});
test("promotion turns a pawn on the last row into a queen", () => {
  const s = Chess.parse(["...", ".P.", "..."], { promo: true });
  const m = Chess.legal(s, "w").find(m => m.to === at(s, 0, 1));
  assert.equal(Chess.apply(s, m).sq[m.to].t, "Q");
});
test("full board: 20 opening moves, castling and en passant exist", () => {
  const FULL = ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"];
  const opt = { double: true, promo: true, full: true };
  assert.equal(Chess.legal(Chess.parse(FULL, opt), "w").length, 20);
  const c = Chess.parse(["r...k..r", "........", "........", "........", "........", "........", "........", "R...K..R"], opt);
  assert.equal(Chess.legal(c, "w").filter(m => m.castle).length, 2);
  let e = Chess.parse(["....k...", "...p....", "........", "....P...", "........", "........", "........", "....K..."], opt);
  e = Chess.apply(e, Chess.legal(e, "b").find(m => m.from === at(e, 1, 3) && m.to === at(e, 3, 3)));
  assert.ok(Chess.legal(e, "w").some(m => m.ep));
});
test("checkmate: no legal move while in check", () => {
  const s = Chess.parse(["k...", ".Q..", "..K.", "...."], { full: true });
  assert.equal(Chess.inCheck(s, "b"), true);
  assert.equal(Chess.legal(s, "b").length, 0);
});
test("search finds a mate in one", () => {
  const s = Chess.parse(["k...", "....", ".K..", "...Q"], {});
  const m = Chess.best(s, "w", 2).move, a = Chess.apply(s, m);
  assert.equal(Chess.inCheck(a, "b") && Chess.legal(a, "b").length === 0, true);
});
