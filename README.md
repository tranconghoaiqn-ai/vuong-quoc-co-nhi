# Vương Quốc Cờ Nhí

Trò chơi học cờ vua song ngữ Việt - Anh cho bé, có Rồng Nhỏ hướng dẫn. Dạng web app cài được (PWA): chạy trên Galaxy Tab, máy tính Windows, chơi được khi không có mạng.

- Kế hoạch 5 giai đoạn và việc đã làm: [KE-HOACH.md](KE-HOACH.md)
- Đưa lên mạng và cài lên máy: [HUONG-DAN-GITHUB-PAGES.md](HUONG-DAN-GITHUB-PAGES.md)

## 1.8.0

- Logo và icon mới (chú ngựa đội vương miện), Rồng Nhỏ vẽ riêng, nền đồng cỏ (app/art, css/kid-art.css: bản giống hệt trong Nhà Học Nhí, sinh bằng tools/make-art.mjs và make-icons.mjs ở đó).

## 1.7.2

- Bản đồ vương quốc, danh sách bé, các nhà, các cấp máy, chủ đề chiến thuật và sổ nhãn dán: khi nhiều ô hơn màn hình (nhất là lúc chơi trong Nhà Học Nhí), hàng trên cùng không còn bị cắt mất, cuộn lên được tới đầu.
- Chưa có lời Rồng Nhỏ thì không hiện thanh lời thoại trống dưới bản đồ.

## 1.7.0

- Giao diện giấy ấm giống Nhà Học Nhí, Kana Nhí, Sudoku Nhí: nạp `app/css/ui-kit.css` (bản sao y hệt của Nhà Học Nhí: token màu, chữ, khoảng cách, bo góc, chuyển động) trước `app.css`. Sửa token thì sửa cả ba repo.
- Nền trời xanh đổi sang nền giấy; khối bấm giữ kiểu đồ chơi ấn lún, có viền mảnh và bóng đáy theo token; nút chính màu xanh như các game khác; hộp thoại hiện ra nhẹ. Không đổi chức năng.

## 1.6.0

- **Đấu Với Máy** (thẻ 🤖 ở bản đồ, mở sẵn): 8 cấp từ Gà Con tới Rồng Lửa, chọn bàn nhỏ 5×5 hoặc bàn thật 8×8, nút ↩️ đi lại. Máy nghĩ ở luồng riêng (Web Worker) nên bàn 3D không bị đứng. Cấp 8 thắng Stockfish ở mức yếu nhất (Elo 1320) 4/4 ván.
- **Trường Chiến Thuật** (thẻ 🎯): 8 lớp theo thứ tự Steps Method: quân bị bỏ quên, chiếu hết 1 nước, Mã chĩa đôi, chĩa đôi, ghim, xiên, tấn công mở, chiếu hết 2 nước; 66 bài, mỗi bài được Stockfish xác nhận chỉ có một nước thắng (`tools/tactics/`). Đi sai thì Rồng Nhỏ cho đi lại, sai hai lần thì chỉ dần.
- Góc cha mẹ: thêm tiến độ từng lớp chiến thuật và kết quả đấu máy theo cấp.

## 1.4.2

