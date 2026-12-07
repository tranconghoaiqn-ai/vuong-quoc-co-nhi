# Hướng dẫn đưa game lên GitHub Pages và cài lên máy

Kết quả: game có địa chỉ riêng dạng `https://<tên-github>.github.io/vuong-quoc-co-nhi/`, cài được lên Tab S9 Ultra và máy tính, chơi được khi không có mạng. Miễn phí.

> GitHub Pages miễn phí cần kho (repository) **công khai**. Mã game không chứa dữ liệu của bé: hồ sơ, tiến độ và giọng thu chỉ nằm trên máy của bạn.

## Cách A: dùng GitHub Desktop (dễ nhất, không cần gõ lệnh)

1. Tạo tài khoản ở https://github.com nếu chưa có. Cài GitHub Desktop: https://desktop.github.com
2. Mở GitHub Desktop → **File → Add local repository** → chọn thư mục `E:\Code App\Game\vuong-quoc-co-nhi`. Nó báo thư mục chưa là repository → bấm **create a repository** → **Create repository**.
3. Bấm **Publish repository**, **bỏ chọn** "Keep this code private", tên để `vuong-quoc-co-nhi` → **Publish**.
4. Vào trang repository trên github.com → **Settings → Pages** → mục **Source** chọn **GitHub Actions**.
5. Vào tab **Actions**: lần chạy "Test and publish" sẽ chạy bộ test rồi đưa game lên (khoảng 2 phút). Nếu chưa thấy chạy, bấm vào "Test and publish" → **Run workflow**.
6. Khi có dấu ✓ xanh, địa chỉ game hiện ở **Settings → Pages** (hoặc trong lần chạy, bước deploy).

## Cách B: dòng lệnh (nếu đã quen git)

```powershell
cd "E:\Code App\Game\vuong-quoc-co-nhi"
git init -b main
git add .
git commit -m "Vuong Quoc Co Nhi 1.0.0: web app"
git remote add origin https://github.com/<tên-github>/vuong-quoc-co-nhi.git
git push -u origin main
```
Rồi làm bước 4 đến 6 ở trên.

## Cài lên Galaxy Tab S9 Ultra

1. Mở địa chỉ game bằng **Chrome** trên Tab, chơi thử một chút để game tải xong (lần đầu cần mạng).
2. Chrome sẽ hiện thanh "Cài đặt ứng dụng". Nếu không thấy: menu **⋮ → Thêm vào màn hình chính → Cài đặt**.
   Samsung Internet: menu **≡ → Thêm trang vào → Màn hình chờ**.
3. Biểu tượng "Cờ Nhí" xuất hiện trên màn hình chính, mở ra toàn màn hình như app thật.
4. Kiểm tra chơi offline: bật chế độ máy bay, mở lại app.

Mẹo cho chế độ hai bé ngồi đối diện: đặt Tab nằm phẳng trên bàn, **tắt xoay màn hình tự động** để màn hình không lật khi bé chạm.

## Cài lên máy tính bàn (Windows)

Mở địa chỉ game bằng Chrome hoặc Edge → bấm biểu tượng cài đặt ở cuối thanh địa chỉ (hình màn hình có mũi tên) → **Cài đặt**. Game có trong menu Start và chạy trong cửa sổ riêng.

## Chuyển tiến độ của bé từ bản cũ sang bản mới

Bản cũ (file HTML hoặc trên claude.ai) và bản mới lưu ở hai chỗ khác nhau, nên làm một lần:
1. Trên bản cũ: hiện chưa có nút xuất. Cách nhanh nhất là mở bản cũ trong Chrome trên máy tính, bấm F12 → tab **Console**, dán dòng sau rồi Enter, một file `co-nhi-cu.json` sẽ được tải về:
   ```js
   (() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([localStorage.getItem("coNhi")])); a.download = "co-nhi-cu.json"; a.click(); })()
   ```
2. Trên bản mới: ⚙️ Góc cha mẹ → **Sao lưu → Nhập file** → chọn file vừa tải. Các màn bé đã qua được giữ nguyên.

Với bản trên claude.ai thì dữ liệu nằm trong tài khoản Claude; nếu cần, mình sẽ thêm nút xuất vào bản đó.

## Mỗi lần cập nhật game

1. Sửa mã trong thư mục `app/`.
2. Chạy `node tools/stamp.mjs` (cập nhật danh sách file để máy đã cài nhận bản mới), rồi `npm test`.
3. Commit và push (GitHub Desktop: **Commit to main → Push origin**). GitHub tự chạy test, chỉ đưa lên khi test đạt.
4. Trên Tab, lần mở game kế tiếp sẽ hiện nút **🔄 Có bản mới, chạm để cập nhật** ở màn hình đầu.

