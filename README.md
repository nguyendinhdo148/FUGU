# Maxim Saigon

Website nhà hàng Maxim Saigon kèm trang quản trị.

```
FUGU/
├── fe/   Frontend: React + Vite + Tailwind (trang web + trang /admin) → deploy Vercel
└── be/   Backend: Express + MongoDB (Mongoose) + Cloudinary → deploy Render / Railway
```

## Tài khoản & phân quyền

Ai cũng tự đăng ký tại `/register`. **Tài khoản đầu tiên được tạo khi hệ thống chưa có admin sẽ tự thành Quản trị viên**;
mọi tài khoản sau đó là Khách hàng. Admin đổi vai trò cho người khác ở trang **Phân quyền** hoặc **Người dùng**.

| Quyền | Quản trị viên (`admin`) | Nhân viên (`staff`) | Khách hàng (`user`) |
|---|:-:|:-:|:-:|
| Vào trang quản trị | ✓ | ✓ | |
| Sửa hình ảnh, nội dung | ✓ | ✓ | |
| Xem đặt bàn | ✓ | ✓ | |
| Xác nhận / huỷ / xoá đặt bàn | ✓ | | |
| Quản lý người dùng, phân quyền | ✓ | | |
| Đặt bàn | ✓ | | ✓ |

Ma trận quyền nằm ở `be/src/config/permissions.js`; mọi API kiểm tra theo quyền nên thêm/bớt quyền chỉ cần sửa file đó.

## Trang

- **Đăng nhập / đăng ký:** popup khung Giáng sinh (template Christmas.2006, nằm ở `fe/public/auth/`) mở đè lên trang
  đang xem – nút *Sign in* trên nav, hoặc `/login`, `/register`. Khung chạy trong iframe và báo lại cho trang chính
  bằng `postMessage` (`fe/src/component/AuthModal.jsx`); menu trong khung là nav của trang chủ.
- **Khách:** `/booking` (bắt buộc đăng nhập, chưa đăng nhập thì hiện popup), `/my-bookings` (xem / huỷ đặt bàn).
- **Bàn xoay món ăn** (mục Menu, dưới "Browse Our Menus"): hiệu ứng lấy từ source La Table – chọn món bàn quay, bấm đĩa thì đĩa bay ra
  thành khung chi tiết. Món do admin thêm ở **Món ăn**; chưa có món nào thì phần này tự ẩn.
- **Quản trị `/admin`:** Tổng quan · Đặt bàn · Món ăn · Hình ảnh · Sơ đồ bàn · Nội dung · Bài viết · Người dùng · Phân quyền · Tài khoản.
- Đặt bàn kiểm tra giờ mở cửa theo giờ Việt Nam (T2–T6 11:00–22:30, T7–CN 15:30–22:30, đặt trước ít nhất 1 giờ,
  tối đa 90 ngày, mỗi khách tối đa 5 đặt bàn sắp tới). Quy tắc nằm ở `be/src/config/booking.js`.

## Ảnh

Mọi ảnh của trang nằm trên Cloudinary (`maxim-saigon/static/...`, code gọi qua `fe/src/lib/cdn.js`);
`fe/public` chỉ còn favicon, robots.txt, sitemap.xml. Trong admin, **đổi ảnh = ghi đè đúng file đó trên Cloudinary**,
**xoá ảnh = xoá luôn trên Cloudinary**. Mỗi bàn có ảnh riêng (`static/tables/<mã bàn>`).

## Blog (Maxim Journal)

- **Trang công khai:** `/blog` (danh sách bài, lọc danh mục, tìm kiếm; bài giới thiệu cũ là bài nổi bật
  `/blog/maxim-saigon-event-venue`) và `/blog/:slug` (bài chi tiết, bài liên quan, chia sẻ).
- **Viết bài:** Admin → **Bài viết** (quyền `blog:write` – admin, nhân viên). Editor TipTap: tiêu đề, đậm/nghiêng,
  danh sách, trích dẫn, căn lề, link, **ảnh** (≤10MB), **video tải lên** (MP4/WebM/MOV ≤100MB) và **nhúng YouTube /
  Vimeo / Facebook / TikTok**. File lưu trên Cloudinary (`maxim-saigon/blog`), xoá bài là xoá luôn file.
