"use strict";
/* ================= sticker book: trade stars for stickers, tap a sticker to hear its name ================= */
const Stickers = (() => {
  const COST = VOCAB.STICKER_COST, ALL = VOCAB.STICKERS.flatMap(a => a.items);
  let album = 0;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const owned = p => new Set(p.stickers || []);
  const earned = p => Object.keys(p.done || {}).length;
  const balance = p => Math.max(0, earned(p) - (p.stickers || []).length * COST);
  function wallet() { const p = me(); $("starWallet").textContent = p ? "⭐ " + balance(p) : ""; }
  function open() {
    const p = me(); if (!p) return openProfiles();
    show("stickers"); render();
    const have = (p.stickers || []).length;
    say(have ? { vi: "Sổ nhãn dán của bạn đây! Chạm vào nhãn dán để nghe tên nhé.", en: "Here is your sticker book! Tap a sticker to hear its name." }
      : { vi: "Mỗi " + COST + " ngôi sao đổi được một nhãn dán. Chọn nhãn dán bạn thích nào!", en: "Every " + COST + " stars buy one sticker. Pick one you like!" });
  }
  function render() {
    const p = me(); if (!p) return;
    const own = owned(p), bal = balance(p);
    $("stTitle").textContent = two("Sổ Nhãn Dán", "Sticker Book");
    $("stWallet").textContent = "⭐ " + bal + " · " + two("mỗi nhãn dán " + COST + " sao", COST + " stars each");
    const tabs = $("stTabs"); tabs.textContent = "";
    VOCAB.STICKERS.forEach((a, k) => {
      const n = a.items.filter(it => own.has(it.id)).length;
      const b = el("button", "st-tab" + (k === album ? " sel" : ""), a.items[0].e + " " + tx(a.name) + " " + n + "/" + a.items.length); b.type = "button";
      b.onclick = () => { album = k; sfx.tap(); render(); }; tabs.append(b);
    });
    const grid = $("stGrid"); grid.textContent = "";
    for (const it of VOCAB.STICKERS[album].items) {
      const has = own.has(it.id), b = el("button", "st-card" + (has ? " has" : bal >= COST ? " can" : "")); b.type = "button";
      b.append(el("span", "st-e", it.e), el("span", "st-n", has ? (S().lang === "en" ? it.en : it.vi + " · " + it.en) : bal >= COST ? "⭐ " + COST : "🔒"));
      b.setAttribute("aria-label", has ? it.vi + " · " + it.en : two("Nhãn dán chưa mở", "Locked sticker"));
      b.onclick = () => tapSticker(it, b); grid.append(b);
    }
    wallet();
  }
  function tapSticker(it, b) {
    const p = me(); if (!p) return;
    if (owned(p).has(it.id)) {
      sfx.tap(); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
      return say({ vi: cap(it.vi) + ".", en: cap(it.en) + ".", mix: [["vi", cap(it.vi) + " tiếng Anh là"], ["en", it.en + "."]] });
    }
    const bal = balance(p);
    if (bal < COST) {
      sfx.no(); const need = COST - bal;
      return say({ vi: "Cần thêm " + need + " ngôi sao nữa. Qua thêm màn chơi để có sao nhé!", en: "You need " + need + " more " + (need > 1 ? "stars" : "star") + ". Finish more levels to earn stars!" });
    }
    p.stickers = (p.stickers || []).concat(it.id); save();
    sfx.win(); confetti(); render();
    const card = [...$("stGrid").children].find(x => x.getAttribute("aria-label") === it.vi + " · " + it.en); if (card) card.classList.add("pop");
    say({ vi: "Bạn có nhãn dán mới: " + it.vi + "!", en: "A new sticker: " + it.en + "!", mix: [["vi", "Nhãn dán mới!"], ["vi", cap(it.vi) + " tiếng Anh là"], ["en", it.en + "."]] });
    Bridge.emit("sticker", { id: it.id, total: p.stickers.length, of: ALL.length });
  }
  $("stBack").onclick = () => openWorld(true);
  $("stickerBtn").onclick = () => { sfx.tap(); open(); };
  return { open, render, wallet, balance, earned };
})();