- Chạy được bên trong Nhà Học Nhí: nhận bé từ hub (`?hub=1&child=`), gắn hồ sơ theo bé (hồ sơ cũ trùng tên được giữ cùng sao), gửi bản tóm tắt sau mỗi màn và mỗi ván, dừng ván khi hết giờ. Mở riêng thì vẫn như cũ.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm start` | Chạy thử ở http://localhost:8080 |
| `npm test` | Toàn bộ test (luật cờ, màn chơi, sao lưu, PWA, chơi thử trong Chrome/Edge) |
| `npm run test:unit` | Chỉ test không cần trình duyệt |
| `npm run stamp` | Cập nhật danh sách file offline và mã bản build trong `sw.js`. Chạy sau mỗi lần sửa |
| `npm run lines` | Xuất `app/audio/lines.csv` (câu cần thu) và cập nhật `app/audio/clips.json` (câu đã có file) |
| `npm run icons` | Vẽ lại biểu tượng (cần Python + Pillow) |

Không có thư viện npm nào cần cài. Thư mục `app/` là toàn bộ trang web, không cần build.

## Cấu trúc

```
app/
  index.html              giao diện (các màn hình, hộp thoại)
  manifest.webmanifest    thông tin để cài app
  sw.js                   service worker: lưu game để chơi offline
  css/app.css             giao diện chung
  css/table.css           chế độ hai bé ngồi đối diện, phòng thu, sao lưu
  fonts/                  phông Baloo 2 (SIL OFL)
  icons/                  biểu tượng app
  audio/                  giọng thu sẵn: vi/, en/, clips.json, lines.csv
  js/vendor/three.min.js  Three.js r128 (MIT)
  js/core/                không đụng tới giao diện, test được bằng Node
    chess.js              luật cờ mọi cỡ bàn, AI
    engine.js             máy đấu: tìm nước nhanh (alpha-beta, quiescence), 8 cấp độ
    engine-worker.js      chạy engine.js ở luồng riêng
    tactics.js            Trường Chiến Thuật: 8 chủ đề, bài đố (sinh bằng tools/tactics)
    levels.js             vùng đất, màn chơi, bạn ở Đấu Trường
    vocab.js              Vườn Từ Vựng (màu, số, hướng) và nhãn dán
    review.js             xem lại ván: lời nhận xét của Rồng Nhỏ cho từng nước
    profile-io.js         xuất, nhập, gộp tiến độ
    voice-lines.js        cắt câu và mã file giọng thu
  js/config.js            phiên bản
  js/game/                từng phần của game, nạp theo thứ tự trong index.html
    text, storage, helpers, bridge, voice, board3d, screens, play, cpu, tactics, duo, table,
    garden, stickers, replay, coach, playtime, buttons, parent, backup, studio, pwa, start
tests/                    test Node (node:test) và tests/e2e (Chrome không giao diện)
tools/                    serve, stamp, voice-lines, tactics/ (sinh bộ đề bằng Stockfish)
```

Các file trong `js/game/` là script thường (không phải module), dùng chung biến toàn cục theo thứ tự nạp; test `app-files` kiểm tra thứ tự này.

## Giọng thu sẵn

1. `npm run lines` → mở `app/audio/lines.csv` bằng Excel: mỗi dòng là một câu, cột `file` là tên file cần có.
2. Thu hoặc tạo file, lưu đúng tên vào `app/audio/vi/` hoặc `app/audio/en/` (mp3, m4a, ogg, wav hoặc webm).
3. `npm run lines` lần nữa (cập nhật `clips.json`), rồi `npm run stamp`.

Khi phát một lời thoại, game cắt thành từng câu: câu có file thì phát file, câu không có (ví dụ câu có tên bé) thì dùng giọng máy. Thứ tự ưu tiên: giọng ba mẹ tự thu trong phòng thu > file trong `audio/` > giọng Claude (khi mở trên claude.ai) > giọng của thiết bị.

## Nhúng vào AI Assistant

Mở game trong iframe với `?embed=1`. Game gửi sự kiện qua `postMessage` dạng `{ source: "conhi", type, data }`:

| type | data |
|---|---|
| `ready` | `{ version }` |
| `level-start` | `{ key, land, level }` |
| `level-win` | `{ key, moves, done, total }` |
| `sticker` | `{ id, total, of }` (bé vừa đổi sao lấy nhãn dán) |
| `review-open` | `{ key, moves }` (bé mở xem lại một ván) |
| `level-fail` | `{ key, lost }` |
| `duo-start` / `duo-end` | `{ kind, mode, table }` / `{ kind, winner, moves }` |
| `progress` | danh sách bé: tên, số màn đã qua, thắng/ván, phút chơi hôm nay và tổng |

```html
<iframe id="conhi" src="https://<tên-github>.github.io/vuong-quoc-co-nhi/?embed=1" allow="autoplay; microphone; screen-wake-lock; fullscreen; publickey-credentials-get; publickey-credentials-create" style="border:0;width:100%;height:100%"></iframe>
<script>
  const game = document.getElementById("conhi");
  addEventListener("message", e => {
    if (e.source !== game.contentWindow || !e.data || e.data.source !== "conhi") return;
    if (e.data.type === "ready") game.contentWindow.postMessage({ target: "conhi", cmd: "progress" }, "*");
    if (e.data.type === "progress") console.log("Tiến độ:", e.data.data);
    if (e.data.type === "level-win") console.log("Bé vừa qua màn", e.data.data.key);
  });
</script>
```

Khi không ở trong iframe, cùng các sự kiện đó được phát trên `window` dưới tên `conhi:<type>` (CustomEvent).

## Giấy phép bên thứ ba

- Three.js r128, MIT License, Copyright 2010-2021 Three.js Authors.
- Baloo 2, SIL Open Font License 1.1, Copyright The Baloo Project Authors.
