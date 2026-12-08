import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
d = json.load(open(os.path.join(HERE, "picked.json")))
TH = [
 ("free", "🍎", "#58c06a", ("Quân Bị Bỏ Quên", "Free Pieces"),
  ("Lớp đầu tiên: tìm quân tím không có ai bảo vệ, rồi bắt nó! Trước mỗi nước, hãy hỏi: quân nào của bạn tím đang đứng một mình?", "First class: find a purple piece that nobody protects, and capture it! Before every move, ask: which purple piece is standing all alone?"),
  ("Có một quân tím không ai bảo vệ. Tìm và bắt nó nào!", "One purple piece has nobody protecting it. Find it and capture it!"),
  ("Nhìn xem quân tím nào không có bạn nào đứng canh. Bắt nó là được thưởng mà không mất gì!", "Look for the purple piece that nobody guards. Capturing it wins it for free!"),
  None, False),
 ("mate1", "👑", "#e0a100", ("Chiếu Hết Một Nước", "Mate in One"),
  ("Chiếu hết là khi Vua tím bị dọa bắt mà không chạy, không chặn, không bắt lại được. Mỗi bài chỉ cần một nước thôi!", "Checkmate is when the purple King is attacked and cannot run, block or capture. Each puzzle needs just one move!"),
  ("Tìm nước chiếu hết Vua tím chỉ bằng một nước!", "Find the move that checkmates the purple King in one!"),
  ("Hãy đếm các ô Vua tím có thể chạy tới. Nước đúng sẽ chiếu Vua và chặn hết các ô đó!", "Count the squares the purple King can run to. The right move checks the King and covers all of them!"),
  None, True),
 ("forkN", "🐴", "#e85a8a", ("Mã Chĩa Đôi", "Knight Forks"),
  ("Bạn Mã có một chiêu rất lợi hại: nhảy tới một ô rồi dọa hai quân cùng một lúc. Bạn tím chỉ cứu được một quân thôi!", "Knight has a great trick: jump to one square and attack two pieces at once. Purple can only save one!"),
  ("Tìm ô để bạn Mã dọa hai quân tím cùng lúc!", "Find the square where Knight attacks two purple pieces at once!"),
  ("Nhìn hình chữ L từ ô mới của bạn Mã: nó chạm được Vua và một quân to cùng lúc đấy!", "Look at the L shapes from the Knight's new square: it reaches the King and a big piece at the same time!"),
  ("Bạn tím chỉ cứu được một quân. Giờ bắt quân còn lại nào!", "Purple could only save one. Now capture the other one!"), False),
 ("fork", "🍴", "#ff7a45", ("Đòn Chĩa Đôi", "Forks"),
  ("Không chỉ bạn Mã đâu! Hoàng Hậu, Xe, Tượng và cả bạn Tốt cũng có thể dọa hai quân một lúc.", "Not only Knight! Queen, Rook, Bishop and even Pawn can attack two pieces at once."),
  ("Tìm nước đi dọa hai quân tím cùng một lúc!", "Find the move that attacks two purple pieces at once!"),
  ("Tìm một ô mà từ đó quân của bạn nhìn thấy cả hai quân tím, nhất là Vua tím!", "Find a square where your piece sees two purple pieces, especially the purple King!"),
  ("Đòn chĩa đôi thành công! Giờ bắt quân bị bỏ lại nào!", "The fork worked! Now capture the piece left behind!"), False),
 ("pin", "📌", "#8a5cd6", ("Đòn Ghim", "Pins"),
  ("Đòn ghim là khi một quân tím đứng chắn trước Vua hoặc Hoàng Hậu của nó. Quân ấy bị ghim chặt, không dám chạy!", "A pin is when a purple piece stands in front of its King or Queen. That piece is pinned and cannot run away!"),
  ("Hãy ghim một quân tím vào Vua hoặc Hoàng Hậu của nó!", "Pin a purple piece to its King or Queen!"),
  ("Xếp quân của bạn, quân tím nhỏ và quân tím to trên cùng một đường thẳng nhé!", "Line up your piece, the small purple piece and the big purple piece on one straight line!"),
  ("Quân tím bị ghim không chạy được. Bắt nó nào!", "The pinned purple piece cannot escape. Capture it!"), False),
 ("skewer", "🍢", "#2f9fc4", ("Đòn Xiên", "Skewers"),
  ("Đòn xiên giống như xiên que: dọa quân to ở phía trước, nó phải tránh đi, rồi bạn bắt quân đứng phía sau!", "A skewer is like a kebab stick: attack the big piece in front, it must move away, then you capture the piece behind!"),
  ("Chiếu Vua tím sao cho có một quân tím đứng ngay phía sau nhé!", "Check the purple King so that a purple piece is standing right behind it!"),
  ("Tìm đường thẳng có Vua tím và một quân tím khác. Đặt quân của bạn ở đầu đường ấy!", "Find a straight line with the purple King and another purple piece. Put your piece at the end of that line!"),
  ("Vua tím phải tránh đi rồi. Giờ bắt quân ở phía sau nào!", "The purple King had to move. Now capture the piece behind!"), False),
 ("disc", "🎭", "#19a999", ("Tấn Công Mở", "Discovered Attacks"),
  ("Tấn công mở là chiêu ảo thuật: một quân của bạn bước sang bên, để lộ ra quân đứng phía sau đang dọa bắt quân tím!", "A discovered attack is a magic trick: one of your pieces steps aside and reveals the piece behind it attacking a purple piece!"),
  ("Hãy cho một quân bước sang bên để mở đường cho quân phía sau!", "Move one piece aside to open the line for the piece behind it!"),
  ("Quân đứng trước nên đi tới chỗ chiếu Vua tím. Khi đó quân phía sau sẽ dọa quân tím to!", "The front piece should move to give check. Then the piece behind attacks a big purple piece!"),
  ("Ảo thuật thành công! Giờ bắt quân tím nào!", "The magic trick worked! Now capture the purple piece!"), False),
 ("mate2", "🏆", "#d9497a", ("Chiếu Hết Hai Nước", "Mate in Two"),
  ("Lớp khó nhất: cần hai nước để chiếu hết. Nước đầu dồn Vua tím vào góc, nước sau chiếu hết!", "The hardest class: it takes two moves to checkmate. The first move traps the purple King, the second one is checkmate!"),
  ("Chiếu hết Vua tím trong hai nước nhé!", "Checkmate the purple King in two moves!"),
  ("Nước đầu tiên thường là một nước chiếu, hoặc nước lấy hết đường chạy của Vua tím.", "The first move is often a check, or a move that takes away the purple King's escape squares."),
  ("Hay lắm! Giờ chiếu hết Vua tím nào!", "Great! Now checkmate the purple King!"), True),
]
SRC = {"free": "free", "mate1": "mate1", "forkN": "fork_knight", "fork": "fork", "pin": "pin", "skewer": "skewer", "disc": "discovered", "mate2": "mate2"}
def js(o): return json.dumps(o, ensure_ascii=False)
def t(p): return '{ vi: %s, en: %s }' % (js(p[0]), js(p[1]))
lines = []
fix = {}
for (id_, icon, css, name, intro, ask, tip, then, mate) in TH:
    ps = d[SRC[id_]]
    fix[id_] = [z[3] for z in ps]
    body = ",\n      ".join(js([z[0], z[1], z[2]]) for z in ps)
    then_s = t(then) if then else "null"
    lines.append(f'''    {{ id: {js(id_)}, icon: {js(icon)}, css: {js(css)}, mate: {str(mate).lower()},
      name: {t(name)},
      intro: {t(intro)},
      ask: {t(ask)},
      tip: {t(tip)},
      then: {then_s},
      p: [
      {body}
    ] }}''')
