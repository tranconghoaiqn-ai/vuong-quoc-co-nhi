// Cloud sync: merging with the family copy, retrying when another device wrote first, and deleted profiles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CloudSync, ProfileIO } from "./helpers.mjs";
const kid = (id, done, extra = {}) => ({ id, name: "Bé " + id, av: "🦊", done, ...extra });
function fakeDb(row) {
  const db = { row, writes: 0, beforeUpdate: null,
    async get() { return db.row ? JSON.parse(JSON.stringify(db.row)) : null; },
    async insert(data) { if (db.row) return 0; db.row = { data, rev: 1 }; db.writes++; return 1; },
    async update(data, rev) { if (db.beforeUpdate) { const f = db.beforeUpdate; db.beforeUpdate = null; f(); } if (!db.row || db.row.rev !== rev) return 0; db.row = { data, rev: rev + 1 }; db.writes++; return rev + 1; } };
  return db;
}

test("first sync uploads this device's copy", async () => {
  const db = fakeDb(null), local = { profiles: [kid("a", { "0-0": true })], settings: {}, ts: 5 };
  const r = await CloudSync.syncOnce(db, local);
  assert.equal(r.wrote, true); assert.equal(r.rev, 1); assert.equal(r.changedLocal, false);
  assert.deepEqual(db.row.data.profiles[0].done, { "0-0": true });
});
test("a second device gets the stars from the first and adds its own", async () => {
  const db = fakeDb({ data: { profiles: [kid("a", { "0-0": true })], settings: {}, ts: 5 }, rev: 3 });
  const r = await CloudSync.syncOnce(db, { profiles: [kid("a", { "1-0": true })], settings: {}, ts: 9 });
  assert.equal(r.changedLocal, true); assert.equal(r.rev, 4);
  assert.deepEqual(Object.keys(r.data.profiles[0].done).sort(), ["0-0", "1-0"]);
  assert.deepEqual(Object.keys(db.row.data.profiles[0].done).sort(), ["0-0", "1-0"]);
});
test("nothing new: no write", async () => {
  const data = { profiles: [kid("a", { "0-0": true })], settings: {}, ts: 5 };
  const db = fakeDb({ data, rev: 2 });
  const r = await CloudSync.syncOnce(db, JSON.parse(JSON.stringify(data)));
  assert.equal(r.wrote, false); assert.equal(db.writes, 0);
});
test("if another device writes in between, it reads again and keeps both", async () => {
  const db = fakeDb({ data: { profiles: [kid("a", {})], settings: {}, ts: 1 }, rev: 1 });
  db.beforeUpdate = () => { db.row = { data: { profiles: [kid("a", { "2-0": true })], settings: {}, ts: 2 }, rev: 2 }; };
  const r = await CloudSync.syncOnce(db, { profiles: [kid("a", { "0-0": true })], settings: {}, ts: 3 });
  assert.equal(r.rev, 3);
  assert.deepEqual(Object.keys(db.row.data.profiles[0].done).sort(), ["0-0", "2-0"]);
});
test("a profile deleted on one device does not come back from the other", () => {
  const tab = { profiles: [kid("a", {}), kid("b", {}, { created: 10 })], settings: {}, ts: 50 };
  const pc = { profiles: [kid("a", {})], settings: {}, ts: 60, deleted: { b: 40 } };
  const m = ProfileIO.mergeData(tab, pc);
  assert.deepEqual(m.profiles.map(p => p.id), ["a"]);
  assert.equal(m.deleted.b, 40);
  const again = ProfileIO.mergeData(tab, { profiles: [], settings: {}, ts: 1, deleted: { b: 5 } });
  assert.deepEqual(again.profiles.map(p => p.id).sort(), ["a", "b"], "a profile made after the delete stays");
});
