/* Lands and levels. Grid: top row first. Uppercase = the child's pieces, lowercase = the other side, * star, # rock. */
(function (root) {
  "use strict";
  var FULL = ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"];
  root.LANDS = [
    { icon: "♟︎", piece: "P", tile: 0x9ddc7c, css: "#58c06a", name: { vi: "Làng Tốt Nhỏ", en: "Little Pawn Village" }, levels: [
      { g: ["...", ".*.", "...", ".P."], goal: "stars",
        t: { vi: "Đây là bạn Tốt. Bạn Tốt đi thẳng về phía trước, mỗi lần một ô. Chạm vào bạn Tốt, rồi chạm vào ô sáng để tới chỗ ngôi sao nhé!", en: "This is Pawn. Pawn walks straight ahead, one square at a time. Tap Pawn, then tap the glowing square to reach the star!" } },
      { g: ["...", ".*.", ".*.", ".*.", ".P."], goal: "stars",
        t: { vi: "Đi thẳng lên và nhặt hết ba ngôi sao nào!", en: "Walk straight up and collect all three stars!" } },
      { g: ["...", ".*.", "...", ".P."], goal: "stars", o: { double: true },
        t: { vi: "Ở bước đầu tiên, bạn Tốt có thể nhảy xa hai ô. Thử nhảy tới ngôi sao nào!", en: "On the first move, Pawn can jump two squares. Try jumping to the star!" } },
      { g: ["..*", "...", "#..", "P.P"], goal: "stars",
        t: { vi: "Có một tảng đá chắn đường. Bạn Tốt không đi xuyên qua đá được. Bạn Tốt nào đi được nhỉ?", en: "A rock is in the way. Pawn cannot walk through a rock. Which Pawn can move?" } },
      { g: ["...", "p..", ".P."], goal: "capture",
        t: { vi: "Bạn Tốt bắt quân theo đường chéo. Hãy bắt bạn Tốt tím đang ngủ nào!", en: "Pawn captures diagonally. Catch the sleeping purple Pawn!" } },
      { g: ["..*", "...", ".pp", ".P."], goal: "stars",
        t: { vi: "Bạn Tốt không bắt được quân đứng ngay trước mặt. Hãy bắt bạn ở ô chéo, rồi đi lấy ngôi sao!", en: "Pawn cannot capture the one right in front. Capture the one on the diagonal, then get the star!" } },
      { g: ["...", "...", "...", ".P."], goal: "promote", o: { double: true, promo: true },
        t: { vi: "Khi đi tới hàng cuối cùng, bạn Tốt sẽ biến thành Hoàng Hậu! Đi tới cuối đường nào!", en: "When Pawn reaches the last row, Pawn becomes a Queen! Walk to the end!" } },
      { g: ["...", ".#.", "p..", ".P."], goal: "promote", o: { promo: true },
        t: { vi: "Tảng đá chắn đường rồi. Hãy bắt bạn Tốt tím để đổi đường, rồi về đích nhé!", en: "A rock blocks the way. Capture the purple Pawn to change lanes, then reach the end!" } },
      { g: [".p.p", "....", "....", "....", "P.P."], goal: "promote", bot: true, o: { promo: true },
        t: { vi: "Bây giờ thi chạy nhé! Các bạn Tốt tím cũng biết đi. Ai đưa Tốt về đích trước thì thắng!", en: "Now let's race! The purple Pawns can move too. Whoever gets a Pawn to the end first wins!" } }
    ] },
    { icon: "♜︎", piece: "R", tile: 0xf5b56b, css: "#f08a3c", name: { vi: "Tháp Xe Đá", en: "Rook Tower" }, levels: [
      { g: ["....", "R..*", "...."], goal: "stars",
        t: { vi: "Đây là bạn Xe. Bạn Xe đi thẳng sang ngang, đi xa bao nhiêu cũng được. Lướt tới ngôi sao nào!", en: "This is Rook. Rook slides sideways, as far as it likes. Slide to the star!" } },
      { g: ["*..*", "....", "....", "R..."], goal: "stars",
        t: { vi: "Bạn Xe cũng đi thẳng lên và xuống. Đi lên rồi rẽ ngang để lấy hai ngôi sao nhé!", en: "Rook also goes straight up and down. Go up, then turn sideways to get both stars!" } },
      { g: ["*.#*", "..#.", "R...", "..#."], goal: "stars",
        t: { vi: "Bạn Xe không đi xuyên qua đá được. Hãy tìm đường vòng qua cánh cổng!", en: "Rook cannot go through rocks. Find the way around through the gate!" } },
      { g: ["p..p", "....", "R..."], goal: "capture",
        t: { vi: "Bạn Xe bắt quân trên đường thẳng của mình. Bắt hết hai bạn Tốt tím nào!", en: "Rook captures along its straight lines. Catch both purple Pawns!" } },
      { g: ["*...", "p...", "R..p"], goal: "stars",
        t: { vi: "Bạn Xe không nhảy qua đầu bạn khác được. Phải bắt bạn chắn đường trước, rồi mới tới ngôi sao.", en: "Rook cannot jump over others. Capture the one in the way first, then reach the star." } },
      { g: ["*.#.p", "..#..", "R...*", "..#..", "p.#.*"], goal: "stars",
        t: { vi: "Mê cung đá! Hãy lấy đủ ba ngôi sao.", en: "A rock maze! Collect all three stars." } }
    ] },
    { icon: "♝︎", piece: "B", tile: 0x8fd3e8, css: "#2f9fc4", name: { vi: "Rừng Tượng Phép", en: "Bishop Forest" }, levels: [
      { g: ["...*", "....", "....", "B..."], goal: "stars",
        t: { vi: "Đây là bạn Tượng. Bạn Tượng đi theo đường chéo, đi xa bao nhiêu cũng được. Trượt chéo tới ngôi sao nào!", en: "This is Bishop. Bishop moves on diagonals, as far as it likes. Slide diagonally to the star!" } },
      { g: [".*..", "..*.", "....", "B..."], goal: "stars",
        t: { vi: "Đi chéo một lần, rồi đổi hướng đi chéo lần nữa nhé!", en: "Go diagonally once, then change direction and go diagonally again!" } },
      { g: ["...*", "...*", "....", "BB.."], goal: "stars",
        t: { vi: "Mỗi bạn Tượng chỉ đi trên một màu ô. Ngôi sao nào dành cho bạn Tượng nào nhỉ?", en: "Each Bishop stays on one color of squares. Which star is for which Bishop?" } },
      { g: ["p...", "....", "..p.", "...B"], goal: "capture",
        t: { vi: "Bạn Tượng bắt quân trên đường chéo. Bắt hết hai bạn Tốt tím nào!", en: "Bishop captures on diagonals. Catch both purple Pawns!" } },
      { g: ["..*.*", ".....", "*.#..", ".....", "B...."], goal: "stars",
        t: { vi: "Tảng đá chặn đường chéo rồi. Hãy đi theo các ngôi sao để vòng qua!", en: "A rock blocks the diagonal. Follow the stars to go around!" } },
      { g: ["p..*", "....", ".p..", "R.B."], goal: "stars",
        t: { vi: "Bạn Xe và bạn Tượng cùng làm việc. Lấy ngôi sao nào! Bắt thêm các bạn Tốt tím cũng được.", en: "Rook and Bishop work together. Get the star! You may catch the purple Pawns too." } }
    ] },
    { icon: "♞︎", piece: "N", tile: 0xf7a8c0, css: "#e85a8a", name: { vi: "Trại Ngựa Phi", en: "Knight Camp" }, levels: [
      { g: ["...", ".*.", "...", "N.."], goal: "stars",
        t: { vi: "Đây là bạn Mã. Bạn Mã nhảy theo hình chữ L: hai ô thẳng rồi một ô ngang. Nhảy tới ngôi sao nào!", en: "This is Knight. Knight jumps in an L shape: two squares straight, then one to the side. Jump to the star!" } },
      { g: ["....", "..*.", "###.", ".N.."], goal: "stars",
        t: { vi: "Bạn Mã là bạn duy nhất nhảy qua được đá và các bạn khác. Nhảy qua hàng đá nào!", en: "Knight is the only one who can jump over rocks and others. Jump over the rock wall!" } },
      { g: ["...*", ".*..", "....", "N..."], goal: "stars",
        t: { vi: "Nhảy hai lần để lấy hai ngôi sao nhé!", en: "Jump twice to get both stars!" } },
      { g: [".p..", "....", "..p.", "N..."], goal: "capture",
        t: { vi: "Bạn Mã bắt quân ở ô mình nhảy tới. Bắt hết hai bạn Tốt tím nào!", en: "Knight captures on the square it lands on. Catch both purple Pawns!" } },
      { g: ["..*..", "....*", ".*...", "##...", "N...."], goal: "stars",
        t: { vi: "Đường đua nhảy cóc! Lấy đủ ba ngôi sao.", en: "A hopping race! Collect all three stars." } },
      { g: [".....", "....p", ".p...", "...p.", "N...."], goal: "capture",
        t: { vi: "Bạn Mã dũng cảm, hãy bắt hết ba bạn Tốt tím đang ngủ!", en: "Brave Knight, catch all three sleeping purple Pawns!" } }
    ] },
    { icon: "♛︎", piece: "Q", tile: 0xc9b2f5, css: "#8a5cd6", name: { vi: "Cung Điện Hoàng Hậu", en: "Queen's Palace" }, levels: [
      { g: ["*...", "..*.", "....", "Q..."], goal: "stars",
        t: { vi: "Đây là Hoàng Hậu, quân mạnh nhất. Hoàng Hậu đi thẳng như Xe và đi chéo như Tượng. Lấy hai ngôi sao nào!", en: "This is the Queen, the strongest piece. Queen moves straight like Rook and diagonally like Bishop. Get both stars!" } },
      { g: ["p...p", ".....", ".....", ".....", "Q...p"], goal: "capture",
        t: { vi: "Hoàng Hậu bắt quân ở mọi hướng. Bắt hết ba bạn Tốt tím nào!", en: "Queen captures in every direction. Catch all three purple Pawns!" } },
      { g: ["*.#.*", "..#..", ".....", "..#..", "Q.#.*"], goal: "stars",
        t: { vi: "Hoàng Hậu cũng không đi xuyên qua đá được. Tìm đường lấy ba ngôi sao nhé!", en: "Queen cannot go through rocks either. Find the way to three stars!" } },
      { g: ["p.p.p", ".....", ".....", ".....", "..Q.."], goal: "capture", bot: true, awake: true, o: { promo: true },
        t: { vi: "Các bạn Tốt tím đã thức dậy và đang chạy về đích! Hãy bắt hết trước khi các bạn ấy tới nơi. Cẩn thận, Tốt bắt chéo đấy!", en: "The purple Pawns woke up and are running to the end! Catch them all before they get there. Careful, Pawns capture diagonally!" } },
      { g: ["p.p.p", ".p.p.", ".....", ".....", "R.Q.B"], goal: "capture", bot: true, awake: true, o: { promo: true },
        t: { vi: "Cả đội cùng ra trận: Xe, Hoàng Hậu và Tượng. Bắt hết các bạn Tốt tím nào!", en: "The whole team plays: Rook, Queen and Bishop. Catch all the purple Pawns!" } }
    ] },
    { icon: "♚︎", piece: "K", tile: 0xffd76b, css: "#e0a100", name: { vi: "Ngai Vàng Đức Vua", en: "The King's Throne" }, levels: [
      { g: ["..*", "...", "K.."], goal: "stars",
        t: { vi: "Đây là Đức Vua, quân quan trọng nhất. Vua đi được mọi hướng, nhưng mỗi lần chỉ một ô. Đi tới ngôi sao nào!", en: "This is the King, the most important piece. King moves in any direction, but only one square at a time. Walk to the star!" } },
      { g: ["..*.", ".#.r", "....", "K..."], goal: "stars", awake: true,
        t: { vi: "Bạn Xe tím đang canh gác. Ô có dấu đỏ là ô nguy hiểm, Vua không được bước vào. Tìm đường an toàn tới ngôi sao nhé!", en: "The purple Rook is on guard. Squares with a red mark are dangerous, and King may not step there. Find a safe path to the star!" } },
      { g: ["...k", "....", "....", "R..."], goal: "check",
        t: { vi: "Khi một quân dọa bắt Vua, ta gọi là Chiếu. Hãy đưa bạn Xe tới chỗ có thể chiếu Vua tím!", en: "When a piece threatens the King, we call it Check. Move Rook to a place where it checks the purple King!" } },
      { g: ["..k..", "R....", ".....", ".....", "....R"], goal: "mate", bot: true, awake: true,
        t: { vi: "Chiếu mà Vua không còn đường chạy thì gọi là Chiếu Hết, và bạn thắng! Một bạn Xe đã chặn hàng dưới. Hãy dùng bạn Xe kia để chiếu hết!", en: "A check with no escape is called Checkmate, and you win! One Rook already blocks the row below. Use the other Rook to checkmate!" } },
      { g: ["k...", "....", ".K..", "...Q"], goal: "mate", bot: true, awake: true,
        t: { vi: "Hoàng Hậu chiếu hết khi có Vua của mình đứng cạnh bảo vệ. Đưa Hoàng Hậu tới sát Vua tím nào!", en: "Queen gives checkmate when her own King protects her. Bring the Queen right next to the purple King!" } },
      { g: ["..k..", ".p.p.", ".....", ".PPP.", "R.KQ."], goal: "mate", bot: true, awake: true, battle: true, o: { promo: true },
        t: { vi: "Trận đấu nhỏ! Hãy chiếu hết Vua tím. Nhớ bảo vệ Vua của mình nhé.", en: "A small battle! Checkmate the purple King. Remember to keep your own King safe." } },
      { g: FULL, goal: "mate", bot: true, awake: true, battle: true, o: { double: true, promo: true, full: true },
        t: { vi: "Đây là ván cờ vua thật với đầy đủ các quân! Hãy chiếu hết Vua tím. Rồng Nhỏ luôn ở bên giúp bạn.", en: "This is a real chess game with all the pieces! Checkmate the purple King. Little Dragon is here to help you." } }
    ] }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = root.LANDS;
})(typeof window !== "undefined" ? window : globalThis);

/* Extras: race flags, naming games (English words), story demos, and the ten arena friends. */
(function (root) {
  "use strict";
  var L = root.LANDS;
  L[0].levels[8].race = true; L[4].levels[3].race = true; L[4].levels[4].race = true;
  var findT = { vi: "Trò chơi gọi tên! Nghe Rồng Nhỏ gọi, rồi chạm cho đúng nhé.", en: "The naming game! Listen to Little Dragon, then tap the right one." };
  var finds = [["P.*.#"], ["R.P.*"], ["B.R.P"], ["N.B.R.P"], ["Q.N.B.R"], ["K.Q.N", ".....", "B.R.P"]];
  finds.forEach(function (g, i) {
    var lv = { g: g, goal: "find", rounds: i < 2 ? 3 : 4, t: findT };
    if (i === 5) L[5].levels.splice(5, 0, lv); else L[i].levels.push(lv);
  });
  L[0].demo = { g: ["...", "...", "...", ".P."], path: [[2, 1], [1, 1], [0, 1]],
    t: { vi: "Bạn Tốt nhỏ bé nhưng rất dũng cảm. Bạn ấy chỉ biết tiến lên phía trước, không bao giờ lùi bước!", en: "Pawn is small but very brave. Pawn only walks forward and never steps back!" } };
  L[1].demo = { g: ["....", "....", "....", "R..."], path: [[3, 3], [0, 3], [0, 0], [3, 0]],
    t: { vi: "Bạn Xe khỏe như một tòa tháp, chỉ chạy thẳng theo hàng ngang hoặc hàng dọc, không bao giờ đi chéo. Vèo một cái là tới nơi!", en: "Rook is strong like a tower. It runs straight, across or up and down, never diagonally. Whoosh, and it is there!" } };
  L[2].demo = { g: ["....", "....", "....", "B..."], path: [[0, 3], [2, 1], [3, 2]],
    t: { vi: "Bạn Tượng thích trượt chéo như chơi cầu trượt, và không bao giờ đổi màu ô của mình.", en: "Bishop loves sliding diagonally like on a slide, and never changes the color of its squares." } };
  L[3].demo = { g: ["....", "....", "PP..", "N..."], path: [[1, 1], [3, 2], [1, 3]],
    t: { vi: "Bạn Mã nghịch ngợm thích nhảy lóc cóc theo hình chữ L, nhảy qua đầu cả các bạn khác!", en: "Playful Knight loves hopping in an L shape, right over the heads of the others!" } };
  L[4].demo = { g: ["....", "....", "....", "Q..."], path: [[0, 0], [3, 3], [3, 1]],
    t: { vi: "Hoàng Hậu là người mạnh nhất vương quốc. Đi thẳng hay đi chéo, Hoàng Hậu đều đi được!", en: "The Queen is the strongest in the kingdom. Straight or diagonal, the Queen can do both!" } };
  L[5].demo = { g: ["...", "...", "K.."], path: [[1, 1], [0, 1], [0, 2]],
    t: { vi: "Đức Vua đi chậm rãi từng bước một. Cả đội phải bảo vệ Vua, vì mất Vua là thua!", en: "The King walks slowly, one step at a time. The whole team must protect the King, because losing the King means losing the game!" } };

  var PAWNS = ["pppp", "....", "....", "....", "PPPP"], MINI = ["..k.r", ".ppp.", ".....", ".PPP.", "R.KQ."];
  var FULL = L[5].levels[L[5].levels.length - 1].g;
  function bot(av, vi, en, kind, blunder, depth) { return { av: av, name: { vi: vi, en: en }, kind: kind, blunder: blunder, depth: depth }; }
  root.BOTS = [
    bot("🐣", "Gà Con Tập Sự", "Rookie Chick", "pawns", 1, 1), bot("🐢", "Rùa Chậm Rãi", "Slow Turtle", "pawns", .7, 1),
    bot("🐰", "Thỏ Nhanh Nhảu", "Bouncy Bunny", "mini", .8, 1), bot("🐱", "Mèo Mơ Màng", "Dreamy Cat", "mini", .55, 1),
    bot("🐶", "Cún Vui Vẻ", "Happy Puppy", "full", .7, 1), bot("🦊", "Cáo Tinh Ranh", "Clever Fox", "full", .5, 1),
    bot("🐼", "Gấu Trúc Điềm Tĩnh", "Calm Panda", "full", .32, 1), bot("🐯", "Hổ Dũng Cảm", "Brave Tiger", "full", .2, 2),
    bot("🦉", "Cú Thông Thái", "Wise Owl", "full", .1, 2), bot("🦄", "Kỵ Sĩ Nhí", "Little Knight", "full", .03, 2)
  ];
  root.BOTS.forEach(function (b) {
    b.lv = b.kind === "pawns" ? { g: PAWNS, goal: "promote", bot: true, awake: true, race: true, arena: true, o: { promo: true } }
      : b.kind === "mini" ? { g: MINI, goal: "mate", bot: true, awake: true, battle: true, arena: true, o: { promo: true } }
      : { g: FULL, goal: "mate", bot: true, awake: true, battle: true, arena: true, o: { double: true, promo: true, full: true } };
  });
})(typeof window !== "undefined" ? window : globalThis);