## Thử trên máy trước khi đưa lên

Cần Node.js 20 trở lên (https://nodejs.org).
```powershell
cd "E:\Code App\Game\vuong-quoc-co-nhi"
npm start          # mở http://localhost:8080
npm test           # 47 test, phần chơi thử dùng Chrome hoặc Edge có sẵn trong máy
```
Ảnh chụp màn hình của lần test nằm ở `tests\e2e\out\`.

## Cách khác: Cloudflare Pages

Nếu muốn giữ repository riêng tư: tạo tài khoản Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → chọn repository → Build command để trống, **Build output directory: `app`** → Deploy.

## Tài khoản gia đình (đồng bộ nhiều máy)

Cài đặt một lần trên Supabase (project `qbvtlrkdysxphljaiohg`):
1. **Authentication → URL Configuration**:
   - **Site URL**: `https://tranconghoaiqn-ai.github.io/vuong-quoc-co-nhi/`
   - **Redirect URLs** → Add URL: `https://tranconghoaiqn-ai.github.io/vuong-quoc-co-nhi/**` và `http://localhost:8080/**`
   Nhờ vậy link trong thư xác nhận và thư đặt lại mật khẩu sẽ mở đúng trang game.
2. (Nên làm) **Authentication → Sign In / Providers → Email**: bật **Secure password change**. Ở **Attack Protection** bật **Leaked password protection** nếu gói cho phép.
3. Bảng `family_state` đã tạo bằng file `supabase/migrations/20261206000000_family_state.sql`.

Dùng trong game:
1. ⚙️ Góc cha mẹ → **Tài khoản gia đình** → nhập email, mật khẩu (ít nhất 8 ký tự) → **Tạo tài khoản**.
2. Mở thư từ Supabase, bấm link xác nhận. Quay lại game → **Đăng nhập**. Hồ sơ trên máy được tải lên.
3. Trên máy thứ hai: đăng nhập cùng email. Hồ sơ của bé tự xuất hiện. Từ đó tiến độ tự đồng bộ vài giây sau mỗi lần chơi, khi có mạng trở lại, và mỗi 2 phút.

Lưu ý:
- Thư của Supabase gói miễn phí bị giới hạn vài thư mỗi giờ. Nếu không nhận được thư, đợi một lúc rồi thử lại. Khi có nhiều gia đình dùng, cần cấu hình SMTP riêng (Authentication → Emails → SMTP).
- **Đăng xuất** giữ nguyên hồ sơ trên máy. **Xoá dữ liệu trên mây** xoá bản trên Supabase, hồ sơ trên máy vẫn còn.
- Key `sb_publishable_…` trong `app/js/config.js` được phép công khai. Quyền đọc/ghi do cơ sở dữ liệu kiểm soát: mỗi tài khoản chỉ thấy đúng một dòng của mình. **Không bao giờ** đưa secret key hay service_role key vào mã game.

## Đăng nhập bằng vân tay / khuôn mặt

**Bật trên Supabase (một lần):** Authentication → Passkeys → bật **Enable Passkey authentication**:
- Relying Party Display Name: `Cờ Nhí`
- Relying Party ID: `tranconghoaiqn-ai.github.io`
- Relying Party Origins: `https://tranconghoaiqn-ai.github.io`

Không đổi Relying Party ID sau khi đã dùng, vì mọi passkey cũ sẽ hết hiệu lực.

**Trong game, trên mỗi máy:**
1. Đăng nhập bằng email một lần, rồi bấm **👆 Bật vân tay / khuôn mặt cho máy này**.
2. Lần sau: bấm **👆 Đăng nhập bằng vân tay / khuôn mặt**, không cần mật khẩu.
3. Mở Góc cha mẹ nhanh: tick **Mở Góc cha mẹ bằng vân tay / khuôn mặt** (mục "Khoá và màn chơi"). Lần sau chạm ⚙️ là máy hỏi vân tay. Phép tính vẫn dùng được nếu cần.

Tab S9 Ultra dùng vân tay hoặc mã PIN (mở khoá khuôn mặt của Samsung không dùng được cho passkey). Windows dùng Windows Hello. iPhone/iPad dùng Face ID. Passkey của Supabase đang ở dạng thử nghiệm, nên email + mật khẩu vẫn luôn dùng được.
