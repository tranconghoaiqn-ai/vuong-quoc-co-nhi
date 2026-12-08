// The installable app: manifest, icons, every script the page loads, and the offline file list in sw.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { APP } from "./helpers.mjs";
import { appFiles, buildId, precacheList } from "../tools/stamp.mjs";

const html = readFileSync(APP + "index.html", "utf8");
test("every file the page links to exists", () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  assert.ok(refs.length > 20);
  for (const r of refs) assert.ok(existsSync(APP + r), "missing " + r);
});
test("the page loads no code or fonts from other sites, so it works offline", () => {
  assert.doesNotMatch(html, /(src|href)="https?:/);
});
test("manifest is installable: name, start url, standalone or fullscreen, 192 and 512 icons, maskable", () => {
  const m = JSON.parse(readFileSync(APP + "manifest.webmanifest", "utf8"));
  assert.ok(m.name && m.short_name && m.start_url);
  assert.ok(["fullscreen", "standalone"].includes(m.display));
  const sizes = m.icons.map(i => i.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(m.icons.some(i => i.purpose === "maskable"));
  for (const i of m.icons) {
    assert.ok(existsSync(APP + i.src));
    const png = readFileSync(APP + i.src), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    assert.equal(w + "x" + h, i.sizes, i.src);
  }
});
test("sw.js lists every app file and the build id is current (run: node tools/stamp.mjs)", () => {
  const sw = readFileSync(APP + "sw.js", "utf8");
  const listed = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  assert.deepEqual(listed, precacheList());
  const build = sw.match(/const BUILD = "([^"]*)";/)[1];
  assert.equal(build, buildId(), "files changed since the last stamp");
  assert.match(readFileSync(APP + "js/config.js", "utf8"), new RegExp('build: "' + build + '"'));
});
test("scripts load in an order where each one only uses what came before", () => {
  const order = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const pos = f => order.indexOf(f);
  assert.ok(pos("js/vendor/three.min.js") < pos("js/game/board3d.js"));
  assert.ok(pos("js/core/chess.js") < pos("js/core/levels.js"));
  assert.ok(pos("js/game/helpers.js") < pos("js/game/voice.js"));
  assert.ok(pos("js/vendor/supabase.min.js") < pos("js/game/cloud.js"));
  assert.ok(pos("js/core/cloud-sync.js") < pos("js/game/cloud.js") && pos("js/config.js") < pos("js/game/cloud.js"));
  assert.ok(pos("js/game/parent.js") < pos("js/game/account.js"));
  assert.ok(pos("js/game/account.js") < pos("js/game/gatekey.js"));
  assert.equal(order[order.length - 1], "js/game/start.js");
  assert.ok(pos("js/core/tactics.js") < pos("js/game/text.js") && pos("js/core/engine.js") < pos("js/game/cpu.js"));
  for (const f of appFiles().filter(f => f.startsWith("js/") && f.endsWith(".js") && !f.endsWith("-worker.js"))) assert.ok(order.includes(f), f + " is not loaded by index.html");
});
