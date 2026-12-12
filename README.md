# P2P Rental – Nền tảng cho thuê đồ giữa cá nhân

Ứng dụng web full-stack kết nối người có đồ ít dùng (máy ảnh, đồ cắm trại, nhạc cụ, vali, thiết bị điện tử, dụng cụ DIY…) với người có nhu cầu thuê theo ngày tại Việt Nam. Hệ thống hỗ trợ đặt lịch chống trùng ngày, tính tiền cọc phía server, quy trình bàn giao/trả đồ có ảnh đối chiếu, đánh giá hai chiều và trang quản trị kiểm duyệt, xử lý tranh chấp, thống kê doanh thu qua MongoDB Aggregation Pipeline.

---

## 1. Công nghệ sử dụng

- **Frontend (`client/`)**:
  - React 19, Vite, React Router v6 (`Nested Routes`, `<Outlet />`, `<Navigate />`, trang 404).
  - Tailwind CSS v4 (mobile-first `≥ 360px` đến desktop `≥ 1280px`, hỗ trợ Dark/Light mode lưu `localStorage`).
  - State management: Context API (`AuthContext`, `ThemeContext`, `ToastContext`) + Redux Toolkit (`filtersSlice`, `bookingDraftSlice`).
  - HTTP Client: Axios (`api.js`) tự động gắn `Authorization: Bearer <accessToken>` và tự làm mới token khi hết hạn 401.
- **Backend (`server/`)**:
  - Node.js, Express (`"type": "module"`), MongoDB + Mongoose (5 collections liên kết).
  - Xác thực JWT (Access Token 15 phút, Refresh Token 7 ngày kèm rotation) + `bcrypt` (saltRounds 10).
  - Upload ảnh: `multer` (tối đa 6 ảnh/lần, ≤ 3MB/ảnh, chỉ nhận `jpeg/png/webp`).
  - Validation server-side: `express-validator`, phân tách tầng `services/` (`bookingService.js`) và `errorHandler` tập trung.

---

## 2. Cấu trúc thư mục

```text
.
├── client/                     # Ứng dụng React + Vite + Redux Toolkit + Tailwind
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── components/         # 19 component tái sử dụng (Header, Footer, ItemCard, Modal...)
│       ├── contexts/           # AuthContext, ThemeContext, ToastContext
│       ├── hooks/              # useAuth, useDebounce, useFetch, useCountdown
│       ├── pages/              # Trang Public, Auth, Member (quản lý đồ/đơn) & Admin
│       ├── routes/             # AppRoutes, ProtectedRoute
│       ├── services/           # api.js (Axios + refresh queue), tokenStore.js
│       ├── store/              # Redux store, filtersSlice, bookingDraftSlice
│       └── utils/              # formatCurrency, dateHelpers, constants (+ unit tests)
├── server/                     # REST API Express + MongoDB + Mongoose
│   ├── .env.example
│   ├── package.json
│   ├── scripts/seed.js         # Tạo 1 admin, 5 user, 20 món, 30 đơn thuê, 50 đánh giá, 1 báo cáo
│   ├── uploads/                # Thư mục lưu ảnh upload và ảnh seed cục bộ
│   └── src/
│       ├── config/db.js
│       ├── controllers/        # Auth, Item, Booking, Review, Report, Admin
│       ├── middlewares/        # authMiddleware, roleMiddleware, ownerMiddleware, uploadMiddleware, errorHandler
│       ├── models/             # User, Item, Booking, Review, Report
│       ├── routes/             # 7 router tài nguyên REST API
│       ├── services/           # bookingService.js (+ unit tests)
│       ├── utils/              # AppError, asyncHandler, jwtHelper
│       └── validators/         # express-validator rules cho mọi endpoint
├── README.md
└── ...                         # Cấu hình tích hợp preview toàn phần (server.ts, src/)
```

---

## 3. Thiết kế cơ sở dữ liệu (5 Collections & ER Diagram)

