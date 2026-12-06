/* Word Garden: English words beyond the piece names (colours, numbers, directions) and the sticker book.
   Adds one land to LANDS. Goals: color (tap the balloon of the asked colour), count (how many stars),
   dir (move the King one square the asked way). */
(function (root) {
  "use strict";
  var COLORS = {
    red: { vi: "đỏ", en: "red", hex: 0xff4d4d }, yellow: { vi: "vàng", en: "yellow", hex: 0xffd21a },
    blue: { vi: "xanh dương", en: "blue", hex: 0x3b82e0 }, green: { vi: "xanh lá", en: "green", hex: 0x3fbf5a },
    purple: { vi: "tím", en: "purple", hex: 0x9b6bf0 }, orange: { vi: "cam", en: "orange", hex: 0xff8a3c },
    pink: { vi: "hồng", en: "pink", hex: 0xff7dc0 }, white: { vi: "trắng", en: "white", hex: 0xffffff }
  };
  var NUMBERS = [null, { vi: "một", en: "one" }, { vi: "hai", en: "two" }, { vi: "ba", en: "three" }, { vi: "bốn", en: "four" },
    { vi: "năm", en: "five" }, { vi: "sáu", en: "six" }];
  var DIRS = {
    up: { vi: "lên trên", en: "up", dr: -1, dc: 0 }, down: { vi: "xuống dưới", en: "down", dr: 1, dc: 0 },
    left: { vi: "sang trái", en: "left", dr: 0, dc: -1 }, right: { vi: "sang phải", en: "right", dr: 0, dc: 1 }
  };
  function s(e, vi, en) { return { e: e, vi: vi, en: en }; }
  var STICKERS = [
    { id: "animals", name: { vi: "Con vật", en: "Animals" }, items: [s("🐶", "con chó", "dog"), s("🐱", "con mèo", "cat"), s("🐰", "con thỏ", "rabbit"), s("🐼", "gấu trúc", "panda"),
      s("🐘", "con voi", "elephant"), s("🦒", "hươu cao cổ", "giraffe"), s("🐵", "con khỉ", "monkey"), s("🐧", "chim cánh cụt", "penguin")] },
    { id: "vehicles", name: { vi: "Xe cộ", en: "Vehicles" }, items: [s("🚗", "ô tô", "car"), s("🚌", "xe buýt", "bus"), s("🚲", "xe đạp", "bicycle"), s("✈️", "máy bay", "airplane"),
      s("🚂", "tàu hỏa", "train"), s("🚀", "tên lửa", "rocket"), s("⛵", "thuyền buồm", "sailboat"), s("🚁", "trực thăng", "helicopter")] },
    { id: "fruits", name: { vi: "Trái cây", en: "Fruits" }, items: [s("🍎", "quả táo", "apple"), s("🍌", "quả chuối", "banana"), s("🍉", "dưa hấu", "watermelon"), s("🍇", "chùm nho", "grapes"),
      s("🍓", "dâu tây", "strawberry"), s("🥭", "quả xoài", "mango"), s("🍊", "quả cam", "orange"), s("🍍", "quả dứa", "pineapple")] }
  ];
  STICKERS.forEach(function (a) { a.items.forEach(function (it, k) { it.id = a.id + "-" + k; }); });
  var STICKER_COST = 2;

  var LAND = { icon: "🌻", piece: null, free: true, tile: 0xb8e986, css: "#3fae5a", name: { vi: "Vườn Từ Vựng", en: "Word Garden" }, levels: [
    { g: ["...", "...", "..."], goal: "color", colors: ["red", "yellow", "blue"], rounds: 3,
      t: { vi: "Chào mừng tới Vườn Từ Vựng! Hôm nay mình học tên các màu bằng tiếng Anh. Nghe Rồng Nhỏ gọi màu, rồi chạm vào quả bóng đúng màu nhé!", en: "Welcome to the Word Garden! Today we learn colours in English. Listen to Little Dragon, then tap the balloon of that colour!" } },
    { g: ["....", "....", "....", "...."], goal: "count", max: 3, rounds: 3,
      t: { vi: "Mình cùng đếm ngôi sao bằng tiếng Anh nhé! Đếm xong, chạm vào con số đúng ở dưới.", en: "Let's count the stars in English! Then tap the right number below." } },
    { g: [".....", ".....", "..K..", ".....", "....."], goal: "dir", dirs: ["up", "down"], rounds: 4,
      t: { vi: "Đức Vua muốn đi dạo! Nghe Rồng Nhỏ nói hướng, rồi chạm vào ô để đưa Vua đi đúng hướng nhé.", en: "The King wants a walk! Listen for the direction, then tap a square to move the King that way." } },
    { g: ["....", "....", "....", "...."], goal: "color", colors: ["red", "yellow", "blue", "green", "purple"], rounds: 4,
      t: { vi: "Thêm hai màu mới: xanh lá và tím. Tìm đúng quả bóng nào!", en: "Two new colours: green and purple. Find the right balloon!" } },
    { g: ["....", "....", "....", "...."], goal: "count", max: 5, rounds: 4,
      t: { vi: "Lần này có tới năm ngôi sao. Đếm thật chậm nhé!", en: "This time there can be five stars. Count slowly!" } },
    { g: [".....", ".....", "..K..", ".....", "....."], goal: "dir", dirs: ["up", "down", "left", "right"], rounds: 5,
      t: { vi: "Bây giờ Vua đi được cả sang trái và sang phải. Nghe kỹ nhé!", en: "Now the King can go left and right too. Listen carefully!" } },
    { g: [".....", ".....", ".....", "....."], goal: "color", colors: ["red", "yellow", "blue", "green", "purple", "orange", "pink"], rounds: 5,
      t: { vi: "Vườn bóng bảy màu! Thêm màu cam và màu hồng.", en: "A rainbow garden! Orange and pink join in." } },
    { g: [".....", ".....", ".....", "....."], goal: "count", max: 6, rounds: 4,
      t: { vi: "Thử thách cuối: đếm tới sáu ngôi sao!", en: "Last challenge: count up to six stars!" } }
  ] };
  var api = { COLORS: COLORS, NUMBERS: NUMBERS, DIRS: DIRS, STICKERS: STICKERS, STICKER_COST: STICKER_COST, LAND: LAND,
    WORD_GOALS: ["find", "color", "count", "dir"] };
  if (root.LANDS && !root.LANDS.some(function (l) { return l.free; })) root.LANDS.push(LAND);
  root.VOCAB = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
