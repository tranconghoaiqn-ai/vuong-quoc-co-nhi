// Little Dragon's game review: kind words for good moves, a better move shown for a mistake.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Review } from "./helpers.mjs";

const lv = g => ({ g, o: {} });
const game = (g, moves) => Review.record(lv(g), moves.map(([from, to]) => ({ from, to })));
const HANG = ["k....", ".....", "..r..", ".....", "Q...K"];

test("taking a rook for free is a great move", () => {
  const a = Review.analyze(game(HANG, [[20, 12]]), "w");
  assert.equal(a.notes.length, 1);
  assert.equal(a.notes[0].kind, "great");
  assert.match(a.notes[0].vi, /bắt được bạn Xe tím/);
  assert.match(a.notes[0].en, /takes the purple Rook/);
});
test("leaving the Queen where the rook takes it is a mistake, with the better move", () => {
  const a = Review.analyze(game(HANG, [[20, 22], [12, 22]]), "w");
  const n = a.notes[0];
  assert.equal(n.kind, "oops");
  assert.match(n.vi, /Hậu trắng bị bắt/);
  assert.deepEqual(n.better, { from: 20, to: 12 });
  assert.equal(a.notes[1].kind, "foe", "the bot's moves are told, not judged");
  assert.match(a.notes[1].vi, /Xe tím bắt bạn Hậu trắng/);
  assert.equal(a.summary.oops, 1);
  assert.match(a.summary.vi, /cẩn thận/);
});
test("checkmate is cheered", () => {
  const a = Review.analyze(game(["k....", "..Q..", ".K..."], [[7, 6]]), "w");
  assert.equal(a.notes[0].kind, "great");
  assert.match(a.notes[0].vi, /chiếu hết/);
  assert.match(a.summary.en, /1 great move/);
});
test("two players: both sides get advice", () => {
  const a = Review.analyze(game(HANG, [[20, 21], [12, 22]]), "both");
  assert.notEqual(a.notes[1].kind, "foe");
});
test("a broken move list stops the replay instead of throwing", () => {
  const a = Review.analyze(game(HANG, [[20, 12], [3, 3], [0, 1]]), "w");
  assert.equal(a.moves.length, 1);
  assert.equal(a.states.length, 2);
});
test("a profile keeps only its three newest games", () => {
  let list = [];
  for (let k = 0; k < 5; k++) { const g = game(HANG, [[20, 12]]); g.at = 1000 + k; list = Review.remember(list, g); }
  assert.equal(list.length, 3);
  assert.deepEqual(list.map(g => g.at), [1004, 1003, 1002]);
  assert.ok(JSON.stringify(list).length < 2000, "replays must stay small for saving and syncing");
});
test("every review sentence has both languages, for the recording list", () => {
  const all = Review.phrases();
  assert.ok(all.length > 100);
  for (const m of all) { assert.ok(m.vi && m.en, JSON.stringify(m)); }
});