- **Loại bài:** 📝 *Bài viết* (không cần ngày) · 🏷️ *Ưu đãi* (bắt buộc **từ ngày – đến ngày** + dòng ưu đãi ngắn) ·
  🎉 *Sự kiện* (bắt buộc ngày diễn ra). Ngày lưu dạng `YYYY-MM-DD` giờ Việt Nam; trạng thái *Sắp diễn ra / Đang diễn ra /
  Đã kết thúc* tự tính (`timing`). `/blog` có mục *Ưu đãi & sự kiện* (đang chạy + sắp tới); API lọc `?type=` và
  `?timing=current|ongoing`.
- **Chân trang:** một dòng bài mới nhất (`LatestPost.jsx`, chưa có bài thì ẩn).
- **Trang chủ – Shared at Maxim:** tường ảnh 3D, chỉ lấy ảnh admin/nhân viên đăng ở Admin → Khoảnh khắc (chưa có ảnh thì ẩn với khách).
- **Chatbot** có thêm `get_promotions_and_events` (lọc theo ngày hôm nay: đang chạy / sắp tới / đã hết / theo một ngày cụ thể)
  và `search_blog`; chỉ giới thiệu ưu đãi *Đang diễn ra* là còn hiệu lực, luôn kèm ngày áp dụng.
- **Duyệt bài:** admin (`blog:publish`) đăng thẳng; bài nhân viên → *Chờ duyệt* → admin **Duyệt** hoặc **Trả về** kèm
  ghi chú (tác giả nhận email). Nhân viên sửa bài đã đăng thì bài quay lại chờ duyệt; nhân viên không xoá được bài đã đăng.
- **Trợ lý AI trong trang soạn bài** (Groq, `be/src/ai/blogWriter.js`, `POST /api/posts/ai`, 30 lần / 10 phút / người):
  2 nút ngay trên ô nội dung: **AI viết từ tiêu đề** (bấm là AI viết cả bài theo tiêu đề; *Tuỳ chỉnh…* để thêm thông tin thật,
  giọng văn, độ dài, ngôn ngữ) và **Làm đẹp nội dung** (câu chữ hay hơn + trình bày lại: tiêu đề mục, in đậm thông tin chính,
  danh sách, trích dẫn, tô sáng ưu đãi; ảnh/video giữ nguyên vị trí, bấm ↶ để quay lại bản cũ),
  nút **✨ AI** trên thanh công cụ (viết hay hơn, rút gọn, viết dài hơn, trang trọng/thân thiện, sửa chính tả, dịch Anh↔Việt
  cho đoạn đang chọn hoặc cả bài), *Gợi ý tiêu đề, tóm tắt & tag*. AI biết thông tin quán và món trong database, không bịa
  giá/ngày/khuyến mãi – chỗ thiếu ghi `[cần bổ sung]`. Kết quả AI cũng đi qua bộ lọc HTML.
- HTML bài viết được lọc ở server (`be/src/utils/sanitizePost.js`): bỏ script, sự kiện `on…`, link `javascript:`,
  iframe ngoài YouTube/Vimeo/Facebook/TikTok.
- API: `GET /api/posts`, `GET /api/posts/slug/:slug` (công khai) · `GET /api/posts/manage`, `POST/PUT/DELETE /api/posts[/:id]`,
  `POST /api/posts/upload` (`blog:write`) · `PATCH /api/posts/:id/review` (`blog:publish`).

## Quên mật khẩu & đăng nhập Google

- **Quên mật khẩu:** nút *Quên mật khẩu?* trong popup đăng nhập hoặc trang `/forgot-password` → email chứa link
  `/reset-password?token=…` (hiệu lực 30 phút, dùng 1 lần, token chỉ lưu dạng hash). Đặt mật khẩu mới xong là tự đăng nhập,
  các phiên đăng nhập cũ ở thiết bị khác bị đăng xuất.
- **Đăng nhập Google** (miễn phí): điền `GOOGLE_CLIENT_ID` trong `be/.env` thì nút *Tiếp tục với Google* tự hiện trong
  popup đăng nhập. Tạo ở console.cloud.google.com → APIs & Services → Credentials → OAuth client ID (Web application),
  *Authorized JavaScript origins*: `http://localhost:5173` và domain thật. Email Google trùng tài khoản có sẵn thì tự liên kết;
  chưa có thì tạo tài khoản mới (role Khách hàng). Tài khoản Google muốn có mật khẩu thì dùng *Quên mật khẩu*.

