# Bộ đề Trường Chiến Thuật

Cần Python 3, `pip install chess`, và Stockfish (đặt biến `STOCKFISH` nếu không nằm trong PATH).

1. Sinh thế cờ theo chủ đề (mỗi lệnh chạy vài phút, nối thêm vào all.jsonl):
   `python gen.py all.jsonl 3000 1 random` · các chế độ khác: `fork_knight fork_queen fork_pawn pin skewer discovered mate`
2. Chọn bài dễ cho bé: `python select.py` → `picked.json` (đã lưu bản đang dùng)
3. Ghi ra game: `python build_tactics.py` → `app/js/core/tactics.js` và `tests/tactics-legal.json`

Mỗi bài: Stockfish (độ sâu 11, multipv 3) xác nhận nước đầu là nước thắng duy nhất (hơn nước thứ hai ít nhất 3 tốt, hoặc chiếu hết),
rồi bộ phân loại kiểm tra đúng mẹo của chủ đề (chĩa đôi, ghim, xiên, tấn công mở...). `npm test` đi lại từng bài bằng luật của game.
