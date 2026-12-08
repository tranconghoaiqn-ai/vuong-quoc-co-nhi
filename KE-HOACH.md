# Kế hoạch đưa Vương Quốc Cờ Nhí thành app hoàn chỉnh

Cập nhật: 06/12/2026 · Phiên bản game: 1.0.0

## 1. Hiện trạng trước khi nâng cấp

Game gốc là **một file duy nhất** `Vuong-Quoc-Co-Nhi.html` (727 KB, vẫn giữ nguyên trong `E:\Code App\Game\`):

| Phần | Nội dung | Kích thước |
|---|---|---|
| Three.js r128 (nhúng sẵn) | Vẽ bàn cờ 3D | 603 KB |
| Bộ luật cờ | Bàn cờ mọi cỡ, đá, sao, phong cấp, bắt tốt qua đường, nhập thành, AI minimax | 7 KB |
| Dữ liệu màn chơi | 6 vùng đất, 45 màn, 6 phim kể chuyện, 10 bạn ở Đấu Trường | 17 KB |
| Phần chơi | Lời thoại Việt/Anh, hồ sơ bé, giọng đọc, cảnh 3D, gợi ý 3 bước, Rồng Nhỏ gợi ý bài, giới hạn giờ chơi, góc cha mẹ, chơi hai người | 95 KB |

Phụ thuộc vào claude.ai ở ba chỗ: giọng Claude (`window.claude.use("tts")`), lưu hồ sơ theo tài khoản (`use("db")`) và chế độ hai máy (cũng qua `db`). Ngoài claude.ai thì cả ba đều tắt, game tự lùi về giọng của máy và lưu trên máy.

## 2. Nhận xét về kế hoạch 5 giai đoạn

- **Thứ tự hợp lý.** Giai đoạn 1 gỡ được sự phụ thuộc vào claude.ai mà không cần máy chủ, nên nên làm trước. Giai đoạn 4 (đám mây, đăng nhập) là phần tốn công và có rủi ro dữ liệu trẻ em nhất, để sau là đúng.
- **Giai đoạn 2 có thể gần như không cần.** Trên Tab S9 Ultra, web app cài từ Chrome đã có biểu tượng, mở toàn màn hình, chạy offline. Chỉ cần APK khi muốn cài không qua trình duyệt hoặc đưa lên Play Store; khi đó dùng Bubblewrap (TWA) bọc chính web app này, không phải viết lại.
- **Giọng thu sẵn:** lời thoại cố định chiếm phần lớn, nhưng có câu chứa tên bé ("Chào Bin!") không thu trước được. Cách làm ở đây: cắt lời thoại thành từng câu, câu nào có file thu thì phát file, câu nào không có thì dùng giọng máy. Ba mẹ còn có thể tự thu giọng các câu khen ngay trong game.
- **Tích hợp vào AI Assistant:** cách an toàn nhất là nhúng game qua `iframe` (game chạy độc lập, không lẫn biến với hệ thống) và nói chuyện qua `postMessage`. Phần cầu nối đã có sẵn từ giai đoạn này (`js/game/bridge.js`).
- **Bổ sung của bạn:** chế độ đối kháng cho hai bé ngồi hai đầu máy tính bảng. Đã làm trong giai đoạn 1 (mục 3).

## 3. Giai đoạn 1: đã làm xong

1. **Tách mã thành dự án** `E:\Code App\Game\vuong-quoc-co-nhi\`. Không cần công cụ build, mỗi phần một file: `js/core/` (luật cờ, màn chơi, sao lưu, giọng thu — chạy được cả trong trình duyệt và trong test), `js/game/` (từng phần của game), `css/`, `fonts/`, `icons/`.
2. **Web app cài được (PWA):** manifest, biểu tượng (thường, maskable, Apple), service worker lưu toàn bộ game để chơi offline, phông Baloo 2 lưu kèm (không cần Google Fonts), nút "Cài đặt ứng dụng" và hướng dẫn cài trong Góc cha mẹ, nút "Có bản mới" khi bạn đưa bản cập nhật lên, giữ màn hình sáng khi đang chơi, xin trình duyệt không tự xoá dữ liệu.
3. **Chơi đối kháng hai đầu máy tính bảng** (Hai Bạn Cùng Chơi → Chung một máy → Ngồi đối diện):
   - Mỗi bé có một khu riêng ở mép máy phía mình, xoay về phía mình: dọc thì xoay 180°, ngang thì hai bé ngồi hai đầu ngắn, khu bên trái xoay 90°, bên phải xoay -90°.
   - Mỗi khu có: tên đội, đèn "Lượt của bạn!", lời Rồng Nhỏ, tên quân vừa chạm, các quân đã bắt được, và 4 nút (về, ván mới, gợi ý, nghe lại). Nút gợi ý chỉ dùng được khi tới lượt mình. Nút về và ván mới phải chạm 2 lần nếu ván chưa xong, để bé lỡ tay không làm mất ván.
   - Bàn cờ 3D tự quay về phía bé tới lượt; quân tím quay mặt về bé tím. Ba mẹ có thể tắt quay bàn, khi đó bàn nhìn thẳng từ trên xuống.
   - Hết ván: bên thắng hiện "🏆 Bạn thắng rồi!", bên kia "👏 Bạn chơi hay lắm!".
   - "Ngồi cạnh nhau (máy tính)" giữ giao diện cũ cho máy tính bàn. Máy cảm ứng mặc định chọn ngồi đối diện.
4. **Sao lưu tiến độ:** Góc cha mẹ → Sao lưu → Xuất file / Nhập file. Nhập là **gộp**: màn đã qua ở cả hai máy đều được giữ, hồ sơ mới được thêm. Bản trước khi nhập được cất trong máy (`coNhi.beforeImport`) phòng khi cần lấy lại.
5. **Giọng thu sẵn:** `node tools/voice-lines.mjs` xuất danh sách 668 câu (341 tiếng Việt, 327 tiếng Anh) kèm mã file. Đặt file ghi âm vào `app/audio/vi/` hoặc `app/audio/en/` đúng tên mã, chạy lại lệnh là game tự dùng. Có thêm **phòng thu câu khen** trong Góc cha mẹ để ba mẹ tự thu giọng (lưu trên máy).
6. **Cầu nối cho AI Assistant:** mở game với `?embed=1` trong iframe, game gửi sự kiện `ready`, `level-start`, `level-win`, `level-fail`, `duo-start`, `duo-end` và trả lời lệnh `progress`.
7. **Bộ test tự động (47 test, chạy bằng `npm test`):** luật cờ, mọi màn đều giải được, sao lưu và gộp, mã giọng thu, file PWA, và một lượt chơi thật trong Chrome không giao diện (mở mọi màn, thắng màn 1, chơi đối kháng dọc và ngang, chụp ảnh màn hình).

Vẫn chạy được như cũ trên claude.ai: giọng Claude và đồng bộ tài khoản vẫn hoạt động khi mở ở đó.

## 4. Các bước tiếp theo

### Giai đoạn 1b: đưa lên mạng và cài lên máy (việc của bạn, khoảng 15 phút)
Theo `HUONG-DAN-GITHUB-PAGES.md`. Sau đó cài lên Tab S9 Ultra và máy tính bàn, cho bé chơi thử 1 đến 2 tuần.

### Giai đoạn 1c: giọng thu sẵn (1 đến 3 ngày)
- Chọn giọng: tự thu, nhờ người thu, hoặc dùng dịch vụ đọc chữ (Azure, Google Cloud, ElevenLabs) có giọng tiếng Việt cho trẻ em. Mình có thể viết script tự tạo 668 file từ `lines.csv` khi bạn chọn dịch vụ và có khoá API.
- Ưu tiên khoảng 120 câu hay gặp nhất: câu khen, câu hướng dẫn 45 màn, trò chơi gọi tên.

### Giai đoạn 2: file cài đặt (chỉ khi cần, 1 đến 2 ngày)
- Android: Bubblewrap tạo APK/AAB bọc web app (TWA), cần file `assetlinks.json` trên trang web. Cập nhật web là app tự cập nhật.
- Windows: web app cài từ Edge/Chrome là đủ; nếu cần .exe thì dùng PWABuilder.

### Giai đoạn 3: nội dung và hình ảnh (2 đến 4 tuần)
- Làm lại Rồng Nhỏ và quân cờ (mô hình glTF thay cho hình ghép), thêm nhạc nền có nút tắt.
- Đã làm (v1.3.0, 06/12/2026): vùng đất **Vườn Từ Vựng** (8 màn: bóng bay theo màu, đếm sao bấm số, đưa Vua đi lên/xuống/trái/phải), mở sẵn không cần qua vùng trước; **Sổ Nhãn Dán** 3 album × 8 nhãn, 2⭐ một nhãn, chạm để nghe tên tiếng Anh, nhãn dán được sao lưu và đồng bộ.
- Đã làm (v1.4.0): **xem lại ván đấu** với Rồng Nhỏ nhận xét từng nước (khen nước hay, chỉ nước tốt hơn bằng mũi tên hồng khi bé lỡ để mất quân), giữ 3 ván gần nhất cho mỗi bé; nút 🎬 ở bản đồ, ở thẻ thắng và ở hai đầu bàn khi chơi đối mặt. Game tự lên bản mới khi bé đang ở màn hình đầu hoặc thoát ra ngoài. v1.4.1: bé chỉ tự tạo được hồ sơ đầu tiên; từ hồ sơ thứ hai phải qua cổng phụ huynh (phép nhân hoặc vân tay), tối đa 8 hồ sơ.
- Đã làm (v1.6.0, 07/12/2026): **Đấu Với Máy** 8 cấp (bàn 5×5 hoặc 8×8, đi lại được) với bộ máy mới chạy nền; **Trường Chiến Thuật** 8 lớp, 66 bài đố kiểm chứng bằng Stockfish.
- Còn lại: phim ngắn cho từng quân; thêm bài chiến thuật (có thể lấy từ kho đề Lichess, giấy phép CC0, lọc theo chủ đề và độ khó).
- Nên nâng Three.js lên bản mới và chuyển sang ES module ở giai đoạn này, có test bảo vệ.

### Giai đoạn 4a: tài khoản gia đình và đồng bộ (đã làm, 06/12/2026)
- Supabase project riêng `qbvtlrkdysxphljaiohg`, bảng `family_state` (một dòng mỗi gia đình), RLS: chỉ chủ tài khoản đọc/ghi, khoá ẩn danh bị chặn.
- Góc cha mẹ: tạo tài khoản, đăng nhập, quên mật khẩu, đăng xuất, xoá dữ liệu trên mây. Bé không có tài khoản.
- Đồng bộ tự động, offline vẫn chơi, gộp không mất màn, có kiểm tra phiên bản (rev) để hai máy không ghi đè nhau, hồ sơ đã xoá không hiện lại.
- Còn lại cho 4b: báo cáo tuần gửi email, chơi hai máy qua Supabase Realtime, SMTP riêng, nút xoá hẳn tài khoản (cần Edge Function).

### Giai đoạn 4b: giám sát từ xa (2 đến 3 tuần)
- Firebase (Auth + Firestore) hoặc Supabase. Dữ liệu đã có sẵn dạng JSON và hàm gộp `ProfileIO.mergeData` dùng lại được cho đồng bộ.
- Tài khoản phụ huynh, không có tài khoản cho bé; báo cáo tuần; chế độ hai máy thay cho bản đang dựa vào claude.ai.
- Lúc này mới cần chính sách quyền riêng tư cho dữ liệu trẻ em.

### Giai đoạn 5: thử nghiệm mở rộng
- Bản thử cho vài chục bé qua link web, thu phản hồi bằng form trong Góc cha mẹ, rồi mới tính Play Store.

### Song song: tích hợp vào AI Assistant
- Trong `E:\Code App\AIassistant`, thêm một mục "Cờ Nhí" mở iframe tới trang GitHub Pages (hoặc thư mục `app/` chép vào hệ thống) với `?embed=1`.
- Nghe sự kiện `level-win`, `duo-end` để AI Assistant ghi nhận và khen bé; gọi `progress` để hiện tiến độ trên màn hình chính của Tab.
- Ví dụ mã ở `README.md`, mục "Nhúng vào AI Assistant".
