// Recorded voice, step 1 and 3.
//   node tools/voice-lines.mjs        -> writes app/audio/lines.csv: every sentence Little Dragon can say, with its clip id
//   (record or generate the clips, save each as app/audio/<lang>/<id>.mp3, e.g. app/audio/vi/vi-1a2b3c4d.mp3)
//   node tools/voice-lines.mjs        -> run again: app/audio/clips.json now lists the clips found, then run tools/stamp.mjs
// Sentences with a child's name ("Chào Bin!") cannot be recorded ahead; the device voice says those.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
const APP = fileURLToPath(new URL("../app/", import.meta.url));
const require = createRequire(import.meta.url);

export function loadGameText() {
  const ctx = vm.createContext({});
  for (const f of ["js/core/levels.js", "js/game/text.js"]) vm.runInContext(readFileSync(join(APP, f), "utf8"), ctx, { filename: f });
  return vm.runInContext("({ PN, T, TD, LANDS, BOTS })", ctx);
}

export function collectLines() {
  const VL = require(join(APP, "js/core/voice-lines.js"));
  const { PN, T, TD, LANDS, BOTS } = loadGameText();
  const out = new Map();
  const add = (lang, text, src) => { for (const s of VL.sentences(text)) { const id = VL.lineId(lang, s); if (!out.has(id)) out.set(id, { id, lang, text: s, src }); } };
  const both = (o, src) => { if (o && o.vi) add("vi", o.vi, src); if (o && o.en) add("en", o.en, src); };
  for (const table of [T, TD]) for (const [k, v] of Object.entries(table)) {
    if (Array.isArray(v)) v.forEach(o => both(o, k));
    else if (v && typeof v === "object") both(v, k);
  }
  BOTS.forEach(b => { both(T.botHi(b.name), "botHi"); both(TD.coachBot(b.name), "coachBot"); both(b.name, "bot"); });
  LANDS.forEach(L => { both(TD.coachNext(L.name), "coachNext"); if (L.demo) both(L.demo.t, "demo"); L.levels.forEach(lv => both(lv.t, "level")); });
  const pieces = "PRBNQK".split("");
  pieces.forEach(k => { both(T.hint2(PN[k]), "hint2"); });
  Object.entries(PN).forEach(([k, n]) => {          /* piece names (word chip) and the naming game */
    both(n, "word");
    const isP = pieces.includes(k), viName = isP ? "bạn " + n.vi : n.vi, Cap = viName.charAt(0).toUpperCase() + viName.slice(1);
    both({ vi: Cap + " ở đâu nhỉ? Chạm vào " + viName + " nào!", en: "Where is the " + n.en + "? Tap the " + n.en + "!" }, "find");
    [[Cap + " tiếng Anh là"], ["Chạm vào"], ["nào!"], ["Mình tìm"], ["nhé!"], ["Đây là " + n.vi + ","], ["Đây là " + n.vi + "."]].forEach(([t]) => add("vi", t, "find"));
    add("en", n.en + ".", "find");
    both({ vi: "Mình tìm " + n.vi + " nhé!", en: "Let's find the " + n.en + "!" }, "find");
    both({ vi: "Đây là " + n.vi + ".", en: "This is the " + n.en + "." }, "find");
  });
  const reasons = [["để chiếu hết Vua tím", "to checkmate the purple King"], ["để lấy ngôi sao", "to get the star"], ["để về đích và biến thành Hoàng Hậu", "to reach the end and become a Queen"],
    ["để chiếu Vua tím", "to check the purple King"], ["để cứu Vua của mình", "to save our King"], ["để chạy khỏi nguy hiểm", "to get away from danger"],
    ["theo mũi tên hồng, đó là một nước đi tốt", "along the pink arrow, that is a good move"]].concat(pieces.map(q => ["để bắt bạn " + PN[q].vi + " tím", "to capture the purple " + PN[q].en]));
  pieces.forEach(k => reasons.forEach(([vi, en]) => both({ vi: "Đi bạn " + PN[k].vi + " này " + vi + " nhé!", en: "Move this " + PN[k].en + " " + en + "!" }, "why")));
  return [...out.values()];
}

export function scanClips() {
  const clips = {};
  for (const lang of ["vi", "en"]) {
    const dir = join(APP, "audio", lang); if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).sort()) { const m = f.match(/^((?:vi|en)-[0-9a-f]{8})\.(mp3|m4a|ogg|wav|webm)$/); if (m) clips[m[1]] = "audio/" + lang + "/" + f; }
  }
  return clips;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:path")).resolve(process.argv[1])) {
  const lines = collectLines(), clips = scanClips();
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const csv = ["id,lang,text,file,recorded,source"].concat(lines.map(l => [l.id, l.lang, q(l.text), "audio/" + l.lang + "/" + l.id + ".mp3", clips[l.id] ? "yes" : "", l.src].join(",")));
  writeFileSync(join(APP, "audio", "lines.csv"), "﻿" + csv.join("\r\n") + "\r\n");
  writeFileSync(join(APP, "audio", "clips.json"), JSON.stringify({ version: 1, clips }, null, 1) + "\n");
  const vi = lines.filter(l => l.lang === "vi").length;
  console.log(`audio/lines.csv: ${lines.length} sentences (${vi} vi, ${lines.length - vi} en). audio/clips.json: ${Object.keys(clips).length} clips found.`);
  if (Object.keys(clips).length) console.log("Now run: node tools/stamp.mjs");
}