## Email

Khi khách đặt bàn thành công, backend gửi (chạy nền, lỗi mail không ảnh hưởng đặt bàn):
- **Khách:** email cảm ơn kèm mã đặt bàn, ngày giờ, số khách, bàn, link *Xem đặt bàn của tôi*.
- **Admin + nhân viên** (mọi tài khoản đang hoạt động có quyền xem đặt bàn) và các địa chỉ trong `MAIL_NOTIFY_EXTRA`:
  email báo *Đặt bàn mới* kèm thông tin khách và link tới trang quản lý.
- **Khi nhân viên xác nhận** đặt bàn → khách nhận email *Đặt bàn đã được xác nhận* (giờ, bàn, địa chỉ, giữ bàn 15 phút).
- **Khi nhà hàng huỷ** đặt bàn → khách nhận email báo huỷ kèm hotline và nút đặt lại.

Gửi qua **Brevo**: điền `BREVO_USER`, `BREVO_PASS` (SMTP key `xsmtpsib-…` hoặc API key `xkeysib-…`), `MAIL_FROM` (người gửi đã xác minh trong Brevo),
`MAIL_NOTIFY_EXTRA`, `SITE_URL` trong `be/.env`. Kiểm tra bằng
`npm run mail:test` (hoặc `npm run mail:test -- email@nhan.com`). Mẫu email ở `be/src/emails/bookingEmails.js`.

## Trợ lý AI (Maxim Concierge)

Nút chat vàng góc phải màn hình (ẩn trong `/admin`). Chạy trên **GroqCloud** (`GROQ_API_KEY`, `GROQ_MODEL`, mặc định
`openai/gpt-oss-120b`; bị giới hạn lượt thì tự chuyển sang `openai/gpt-oss-20b` rồi `qwen/qwen3.8-27b`).
AI không tự viết truy vấn database: nó chỉ gọi các công cụ **chỉ đọc** trong `be/src/ai/chatTools.js`, kết quả
hiện thành thẻ dưới câu trả lời:

| Công cụ | Lấy từ | Hiển thị |
|---|---|---|
| `search_dishes` | collection `dishes` (món đang hiện) | thẻ món: ảnh, tên, giá |
| `get_menu_files` | link PDF Food / Drink menu | link |
| `get_photos` | `media` (menu-banner, hero, gallery, vip-lounge) | lưới ảnh, bấm để phóng to |
| `find_tables` | danh sách bàn + ảnh bàn | thẻ bàn + nút *Đặt bàn này* |
| `check_availability` | `tablelocks` theo ngày + giờ mở cửa | nút *Đặt bàn ngay* |
| `get_restaurant_info` | `contents` (địa chỉ, giờ, hotline) | link Google Maps |
| `get_my_bookings` | `bookings` của chính khách (khi đã đăng nhập) | nút *Xem đặt bàn của tôi* |

API: `POST /api/chat` (`{ messages: [{role, content}] }` → `{ reply, cards }`), giới hạn 30 câu / 5 phút / IP.
Muốn AI biết thêm loại dữ liệu nào thì thêm một tool vào `chatTools.js`.

**AI viết nội dung món ăn** (Admin → Món ăn → Thêm/Sửa món): từ tên món (+ ghi chú tuỳ chọn, tiếng Anh hoặc Việt)
AI điền *Nhóm*, *Mô tả*, *Nguyên liệu nổi bật*, *Thời gian chuẩn bị*, bắt chước văn phong các món đã có; có nút *Hoàn tác*.
Giá không bao giờ do AI điền. API: `POST /api/dishes/ai` (`{ name, notes?, language: "en"|"vi" }`, quyền `content:manage`,
30 lượt / 10 phút / người) – code ở `be/src/ai/dishWriter.js`.

## Chạy trên máy

Cần Node.js ≥ 22.9.

### 1. Backend

```bash
cd be
npm install
# tạo file .env với: MONGODB_URI, JWT_SECRET, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
# (tuỳ chọn) BREVO_USER, BREVO_PASS, MAIL_FROM để gửi email; GROQ_API_KEY, GROQ_MODEL cho AI
npm run seed:media        # (tuỳ chọn) tạo bản ghi cho ảnh mặc định trên Cloudinary (maxim-saigon/static)
npm run dev               # http://localhost:5000 – tự khởi động lại khi sửa code hoặc .env
```

