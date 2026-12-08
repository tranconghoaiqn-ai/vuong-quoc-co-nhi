/* Trường Chiến Thuật: tactic puzzles by theme, in the order the Steps Method teaches them.
   Each puzzle: [board (FEN rows, uppercase = the child, always to move), line (child, purple, child...), other accepted last moves].
   Every position was made and checked with Stockfish 16: the first move is the only one that wins (tools/tactics/). */
(function (root) {
  "use strict";
  var WRONG = { vi: "Chưa phải nước này. Mình đi lại nhé, nghĩ thêm chút nữa!", en: "Not this move. Let's take it back and think a little more!" };
  var WRONG2 = { vi: "Vẫn chưa đúng. Rồng Nhỏ chỉ cho bạn nhé!", en: "Still not it. Little Dragon will show you!" };
  var DONE = { vi: "Đúng rồi! Bạn đã học được một chiêu hay!", en: "That's it! You learned a clever trick!" };
  root.TACTICS = [
    { id: "free", icon: "🍎", css: "#58c06a", mate: false,
      name: { vi: "Quân Bị Bỏ Quên", en: "Free Pieces" },
      intro: { vi: "Lớp đầu tiên: tìm quân tím không có ai bảo vệ, rồi bắt nó! Trước mỗi nước, hãy hỏi: quân nào của bạn tím đang đứng một mình?", en: "First class: find a purple piece that nobody protects, and capture it! Before every move, ask: which purple piece is standing all alone?" },
      ask: { vi: "Có một quân tím không ai bảo vệ. Tìm và bắt nó nào!", en: "One purple piece has nobody protecting it. Find it and capture it!" },
      tip: { vi: "Nhìn xem quân tím nào không có bạn nào đứng canh. Bắt nó là được thưởng mà không mất gì!", en: "Look for the purple piece that nobody guards. Capturing it wins it for free!" },
      then: null,
      p: [
      ["8/1n6/8/1k4K1/8/5Q2/8/8", "f3b7", ""],
      ["8/2n5/k7/8/7K/6Q1/8/8", "g3c7", ""],
      ["8/8/K7/8/3Q4/8/8/4k1r1", "d4g1", ""],
      ["2R5/8/1K6/r7/8/8/k7/8", "b6a5", ""],
      ["8/1R6/3K4/2r5/8/8/2k5/8", "d6c5", ""],
      ["8/8/8/8/1R6/8/2k1n3/4K3", "e1e2", ""],
      ["4k3/2r5/4N3/7R/8/8/8/4K3", "e6c7", ""],
      ["8/k7/8/8/1K1b2R1/8/7B/8", "g4d4", ""]
    ] },
    { id: "mate1", icon: "👑", css: "#e0a100", mate: true,
      name: { vi: "Chiếu Hết Một Nước", en: "Mate in One" },
      intro: { vi: "Chiếu hết là khi Vua tím bị dọa bắt mà không chạy, không chặn, không bắt lại được. Mỗi bài chỉ cần một nước thôi!", en: "Checkmate is when the purple King is attacked and cannot run, block or capture. Each puzzle needs just one move!" },
      ask: { vi: "Tìm nước chiếu hết Vua tím chỉ bằng một nước!", en: "Find the move that checkmates the purple King in one!" },
      tip: { vi: "Hãy đếm các ô Vua tím có thể chạy tới. Nước đúng sẽ chiếu Vua và chặn hết các ô đó!", en: "Count the squares the purple King can run to. The right move checks the King and covers all of them!" },
      then: null,
      p: [
      ["8/1Q6/8/8/k1K5/8/8/8", "b7a8", ""],
      ["8/8/7K/8/7k/7N/7Q/8", "h3f2", ""],
      ["4k3/2Q5/3K4/8/8/2n5/8/8", "c7e7", ""],
      ["7k/7p/7Q/8/8/8/8/4K3", "h6f8", ""],
      ["k7/8/1K6/8/4R3/5B2/8/8", "e4e8", ""],
      ["3k4/1Q6/8/8/7K/8/2R5/8", "c2c8", ""],
      ["k7/3R4/4R3/8/8/5K2/8/8", "e6e8", ""],
      ["8/8/8/8/8/K7/8/k3B2R", "e1d2", ""],
      ["2k1B2R/8/1K6/8/8/8/8/8", "e8a4", ""],
      ["8/8/3b3K/8/8/1Q6/8/k3B3", "e1c3", ""]
    ] },
    { id: "forkN", icon: "🐴", css: "#e85a8a", mate: false,
      name: { vi: "Mã Chĩa Đôi", en: "Knight Forks" },
      intro: { vi: "Bạn Mã có một chiêu rất lợi hại: nhảy tới một ô rồi dọa hai quân cùng một lúc. Bạn tím chỉ cứu được một quân thôi!", en: "Knight has a great trick: jump to one square and attack two pieces at once. Purple can only save one!" },
      ask: { vi: "Tìm ô để bạn Mã dọa hai quân tím cùng lúc!", en: "Find the square where Knight attacks two purple pieces at once!" },
      tip: { vi: "Nhìn hình chữ L từ ô mới của bạn Mã: nó chạm được Vua và một quân to cùng lúc đấy!", en: "Look at the L shapes from the Knight's new square: it reaches the King and a big piece at the same time!" },
      then: { vi: "Bạn tím chỉ cứu được một quân. Giờ bắt quân còn lại nào!", en: "Purple could only save one. Now capture the other one!" },
      p: [
      ["6N1/3k3q/8/8/6R1/8/K7/8", "g8f6 d7e6 f6h7", "f6h7"],
      ["3R4/5N2/3K4/8/4k3/7r/8/8", "f7g5 e4f5 g5h3", "g5h3"],
      ["5k2/2R5/8/6q1/3N4/8/1K6/8", "d4e6 f8e8 e6g5", "e6g5 e6g7"],
      ["8/P7/8/5r1k/8/8/2K5/7N", "h1g3 h5g6 g3f5", "g3f5"],
      ["1R1N4/8/8/2k5/5r2/8/8/1K6", "d8e6 c5d6 e6f4", "e6f4"],
      ["K7/8/2N5/3r1k2/8/8/4R3/8", "c6e7 f5g4 e7d5", "e7d5"],
      ["8/8/8/4NK2/8/4r3/7k/5R2", "e5g4 h2h3 g4e3", "g4e3"],
      ["6K1/5N2/2P5/5r2/6k1/8/8/8", "f7h6 g4f4 h6f5", "h6f5"]
    ] },
    { id: "fork", icon: "🍴", css: "#ff7a45", mate: false,
      name: { vi: "Đòn Chĩa Đôi", en: "Forks" },
      intro: { vi: "Không chỉ bạn Mã đâu! Hoàng Hậu, Xe, Tượng và cả bạn Tốt cũng có thể dọa hai quân một lúc.", en: "Not only Knight! Queen, Rook, Bishop and even Pawn can attack two pieces at once." },
      ask: { vi: "Tìm nước đi dọa hai quân tím cùng một lúc!", en: "Find the move that attacks two purple pieces at once!" },
      tip: { vi: "Tìm một ô mà từ đó quân của bạn nhìn thấy cả hai quân tím, nhất là Vua tím!", en: "Find a square where your piece sees two purple pieces, especially the purple King!" },
      then: { vi: "Đòn chĩa đôi thành công! Giờ bắt quân bị bỏ lại nào!", en: "The fork worked! Now capture the piece left behind!" },
      p: [
      ["4QK2/8/8/8/8/5k2/r7/8", "e8f7 f3e2 f7a2", "f7a2 f7e6 f7c4 f7h5"],
      ["8/7K/6Q1/3r4/8/8/8/2k5", "g6c6 c1d2 c6d5", "c6d5"],
      ["8/1k2r3/8/Q7/K7/8/8/8", "a5b4 b7c6 b4e7", "b4e7"],
      ["3r4/8/8/1K5Q/8/8/8/4k3", "h5h4 e1d2 h4d8", "h4d8 h4g5"],
      ["8/8/1k6/8/2R5/1n3K2/8/5R2", "c4b4 b6c5 b4b3", "b4b3"],
      ["4R3/6K1/n2k4/8/8/8/1R6/8", "b2b6 d6c5 b6a6", "b6a6"],
      ["1K1n3k/8/8/4R3/4N3/6P1/8/8", "e5e8 h8h7 e8d8", "e8d8"],
      ["8/8/2R2R2/8/1K6/8/1k5b/2n5", "f6f2 b2b1 f2h2", "f2h2"]
    ] },
    { id: "pin", icon: "📌", css: "#8a5cd6", mate: false,
      name: { vi: "Đòn Ghim", en: "Pins" },
      intro: { vi: "Đòn ghim là khi một quân tím đứng chắn trước Vua hoặc Hoàng Hậu của nó. Quân ấy bị ghim chặt, không dám chạy!", en: "A pin is when a purple piece stands in front of its King or Queen. That piece is pinned and cannot run away!" },
      ask: { vi: "Hãy ghim một quân tím vào Vua hoặc Hoàng Hậu của nó!", en: "Pin a purple piece to its King or Queen!" },
      tip: { vi: "Xếp quân của bạn, quân tím nhỏ và quân tím to trên cùng một đường thẳng nhé!", en: "Line up your piece, the small purple piece and the big purple piece on one straight line!" },
      then: { vi: "Quân tím bị ghim không chạy được. Bắt nó nào!", en: "The pinned purple piece cannot escape. Capture it!" },
      p: [
      ["1k2n3/8/8/8/8/8/8/K4R2", "f1f8 b8c7 f8e8", "f8e8"],
      ["1k2b3/8/8/8/8/2K4R/8/8", "h3h8 b8c7 h8e8", "h8e8"],
      ["8/k7/8/8/b7/6K1/8/4R3", "e1a1 a7b6 a1a4", "a1a4"],
      ["8/8/1k2b3/8/8/8/3K4/Q7", "a1f6 b6a7 f6e6", "f6e7 f6e6 f6d4"],
      ["8/8/Q7/5n2/8/8/5k1K/8", "a6f6 f2e3 f6f5", "f6f5 f6e5"],
      ["8/8/8/4n2k/K7/8/8/2Q5", "c1c5 h5g5 c5e5", "c5e5"],
      ["5k2/4n3/5P2/8/8/8/7K/4B3", "e1b4 f8f7 b4e7", "b4e7 f6e7"],
      ["8/8/6k1/R4r2/K7/8/4B3/8", "e2d3 g6g5 a5f5", "d3f5 a5f5"]
    ] },
    { id: "skewer", icon: "🍢", css: "#2f9fc4", mate: false,
      name: { vi: "Đòn Xiên", en: "Skewers" },
      intro: { vi: "Đòn xiên giống như xiên que: dọa quân to ở phía trước, nó phải tránh đi, rồi bạn bắt quân đứng phía sau!", en: "A skewer is like a kebab stick: attack the big piece in front, it must move away, then you capture the piece behind!" },
      ask: { vi: "Chiếu Vua tím sao cho có một quân tím đứng ngay phía sau nhé!", en: "Check the purple King so that a purple piece is standing right behind it!" },
      tip: { vi: "Tìm đường thẳng có Vua tím và một quân tím khác. Đặt quân của bạn ở đầu đường ấy!", en: "Find a straight line with the purple King and another purple piece. Put your piece at the end of that line!" },
      then: { vi: "Vua tím phải tránh đi rồi. Giờ bắt quân ở phía sau nào!", en: "The purple King had to move. Now capture the piece behind!" },
      p: [
      ["4Q3/8/8/8/8/3k2K1/8/1r6", "e8g6 d3d4 g6b1", "g6b1"],
      ["8/4K3/8/8/r2k4/8/8/6R1", "g1g4 d4e3 g4a4", "g4a4"],
      ["1R6/8/3k4/8/8/3r4/8/5K2", "b8d8 d6e5 d8d3", "d8d3"],
      ["6r1/K7/8/6k1/8/8/1R6/8", "b2g2 g5f4 g2g8", "g2g8"],
      ["8/8/5n2/8/3k4/1K6/6Q1/8", "g2b2 d4e3 b2f6", "b2f6 b2c3"],
      ["1b2k3/8/5Q2/8/8/8/8/K7", "f6h8 e8e7 h8b8", "h8b8"],
      ["7r/6k1/1BR5/8/8/8/2K5/8", "b6d4 g7f7 d4h8", "d4h8 c6c7"],
      ["1B6/8/6PK/2k5/8/8/5q2/8", "b8a7 c5d6 a7f2", "a7f2"]
    ] },
    { id: "disc", icon: "🎭", css: "#19a999", mate: false,
      name: { vi: "Tấn Công Mở", en: "Discovered Attacks" },
      intro: { vi: "Tấn công mở là chiêu ảo thuật: một quân của bạn bước sang bên, để lộ ra quân đứng phía sau đang dọa bắt quân tím!", en: "A discovered attack is a magic trick: one of your pieces steps aside and reveals the piece behind it attacking a purple piece!" },
      ask: { vi: "Hãy cho một quân bước sang bên để mở đường cho quân phía sau!", en: "Move one piece aside to open the line for the piece behind it!" },
      tip: { vi: "Quân đứng trước nên đi tới chỗ chiếu Vua tím. Khi đó quân phía sau sẽ dọa quân tím to!", en: "The front piece should move to give check. Then the piece behind attacks a big purple piece!" },
      then: { vi: "Ảo thuật thành công! Giờ bắt quân tím nào!", en: "The magic trick worked! Now capture the purple piece!" },
      p: [
      ["8/8/4q3/7k/4B3/8/1K6/4R3", "e4f3 h5g6 e1e6", "e1e6"],
      ["1R6/8/1B6/8/1q3k2/8/8/3K4", "b6c7 f4e3 b8b4", "b8b4"],
      ["7b/8/8/8/7K/8/3k1B1R/8", "f2d4 d2d3 d4h8", "d4h8"],
      ["3B4/4R3/8/4K3/7q/8/1k6/8", "e7b7 b2c3 d8h4", "d8h4 b7c7"],
      ["1k6/8/8/2q1NR2/7K/8/8/8", "e5d7 b8a7 d7c5", "d7c5 f5c5"],
      ["8/8/K7/8/8/4b3/1Q1N1k2/8", "d2c4 f2f3 c4e3", "b2b3 b2a3"],
      ["2R5/8/2N5/1k5K/8/8/2q5/8", "c6d4 b5b6 c8c2", "c8c2 d4c2"],
      ["8/8/1RP3k1/8/8/1p3K2/8/8", "c6c7 g6g7 b6b3", ""]
    ] },
    { id: "mate2", icon: "🏆", css: "#d9497a", mate: true,
      name: { vi: "Chiếu Hết Hai Nước", en: "Mate in Two" },
      intro: { vi: "Lớp khó nhất: cần hai nước để chiếu hết. Nước đầu dồn Vua tím vào góc, nước sau chiếu hết!", en: "The hardest class: it takes two moves to checkmate. The first move traps the purple King, the second one is checkmate!" },
      ask: { vi: "Chiếu hết Vua tím trong hai nước nhé!", en: "Checkmate the purple King in two moves!" },
      tip: { vi: "Nước đầu tiên thường là một nước chiếu, hoặc nước lấy hết đường chạy của Vua tím.", en: "The first move is often a check, or a move that takes away the purple King's escape squares." },
      then: { vi: "Hay lắm! Giờ chiếu hết Vua tím nào!", en: "Great! Now checkmate the purple King!" },
      p: [
      ["1n6/8/8/5Q2/8/3K4/8/4k3", "f5f3 b8c6 f3e2", "f3e2"],
      ["6r1/8/1K4k1/8/8/2R5/8/5R2", "c3g3 g6h5 f1h1", "f1h1"],
      ["1R6/8/1K6/2R5/k7/8/8/r7", "b6a6 a1e1 c5a5", "c5a5"],
      ["8/8/1p6/8/8/3QN2k/8/7K", "d3g6 h3h4 g6g4", "g6g4"],
      ["8/7p/8/8/5N1K/8/4R3/7k", "h4g3 h1g1 e2e1", "e2e1"],
      ["3QN2k/6b1/8/8/8/8/8/5K2", "e8f6 g7f8 d8f8", "d8f8"],
      ["8/8/K7/3B4/8/5Q2/5r1k/8", "f3f2 h2h3 d5e6", "d5e6"],
      ["8/8/8/8/8/k6K/B7/R6R", "h1b1 a3a4 a2d5", "a2g8 a2f7 a2e6 a2d5 a2c4"]
    ] }
  ];
  root.TACTICS.forEach(function (t) { t.tile = 0xf7c9d8; t.wrong = WRONG; t.wrong2 = WRONG2; t.done = DONE; if (!t.then) t.then = t.ask; });
  if (typeof module !== "undefined" && module.exports) module.exports = root.TACTICS;
})(typeof window !== "undefined" ? window : globalThis);