src = '''/* Trường Chiến Thuật: tactic puzzles by theme, in the order the Steps Method teaches them.
   Each puzzle: [board (FEN rows, uppercase = the child, always to move), line (child, purple, child...), other accepted last moves].
   Every position was made and checked with Stockfish 16: the first move is the only one that wins (tools/tactics/). */
(function (root) {
  "use strict";
  var WRONG = { vi: "Chưa phải nước này. Mình đi lại nhé, nghĩ thêm chút nữa!", en: "Not this move. Let's take it back and think a little more!" };
  var WRONG2 = { vi: "Vẫn chưa đúng. Rồng Nhỏ chỉ cho bạn nhé!", en: "Still not it. Little Dragon will show you!" };
  var DONE = { vi: "Đúng rồi! Bạn đã học được một chiêu hay!", en: "That's it! You learned a clever trick!" };
  root.TACTICS = [
''' + ",\n".join(lines) + '''
  ];
  root.TACTICS.forEach(function (t) { t.tile = 0xf7c9d8; t.wrong = WRONG; t.wrong2 = WRONG2; t.done = DONE; if (!t.then) t.then = t.ask; });
  if (typeof module !== "undefined" && module.exports) module.exports = root.TACTICS;
})(typeof window !== "undefined" ? window : globalThis);
'''
open(os.path.join(ROOT, "app", "js", "core", "tactics.js"), "w", encoding="utf-8").write(src)
json.dump(fix, open(os.path.join(ROOT, "tests", "tactics-legal.json"), "w"))
print("ok")
