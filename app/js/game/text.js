"use strict";
/* ================= text ================= */
const PN = { P: { vi: "Tốt", en: "Pawn" }, R: { vi: "Xe", en: "Rook" }, B: { vi: "Tượng", en: "Bishop" }, N: { vi: "Mã", en: "Knight" }, Q: { vi: "Hoàng Hậu", en: "Queen" }, K: { vi: "Vua", en: "King" },
  "*": { vi: "ngôi sao", en: "star" }, "#": { vi: "tảng đá", en: "rock" } };
const T = {
  title: { vi: "Vương Quốc Cờ Nhí", en: "Tiny Chess Kingdom" },
  who: { vi: "Hôm nay ai chơi nào?", en: "Who is playing today?" },
  hello: n => ({ vi: "Chào " + n + "! Mình là Rồng Nhỏ. Hôm nay mình tới vùng đất nào đây?", en: "Hello " + n + "! I am Little Dragon. Which land shall we visit today?" }),
  pick: { vi: "Chọn một ngôi nhà để chơi nhé!", en: "Pick a house to play!" },
  arena: { vi: "Đấu Trường Bạn Bè", en: "Friends Arena" },
  arenaPick: { vi: "Bạn muốn đấu với bạn nào?", en: "Which friend do you want to play?" },
  praise: [{ vi: "Giỏi quá!", en: "Great job!" }, { vi: "Hay lắm!", en: "Well done!" }, { vi: "Một ngôi sao rồi!", en: "You got a star!" }],
  captured: [{ vi: "Bắt được rồi!", en: "Got it!" }, { vi: "Nước đi hay quá!", en: "What a move!" }],
  promo: { vi: "Bạn Tốt đã về đích và biến thành Hoàng Hậu!", en: "Pawn reached the end and became a Queen!" },
  win: [{ vi: "Bạn làm được rồi! Tuyệt vời!", en: "You did it! Wonderful!" }, { vi: "Xuất sắc! Bạn giỏi quá!", en: "Excellent! You are so good!" }],
  mateWin: { vi: "Chiếu hết! Bạn thắng rồi!", en: "Checkmate! You win!" },
  landDone: { vi: "Bạn đã đi hết vùng đất này rồi! Rồng Nhỏ rất tự hào về bạn!", en: "You finished this land! Little Dragon is so proud of you!" },
  blocked: { vi: "Bạn này chưa đi được. Thử bạn khác nhé!", en: "This one cannot move now. Try another one!" },
  cantGo: { vi: "Không đi tới đó được. Chạm vào ô sáng nhé!", en: "It can't go there. Tap a glowing square!" },
  tapPiece: { vi: "Chạm vào một quân trắng của mình trước nhé!", en: "Tap one of your white pieces first!" },
  hint1: { vi: "Các bạn đang sáng lên đều đi được. Chọn một bạn nhé!", en: "The glowing friends can all move. Pick one!" },
  hint2: n => ({ vi: "Thử chạm vào bạn " + n.vi + " đang nhảy xem!", en: "Try tapping the " + n.en + " that is hopping!" }),
  stuck: { vi: "Ôi, hết đường đi rồi. Mình thử lại nhé!", en: "Oh, no more moves. Let's try again!" },
  raceLost: { vi: "Đội tím thắng lần này. Không sao, mình chơi lại nhé!", en: "The purple team won this time. That's okay, let's play again!" },
  mated: { vi: "Vua của mình bị chiếu hết rồi. Không sao, mình chơi lại nhé!", en: "Our King was checkmated. That's okay, let's play again!" },
  draw: { vi: "Ván này hòa, không ai thắng cả. Mình thử lại nhé!", en: "This game is a draw, nobody wins. Let's try again!" },
  check: { vi: "Vua của mình đang bị chiếu! Hãy cứu Vua nào.", en: "Our King is in check! Save the King." },
  gaveCheck: { vi: "Chiếu!", en: "Check!" },
  right: [{ vi: "Đúng rồi!", en: "That's right!" }, { vi: "Chính xác!", en: "Correct!" }],
  night: { vi: "Trời tối rồi, các bạn quân cờ đi ngủ đây. Chúc bạn ngủ ngon, mai mình chơi tiếp nhé!", en: "It is night time, and the chess friends are going to sleep. Good night, let's play again tomorrow!" },
  enough: { vi: "Hôm nay mình chơi đủ rồi. Cho mắt nghỉ ngơi nhé, hẹn gặp lại bạn ngày mai!", en: "We have played enough for today. Let's rest our eyes, see you tomorrow!" },
  botHi: n => ({ vi: "Mình là " + n.vi + ". Mình chơi cùng nhau nhé!", en: "I am " + n.en + ". Let's play together!" }),
  botWow: [{ vi: "Ôi, nước đi của bạn hay quá!", en: "Wow, what a great move!" }, { vi: "Bạn bắt được mình rồi, giỏi thật!", en: "You caught me, well played!" }],
  botLost: { vi: "Bạn giỏi quá, mình thua rồi! Chúc mừng bạn!", en: "You are so good, I lost! Congratulations!" },
  botWon: { vi: "Ván này mình may mắn thôi. Ván sau bạn sẽ thắng mình!", en: "I was just lucky this time. You will beat me next game!" }
};
const TD = {
  title: { vi: "Hai Bạn Cùng Chơi", en: "Two Players" },
  pick: { vi: "Hai bạn cùng chơi nhé! Nhờ ba mẹ chọn bàn cờ giúp nào.", en: "Let's play together! Ask a parent to choose the board." },
  start: { vi: "Hai bạn cùng chơi! Bạn quân trắng đi trước, rồi tới bạn quân tím.", en: "Two players! White goes first, then purple." },
  wait: { vi: "Chờ bạn kia đi đã nhé!", en: "Wait for your friend to move!" },
  arrow: { vi: "Thử đi theo mũi tên hồng nhé!", en: "Try following the pink arrow!" },
  wWin: { vi: "Đội trắng thắng rồi! Cả hai bạn đều chơi rất hay, bắt tay nhau nào!", en: "White wins! You both played so well, shake hands!" },
  bWin: { vi: "Đội tím thắng rồi! Cả hai bạn đều chơi rất hay, bắt tay nhau nào!", en: "Purple wins! You both played so well, shake hands!" },
  left: { vi: "Bạn kia đã rời phòng rồi.", en: "Your friend has left the room." },
  coachNext: n => ({ vi: "Hôm nay mình học tiếp ở " + n.vi + " nhé! Chạm vào nút vàng nào.", en: "Today let's keep learning in " + n.en + "! Tap the yellow button." }),
  coachBack: { vi: "Màn vừa rồi hơi khó. Mình ôn lại một màn dễ hơn rồi quay lại nhé! Chạm vào nút vàng nào.", en: "That level was a bit hard. Let's practice an easier one first! Tap the yellow button." },
  coachBot: n => ({ vi: "Bạn " + n.vi + " đang chờ bạn ở đấu trường đấy! Chạm vào nút vàng nào.", en: n.en + " is waiting for you in the arena! Tap the yellow button." }),
  goalDone: { vi: "Bạn đã xong bài hôm nay rồi, giỏi quá! Bạn có thể chơi thêm hoặc nghỉ ngơi nhé.", en: "You finished today's goal, great job! You can play more or take a rest." }
};
const AVATARS = ["🦊", "🐼", "🐯", "🐰", "🐸", "🦁", "🐵", "🐨", "🐶", "🐱", "🦄", "🐧"];
const TOTAL = LANDS.reduce((n, l) => n + l.levels.length, 0) + BOTS.length + TACTICS.reduce((n, t) => n + t.p.length, 0);
const ARENA = { css: "#ff7a45", tile: 0xffb38a };