### 2. Frontend

```bash
cd fe
npm install
npm run dev               # http://localhost:5173 — /api được proxy sang http://localhost:5000
```

Vào http://localhost:5173/register để tạo tài khoản admin đầu tiên.

## Deploy

### Backend → Render (hoặc Railway)

1. New → Web Service → chọn repo, **Root Directory: `be`**.
2. Build command: `npm install` · Start command: `npm start`.
3. Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`,
   `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `BREVO_USER`, `BREVO_PASS`, `MAIL_FROM`, `GROQ_API_KEY`, và `SITE_URL` = domain thật.
   Thêm `TRUST_PROXY=2` khi web gọi API qua rewrite của Vercel (Vercel → Render), để giới hạn chống spam tính theo IP thật của từng khách (gọi thẳng Render thì để `1`).
4. MongoDB Atlas → Network Access: cho phép IP của Render (hoặc `0.0.0.0/0`).
5. Sau khi deploy, đăng ký tài khoản đầu tiên ngay để nhận quyền admin.

### Cả hai trên Render (bản thử, nhánh `dev`)

1. Render → **New → Blueprint** → chọn repo này, nhánh `dev`. `render.yaml` tạo sẵn `maximsaigon-dev-api` và `maximsaigon-dev-web`.
2. Mở `maximsaigon-dev-api` → **Environment** → **Add from .env**, dán các biến bí mật (MongoDB, Cloudinary, Brevo, Groq, Google) rồi lưu và deploy lại. `JWT_SECRET` được tạo tự động.
3. MongoDB Atlas → Network Access: cho phép Render kết nối. Google Cloud → OAuth client: thêm domain của trang web vào **Authorized JavaScript origins**.
4. Kiểm tra backend có đúng địa chỉ `https://maximsaigon-dev-api.onrender.com`. Nếu Render đặt tên khác thì sửa trong `render.yaml`.

### Frontend → Vercel

1. Project Settings → **Root Directory: để trống (gốc repo)**. `vercel.json` ở gốc đã có sẵn lệnh cài và build cho `fe/`.
2. Trong `vercel.json`, thay `https://your-backend.invalid` bằng URL backend thật (cả 3 chỗ: `/api`, `/sitemap.xml` và dòng preview bài viết cho Facebook/Zalo).
   Vercel sẽ chuyển tiếp `/api/*` sang backend nên cookie đăng nhập là first-party (chạy được cả trên Safari).

> Render free tier "ngủ" sau 15 phút không có truy cập; lần gọi đầu tiên mất khoảng 30–50 giây.
> Trang web vẫn hiển thị ngay nhờ ảnh dự phòng; trang admin sẽ chờ server thức dậy.

## API

| Method | Path | Quyền |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/logout` | công khai |
| GET/PATCH | `/api/auth/me` · PATCH `/api/auth/me/password` | đã đăng nhập |
| GET | `/api/auth/permissions` | đã đăng nhập |
| GET/POST/PATCH/DELETE | `/api/users[/:id]` | `users:manage` |
| GET | `/api/bookings/config` | công khai |
| POST | `/api/bookings` | `bookings:create` |
| GET | `/api/bookings/mine` · PATCH `/api/bookings/:id/cancel` | chủ đặt bàn |
| GET | `/api/bookings?status=&from=&to=&q=` | `bookings:view` |
| PATCH | `/api/bookings/:id/status` · DELETE `/api/bookings/:id` | `bookings:manage` |
| GET | `/api/media?section=hero` · `/api/media/sections` | công khai |
| GET/POST/PATCH/DELETE/PUT | `/api/media/manage` · `/api/media[/:id]` · `/api/media/reorder` | `media:manage` |
| GET | `/api/dishes` | công khai (món đang hiển thị) |
| GET/POST/PATCH/DELETE/PUT | `/api/dishes/manage` · `/api/dishes[/:id]` · `/api/dishes/reorder` | `content:manage` |
| GET | `/api/content` | công khai |
| GET/PUT | `/api/content/manage` · `/api/content/:key` | `content:manage` |
