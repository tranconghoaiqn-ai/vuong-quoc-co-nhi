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
  for (const f of ["js/core/levels.js", "js/core/tactics.js", "js/core/vocab.js", "js/core/chess.js", "js/core/review.js", "js/game/text.js"]) vm.runInContext(readFileSync(join(APP, f), "utf8"), ctx, { filename: f });
  return vm.runInContext("({ PN, T, TD, LANDS, BOTS, VOCAB, Review, TACTICS })", ctx);
}

export function collectLines() {
  const VL = require(join(APP, "js/core/voice-lines.js"));
  const { PN, T, TD, LANDS, BOTS, VOCAB, Review, TACTICS } = loadGameText();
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
  /* Word Garden: the same sentences garden.js and stickers.js build */
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1), rights = T.right;
  const C = Object.values(VOCAB.COLORS), D = Object.values(VOCAB.DIRS), N = VOCAB.NUMBERS;
  for (const c of C) {
    both({ vi: "Quả bóng màu " + c.vi + " ở đâu? Chạm vào quả bóng màu " + c.vi + " nào!", en: "Where is the " + c.en + " balloon? Tap the " + c.en + " balloon!" }, "garden");
    both({ vi: "Đây là màu " + c.vi + ". Mình tìm màu " + c.vi + " nhé!", en: "This is " + c.en + ". Let's find " + c.en + "!" }, "garden");
    ["Màu " + c.vi + " tiếng Anh là", "Màu " + c.vi + " là", "Đây là màu " + c.vi + ",", "Mình tìm màu"].forEach(t => add("vi", t, "garden"));
    add("en", c.en + ".", "garden"); add("en", c.en, "garden");
  }
  for (const d of D) {
    both({ vi: "Đưa Đức Vua đi " + d.vi + " một ô nào!", en: "Move the King one square " + d.en + "!" }, "garden");
    both({ vi: "Vua đã đi " + d.vi + ".", en: "The King went " + d.en + "." }, "garden");
    both({ vi: "Đó là đi " + d.vi + ". Mình cần đi " + d.vi + " nhé!", en: "That is " + d.en + ". We need to go " + d.en + "!" }, "garden");
    [cap(d.vi) + " tiếng Anh là", cap(d.vi) + " là", "Đưa Vua đi", "Đó là đi " + d.vi + ",", "Mình cần đi"].forEach(t => add("vi", t, "garden"));
    add("en", d.en + ".", "garden"); add("en", d.en, "garden");
  }
  both({ vi: "Có mấy ngôi sao? Đếm cùng Rồng Nhỏ rồi chạm vào số đúng nhé!", en: "How many stars? Count with Little Dragon, then tap the number!" }, "garden");
  for (let n = 1; n < N.length; n++) {
    const vis = N.slice(1, n + 1), w = N[n];
    both({ vi: cap(vis.map(x => x.vi).join(", ")) + "! " + cap(w.vi) + " ngôi sao.", en: cap(vis.map(x => x.en).join(", ")) + "! " + cap(w.en) + (n > 1 ? " stars." : " star.") }, "garden");
    both({ vi: "Đó là số " + w.vi + ". Chưa đúng rồi, mình đếm lại thật chậm nhé!", en: "That is " + w.en + ". Not quite, let's count again slowly!" }, "garden");
    add("vi", "Đúng rồi! Có " + w.vi + " ngôi sao.", "garden");
  }
  rights.forEach(r => both(r, "garden"));
  for (const it of VOCAB.STICKERS.flatMap(a => a.items)) {
    both({ vi: cap(it.vi) + ".", en: cap(it.en) + "." }, "sticker");
    both({ vi: "Bạn có nhãn dán mới: " + it.vi + "!", en: "A new sticker: " + it.en + "!" }, "sticker");
    add("vi", cap(it.vi) + " tiếng Anh là", "sticker"); add("en", it.en + ".", "sticker");
  }
  add("vi", "Nhãn dán mới!", "sticker");
  const COST = VOCAB.STICKER_COST;
  both({ vi: "Mỗi " + COST + " ngôi sao đổi được một nhãn dán. Chọn nhãn dán bạn thích nào!", en: "Every " + COST + " stars buy one sticker. Pick one you like!" }, "sticker");
  for (let need = 1; need <= COST; need++) both({ vi: "Cần thêm " + need + " ngôi sao nữa. Qua thêm màn chơi để có sao nhé!", en: "You need " + need + " more " + (need > 1 ? "stars" : "star") + ". Finish more levels to earn stars!" }, "sticker");
  both({ vi: "Sổ nhãn dán của bạn đây! Chạm vào nhãn dán để nghe tên nhé.", en: "Here is your sticker book! Tap a sticker to hear its name." }, "sticker");
  both({ vi: "Nhờ bố mẹ giúp tạo hồ sơ mới nhé!", en: "Ask a grown-up to help make a new profile!" }, "profile");
  both({ vi: "Nhà mình đã có đủ 8 hồ sơ rồi. Bố mẹ có thể xóa bớt trong góc phụ huynh nhé.", en: "There are already 8 profiles. A grown-up can remove one in the parent corner." }, "profile");
  /* game review: Little Dragon's comment on each kind of move, for every piece and side */
  Review.phrases().forEach(m => both(m, "review"));
  LANDS.filter(L => L.free).forEach(L => L.levels.forEach(lv => both(lv.t, "level")));
  /* 1.6.0: Tactics School and play the computer */
  TACTICS.forEach(t => ["intro", "ask", "tip", "then", "wrong", "wrong2", "done"].forEach(k => both(t[k], "tactics")));
  both({ vi: "Chào mừng tới Trường Chiến Thuật! Mỗi lớp dạy một mẹo hay. Chọn một lớp nhé!", en: "Welcome to the Tactics School! Each class teaches one clever trick. Pick a class!" }, "tactics");
  both({ vi: "Mình đi lại nhé! Lần này nghĩ kỹ hơn nào.", en: "Let's take that back! Think carefully this time." }, "computer");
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