### Quan hệ giữa 5 Collections
1. `users`: thông tin tài khoản, vai trò (`user` / `admin`), điểm uy tín (`ratingAvg`, `ratingCount`), trạng thái khóa (`isLocked`).
2. `items`: đồ cho thuê thuộc về `ownerId -> users._id`, trạng thái (`draft`, `pending`, `approved`, `rejected`, `hidden`), mảng ảnh `images`.
3. `bookings`: đơn thuê nối `itemId -> items._id`, `renterId -> users._id`, `ownerId -> users._id`, lưu snapshot giá thuê, hoa hồng 10% (`platformFee`), tiền cọc, trạng thái workflow (`PENDING` → `APPROVED` → `HANDED_OVER` → `RETURNED` → `COMPLETED`, hoặc `REJECTED` / `CANCELLED` / `DISPUTED`).
4. `reviews`: đánh giá hai chiều sau khi `COMPLETED`, gắn `bookingId -> bookings._id`, `reviewerId` & `revieweeId -> users._id`, ràng buộc unique `(bookingId, reviewerId)`.
5. `reports`: khiếu nại tranh chấp gắn `bookingId -> bookings._id`, `reporterId` & `reportedUserId -> users._id`, kết luận xử lý của Admin (`refund_deposit`, `forfeit_deposit`, `lock_user`).

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "owns (ownerId)"
    USERS ||--o{ BOOKINGS : "rents (renterId) / owns (ownerId)"
    ITEMS ||--o{ BOOKINGS : "booked in (itemId)"
    BOOKINGS ||--o{ REVIEWS : "reviewed in (bookingId)"
    USERS ||--o{ REVIEWS : "writes / receives"
    BOOKINGS ||--o{ REPORTS : "disputed in (bookingId)"
    USERS ||--o{ REPORTS : "reports / resolvedBy"
```

---

## 4. Đặc tả REST API

| Nhóm | Method | Endpoint | Quyền | Mã HTTP chính |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | `201`, `400`, `409` |
| | `POST` | `/api/auth/login` | Public | `200`, `401`, `403` |
| | `POST` | `/api/auth/refresh` | Public | `200`, `401`, `403` |
| | `POST` | `/api/auth/logout` | Member/Admin | `200`, `401` |
| | `GET` / `PUT` | `/api/auth/me` | Member/Admin | `200`, `400`, `401` |
| **Users** | `GET` | `/api/users/:id` | Public | `200`, `404` |
| **Items** | `GET` | `/api/items` | Public | `200`, `400` |
| | `GET` | `/api/items/my-items` | Member/Admin | `200`, `401` |
| | `GET` | `/api/items/:id` | Public | `200`, `404` |
| | `POST` | `/api/items` | Member/Admin | `201`, `400`, `401` |
| | `PUT` / `PATCH` | `/api/items/:id`, `/:id/status` | Chủ món / Admin | `200`, `400`, `403`, `404` |
| | `DELETE` | `/api/items/:id` | Chủ món / Admin | `200`, `403`, `409` |
| **Bookings** | `GET` | `/api/bookings` | Member/Admin | `200`, `401` |
| | `GET` | `/api/bookings/:id` | Người liên quan / Admin | `200`, `403`, `404` |
| | `POST` | `/api/bookings` | Member | `201`, `400`, `409` |
| | `PATCH` | `/api/bookings/:id/pay-deposit` | Người thuê | `200`, `400`, `403` |
| | `PATCH` | `/api/bookings/:id/approve` | Chủ đồ | `200`, `403`, `409` |
| | `PATCH` | `/api/bookings/:id/reject` | Chủ đồ | `200`, `400`, `403` |
| | `PATCH` | `/api/bookings/:id/cancel` | Người thuê | `200`, `400`, `403` |
| | `PATCH` | `/api/bookings/:id/handover` | Chủ đồ / Người thuê | `200`, `400`, `403` |
| | `PATCH` | `/api/bookings/:id/return` | Chủ đồ / Người thuê | `200`, `400`, `403` |
| **Reviews** | `GET` | `/api/reviews/item/:itemId` | Public | `200` |
| | `GET` | `/api/reviews/user/:userId` | Public | `200` |
| | `POST` | `/api/reviews` | Người liên quan | `201`, `400`, `403`, `409` |
| **Reports** | `GET` | `/api/reports/my-reports` | Member | `200`, `401` |
| | `POST` | `/api/reports` | Người liên quan | `201`, `400`, `403`, `409` |
| **Admin** | `GET` | `/api/admin/dashboard` | Admin | `200`, `401`, `403` |
| | `GET` / `PATCH` | `/api/admin/items`, `/:id/review` | Admin | `200`, `400`, `403`, `404` |
| | `GET` / `PATCH` | `/api/admin/reports`, `/:id/resolve` | Admin | `200`, `400`, `403`, `404` |
| | `GET` / `PATCH` | `/api/admin/users`, `/:id/lock` | Admin | `200`, `400`, `403`, `404` |

---

## 5. Hướng dẫn cài đặt và chạy dự án (`client/` & `server/`)

### Yêu cầu môi trường
- Node.js `>= 18`
- MongoDB (local `mongodb://127.0.0.1:27017` hoặc MongoDB Atlas)

### Bước 1: Cấu hình biến môi trường
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Điền chuỗi kết nối `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` trong `server/.env`.

### Bước 2: Cài đặt thư viện & nạp dữ liệu mẫu (Seed)
```bash
cd server
npm install
npm run seed
```

### Bước 3: Khởi chạy Backend & Frontend
Mở 2 terminal:
```bash
# Terminal 1 - Chạy API server (cổng 5000)
cd server
npm run dev

# Terminal 2 - Chạy Frontend Vite (cổng 5173)
cd client
npm install
npm run dev
```

### Chạy Unit Test & Build Production
```bash
# Chạy unit test nghiệp vụ server và tiện ích client
npx tsx --test server/src/services/bookingService.test.js client/src/utils/dateHelpers.test.js

# Build bản production cho frontend
cd client && npm run build
```

---

## 6. Tài khoản Demo sau khi chạy Seed

| Vai trò | Email | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@demo.com` | `123456` | Duyệt món, xử lý tranh chấp, khóa tài khoản, xem dashboard thống kê |
| **Thành viên 1** | `user1@demo.com` | `123456` | Nguyễn Minh Khoa (Quận 3, TP.HCM) – có nhiều món máy ảnh & đơn thuê |
| **Thành viên 2** | `user2@demo.com` | `123456` | Trần Thảo Vy (Cầu Giấy, Hà Nội) – đồ cắm trại, guitar |
| **Thành viên 3** | `user3@demo.com` | `123456` | Lê Hoàng Nam (Quận 7, TP.HCM) – dụng cụ DIY, máy chiếu |
| **Thành viên 4** | `user4@demo.com` | `123456` | Phạm Ngọc Ánh (Hải Châu, Đà Nẵng) – vali, ván SUP |
| **Thành viên 5** | `user5@demo.com` | `123456` | Võ Đức Thịnh (Bình Thạnh, TP.HCM) – loa kéo, GoPro, Switch |
