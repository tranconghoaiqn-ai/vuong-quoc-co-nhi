// Backup file: export, import and merge never lose a finished level.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ProfileIO } from "./helpers.mjs";
const kid = (id, done, extra = {}) => ({ id, name: "Bé " + id, av: "🦊", done, ...extra });

test("an exported file reads back the same", () => {
  const data = { profiles: [kid("a", { "0-0": true })], settings: { lang: "vi" }, ts: 5 };
  const r = ProfileIO.parseImport(JSON.stringify(ProfileIO.makeExport(data, "1.0.0", 0)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, data);
});
test("bad files are refused with a reason", () => {
  assert.equal(ProfileIO.parseImport("not json").error, "json");
  assert.equal(ProfileIO.parseImport('{"hello":1}').error, "format");
  assert.equal(ProfileIO.parseImport(JSON.stringify({ format: ProfileIO.FORMAT, version: 99, data: { profiles: [] } })).error, "newer");
  assert.equal(ProfileIO.parseImport(JSON.stringify({ format: ProfileIO.FORMAT, version: 1, data: { profiles: [{ nope: 1 }] } })).error, "profiles");
});
test("a raw copy of the saved data is accepted too", () => {
  const r = ProfileIO.parseImport(JSON.stringify({ profiles: [kid("a", {})], settings: {}, ts: 1 }));
  assert.equal(r.ok, true);
});
test("merging keeps the stars from both devices and the bigger counters", () => {
  const tab = { profiles: [kid("a", { "0-0": true, "0-1": true }, { wins: 2, games: 5, upd: 10, st: { sec: 600, moves: 40 }, log: { "2026-12-1": { sec: 300 } } })], settings: { lang: "vi" }, ts: 10 };
  const pc = { profiles: [kid("a", { "1-0": true }, { wins: 4, games: 4, upd: 20, st: { sec: 100, moves: 90 }, log: { "2026-12-2": { sec: 50 } } }), kid("b", { "0-0": true })], settings: { lang: "en" }, ts: 20 };
  const m = ProfileIO.mergeData(tab, pc);
  assert.equal(m.profiles.length, 2);
  const a = m.profiles.find(p => p.id === "a");
  assert.deepEqual(Object.keys(a.done).sort(), ["0-0", "0-1", "1-0"]);
  assert.equal(a.wins, 4); assert.equal(a.games, 5);
  assert.deepEqual(a.st, { sec: 600, moves: 90 });
  assert.deepEqual(Object.keys(a.log).sort(), ["2026-12-1", "2026-12-2"]);
  assert.equal(m.settings.lang, "en", "newer copy's settings win");
  assert.equal(m.ts, 20);
});
test("merging an older file keeps local settings", () => {
  const m = ProfileIO.mergeData({ profiles: [], settings: { lang: "vi" }, ts: 30 }, { profiles: [], settings: { lang: "en" }, ts: 1 });
  assert.equal(m.settings.lang, "vi");
});
test("file name carries the date", () => {
  assert.match(ProfileIO.fileName(Date.UTC(2026, 11, 6, 12)), /^co-nhi-tien-do-2026-12-0[67]\.json$/);
});

test("merging keeps stickers bought on either device", () => {
  const m = ProfileIO.mergeData({ profiles: [kid("a", {}, { stickers: ["animals-0"], upd: 1 })], settings: {}, ts: 1 }, { profiles: [kid("a", {}, { stickers: ["fruits-2"], upd: 2 })], settings: {}, ts: 2 });
  assert.deepEqual(m.profiles[0].stickers.sort(), ["animals-0", "fruits-2"]);
});
