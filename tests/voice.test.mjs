// Recorded voice: stable clip ids, sentence cutting, and the list of lines to record.
import { test } from "node:test";
import assert from "node:assert/strict";
import { VoiceLines } from "./helpers.mjs";
import { collectLines, scanClips } from "../tools/voice-lines.mjs";

test("clip ids are stable and depend on language and text only", () => {
  assert.equal(VoiceLines.lineId("vi", "Giỏi quá!"), VoiceLines.lineId("vi", "  Giỏi   quá! "));
  assert.notEqual(VoiceLines.lineId("vi", "Giỏi quá!"), VoiceLines.lineId("en", "Giỏi quá!"));
  assert.match(VoiceLines.lineId("en", "Great job!"), /^en-[0-9a-f]{8}$/);
  assert.equal(VoiceLines.lineId("vi", "Giỏi quá!"), "vi-" + VoiceLines.lineId("vi", "Giỏi quá!").slice(3));
});
test("lines are cut into sentences", () => {
  assert.deepEqual(VoiceLines.sentences("Chiếu hết! Bạn thắng rồi! Hay lắm."), ["Chiếu hết!", "Bạn thắng rồi!", "Hay lắm."]);
  assert.deepEqual(VoiceLines.sentences("Tốt"), ["Tốt"]);
  assert.deepEqual(VoiceLines.segments([["vi", "A. B!"], ["en", "C?"]]).map(s => s.text), ["A.", "B!", "C?"]);
});
test("the recording list covers praise, level stories and the naming game in both languages", () => {
  const lines = collectLines(), has = (lang, text) => lines.some(l => l.lang === lang && l.text === text);
  assert.ok(lines.length > 400);
  assert.ok(has("vi", "Giỏi quá!") && has("en", "Great job!"));
  assert.ok(has("vi", "Đây là bạn Tốt."));
  assert.ok(has("vi", "Bạn Tốt ở đâu nhỉ?") && has("en", "Tap the Knight!"));
  assert.equal(new Set(lines.map(l => l.id)).size, lines.length, "ids are unique");
});
test("clips.json lists only well-named files", () => {
  for (const [id, path] of Object.entries(scanClips())) assert.match(path, new RegExp("^audio/(vi|en)/" + id + "\\.(mp3|m4a|ogg|wav|webm)$"));
});
