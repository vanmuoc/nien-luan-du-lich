# BỘ QUY TẮC KỸ THUẬT & KIẾN TRÚC

**Hệ thống quản lý đặt tour** — Web (React + Vite) · API (Express + PostgreSQL) · MVC

| Trường | Giá trị |
|---|---|
| Phiên bản | 1.0.0 |
| Trạng thái | Áp dụng ngay |
| Ngôn ngữ | Tiếng Việt (định danh code giữ tiếng Anh) |
| Đối tượng | AI coding agent, dev, reviewer |
| Phạm vi | Toàn bộ `backend/` và `frontend/` hiện tại |

> Tài liệu này **thay thế** bản trước. Toàn bộ nội dung AI đã được bỏ. Mọi quy tắc dưới đây bám theo kiến trúc đang có trong repo, không đề xuất đổi framework.

---

## MỤC LỤC

- [0. Cách dùng & thứ tự ưu tiên](#0-cách-dùng--thứ-tự-ưu-tiên)
- [1. Kiến trúc hiện tại (as-is)](#1-kiến-trúc-hiện-tại-as-is)
- [2. Kiến trúc đích (to-be)](#2-kiến-trúc-đích-to-be)
- [3. Bản đồ phụ thuộc & quy tắc import](#3-bản-đồ-phụ-thuộc--quy-tắc-import)
- [4. Đặt tên & vị trí file](#4-đặt-tên--vị-trí-file)
- [5. Trách nhiệm từng lớp](#5-trách-nhiệm-từng-lớp)
- [6. Hợp đồng dữ liệu giữa các lớp](#6-hợp-đồng-dữ-liệu-giữa-các-lớp)
- [7. Quy tắc Backend](#7-quy-tắc-backend)
- [8. Quy tắc Frontend](#8-quy-tắc-frontend)
- [9. Quy tắc dễ đọc](#9-quy-tắc-dễ-đọc)
- [10. Quy tắc dễ mở rộng](#10-quy-tắc-dễ-mở-rộng)
- [11. Tách biệt vai trò (SoC)](#11-tách-biệt-vai-trò-soc)
- [12. Yêu cầu kỹ thuật bắt buộc](#12-yêu-cầu-kỹ-thuật-bắt-buộc)
- [13. Nợ kỹ thuật hiện có & thứ tự xử lý](#13-nợ-kỹ-thuật-hiện-có--thứ-tự-xử-lý)
- [14. Checklist cho AI code](#14-checklist-cho-ai-code)
- [15. Phụ lục: mẫu code chuẩn](#15-phụ-lục-mẫu-code-chuẩn)
- [16. Tra cứu nhanh](#16-tra-cứu-nhanh)
- [17. Use case — hợp đồng task](#17-use-case--hợp-đồng-task)
- [18. Đọc sơ đồ CDM](#18-đọc-sơ-đồ-cdm)

---

## 0. Cách dùng & thứ tự ưu tiên

### 0.1. Mức độ quy tắc

| Mức | Ký hiệu | Hệ quả |
|---|---|---|
| Bắt buộc | **MUST** | Vi phạm = không merge |
| Cấm | **MUST NOT** | Vi phạm = revert |
| Nên làm | **SHOULD** | Bỏ qua phải ghi lý do trong PR |
| Tùy chọn | **MAY** | Không cần giải trình |

### 0.2. Thứ tự ưu tiên khi mâu thuẫn

```
1. Không bịa + hỏi lại khi mơ hồ (tuyệt đối)
2. Quy tắc bảo mật (không lộ dữ liệu, không log mật khẩu)
3. Quy tắc tách biệt vai trò (đúng lớp)
4. Hợp đồng dữ liệu (API/FE)
5. Quy tắc đặt tên & cấu trúc file
6. Quy tắc dễ đọc
7. Sở thích cá nhân
```

### 0.3. Nguyên tắc gốc

1. **Một file, một trách nhiệm.** Không có file "vừa query DB vừa trả HTTP".
2. **Một chiều phụ thuộc.** Lớp trên gọi lớp dưới, lớp dưới không biết lớp trên.
3. **Một nguồn sự thật.** Tên cột DB, tên field API, tên biến FE phải khớp nhau.
4. **Không đoán.** Thiếu yêu cầu → hỏi, không tự đặt nghiệp vụ.
5. **Sửa nhỏ, đúng chỗ.** Không refactor lan man khi làm task khác.
6. **Code cho người đọc.** Máy chạy được là điều kiện cần, không phải điều kiện đủ.
7. **Chạy được trên mọi màn hình.** 320px đến ultrawide, không vỡ layout.

### 0.4. Ba quy tắc bất biến

> Ba nhóm dưới đây **không có ngoại lệ**. Vi phạm bị coi là task thất bại, kể cả khi code chạy đúng.

#### A. Không bịa — NO-FAB

| Mã | Quy tắc (MUST NOT) |
|---|---|
| NOFAB-01 | Cấm bịa endpoint, route, bảng, cột, hàm, biến, file, thư viện không tồn tại. |
| NOFAB-02 | Cấm bịa kết quả test/lint/build. Chỉ báo "đã chạy" khi có output thật. |
| NOFAB-03 | Cấm bịa mã lỗi, HTTP status, tên biến môi trường, tên cột DB. |
| NOFAB-04 | Trước khi dùng bất kỳ định danh nào phải `grep`/đọc file để xác nhận. |
| NOFAB-05 | Không chắc thì ghi "chưa xác minh", cấm đoán rồi trình bày như sự thật. |
| NOFAB-06 | Cấm tạo file giả, mock tạm, dữ liệu hard-code để "cho đủ cấu trúc" trong code giao. |
| NOFAB-07 | Cấm nói "đã sửa xong" khi chưa đọc lại file sau khi sửa. |

#### B. Hỏi lại khi mơ hồ — CLARIFY

| Mã | Quy tắc (MUST) |
|---|---|
| CLARIFY-01 | Gặp yêu cầu mơ hồ/thiếu dữ kiện → **dừng, hỏi trước khi code**. |
| CLARIFY-02 | Câu hỏi phải cụ thể, kèm 2–3 phương án và một phương án đề xuất. |
| CLARIFY-03 | Cấm tự chọn ngầm rồi code tiếp rồi báo "đã hiểu theo hướng...". |
| CLARIFY-04 | Được phép hỏi nhiều lần; hỏi rẻ hơn sửa sai. |
| CLARIFY-05 | Nếu bị yêu cầu "cứ làm đi": ghi rõ giả định trong báo cáo và đánh dấu chỗ cần xác nhận. |
| CLARIFY-06 | Không hỏi điều đã có trong tài liệu/code — phải tự tra trước. |
| CLARIFY-07 | Nếu hai tài liệu mâu thuẫn → báo rõ chỗ mâu thuẫn, không tự chọn bên. |
| CLARIFY-08 | Mọi câu hỏi/cần xác nhận phải đưa ra **dạng trắc nghiệm** để người dùng chọn (A/B/C…, tối đa 4 phương án, phương án đề xuất đứng đầu và ghi rõ "đề xuất"). Nếu công cụ có hỗ trợ thì dùng bảng chọn (`question`); không hỏi mở khi có thể quy về lựa chọn. |
| CLARIFY-09 | Người dùng ghi **"chỉ bàn phương án"** (hoặc "chỉ bàn", "chỉ chốt phương án", "chưa code", "đừng code") → **chỉ chốt phương án, không thực hiện**: cấm tạo/sửa/xoá file (kể cả nháp trong `stage` rồi apply), cấm chạy migration/seed, cấm build/test sinh thay đổi. Người dùng trả lời lựa chọn xong **vẫn dừng** ở phương án + kế hoạch; chỉ được sửa file khi có câu cho phép rõ ràng ("làm đi", "code đi", "triển khai"). Báo cáo dùng câu "đã chốt phương án, chưa thực hiện", cấm nói "đã làm/đã sửa". |

**Chế độ "chỉ bàn phương án" (`CLARIFY-09`)** — áp dụng cho cả một phiên nếu người dùng đã tuyên bố:

- **Được**: đọc code/tài liệu, nêu hiện trạng, các lựa chọn A/B/C kèm ưu/nhược, phương án đề xuất, phạm vi ảnh hưởng (file dự kiến, API/CSDL dự kiến), hỏi trắc nghiệm để chốt (`CLARIFY-08`).
- **Cấm**: ghi file (kể cả `%TEMP%\opencode\stage\`), apply, chạy migration/seed, chạy build/test làm đổi repo, "tiện tay làm luôn", mở đầu công việc thật khi chưa được cho phép.
- Trả lời lựa chọn xong **không** đồng nghĩa với "được làm": lượt đó chỉ ghi lại **phương án đã chốt + kế hoạch ngắn + file sẽ đụng**, rồi chờ câu cho phép.

#### C. CSDL: được ghi dữ liệu, cấm đổi cấu trúc — `DB-RO-01..07`

> Chốt 16/12/2026 (người dùng cấp quyền): AI **được ghi dữ liệu nghiệp vụ**
> (`INSERT`/`UPDATE`/`DELETE`, kể cả DB dev) nhưng **cấm mọi DDL** — không đổi
> cấu trúc bảng/cột/index.

| Mã | Quy tắc |
|---|---|
| DB-RO-01 | Chỉ đọc bằng `SELECT`, xem schema (`\d`), đếm dòng, `EXPLAIN`, đọc log lỗi. |
| DB-RO-02 | **Được chạy `INSERT`, `UPDATE`, `DELETE`** trên **dữ liệu nghiệp vụ** để tạo dữ liệu kiểm thử và dọn sạch sau khi kiểm. |
| DB-RO-03 | **Cấm DDL**: `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `GRANT`, `REVOKE`; cấm thêm/xoá bảng - cột - index, đổi kiểu cột, đổi khoá chính. |
| DB-RO-04 | Cần đổi **cấu trúc** CSDL → tạo file SQL/migration đầy đủ (kèm `.down.sql` nếu schema), đưa **đúng lệnh chạy + lệnh kiểm**, rồi **dừng chờ** người dùng tự chạy. |
| DB-RO-05 | Cấm đổi `.env`, xin mật khẩu, mượn tài khoản khác để lấy quyền DDL — kể cả DB dev. |
| DB-RO-06 | Đọc/ghi tối thiểu: chỉ bảng/cột cần cho task; không dump dữ liệu cá nhân; không log mật khẩu/hash/token. |
| DB-RO-07 | Mỗi lần ghi để kiểm thử MUST: nằm trong phạm vi UC đã duyệt, có file SQL trong `backend/db/migrations/` (đánh số, ghi rõ mục đích kiểm thử + file dọn), **dọn sạch sau khi kiểm**. Sửa/xoá **dữ liệu thật hàng loạt** (seed lại, xoá > ~20 dòng) → báo cáo + đưa SQL cho người dùng chạy kèm lệnh kiểm. |

**MUST hỏi ngay khi gặp:**

| Tình huống | Ví dụ |
|---|---|
| Thiếu quy tắc nghiệp vụ | "Xóa tỉnh đang có xã thì chặn hay cascade?" |
| Hai yêu cầu mâu thuẫn | Tài liệu A nói xóa mềm, B nói xóa cứng |
| Thay đổi phá hủy dữ liệu | Đổi khóa chính, xóa cột, đổi kiểu tiền tệ |
| Cần thêm thư viện | Muốn dùng `zod`, `helmet`, `react-query` |
| Đổi hợp đồng API | Đổi response format của endpoint đang chạy |
| Thiếu quyền truy cập | Không đọc được file/DB/service |
| Đổi cấu trúc CSDL | Chạy migration, thêm/xoá bảng - cột, đổi kiểu — AI **chỉ đưa lệnh**, người dùng tự chạy (`DB-RO-03`, `DB-RO-04`) |
| Xoá dữ liệu thật hàng loạt | Seed lại, xoá > ~20 dòng — đưa SQL, người dùng tự chạy (`DB-RO-07`) |
| Yêu cầu UI mâu thuẫn | Vừa "full width" vừa "không giãn chữ" |

**Mẫu câu hỏi chuẩn:**

```text
Mình cần chốt: <câu hỏi ngắn>
A. <phương án 1>  ← mặc định mình đề xuất
B. <phương án 2>
C. <phương án 3>
Nếu bạn không có ý kiến, mình làm A.
```

### 0.5. Cơ chế áp dụng tự động

Tài liệu này không có tác dụng nếu agent không đọc. Cơ chế bắt buộc:

| Tầng | File | Cách hoạt động |
|---|---|---|
| Nạp tự động | `AGENTS.md` (gốc repo) | OpenCode đọc mỗi phiên → chứa luật bất biến + bảng định tuyến |
| Hợp đồng task | `docs/use-cases/UC-*.md` | Đọc **một** UC của đúng task trước khi code (§17) |
| Nguồn chi tiết | `docs/YEU_CAU_KY_THUAT.md` | Agent đọc đúng chương theo bảng định tuyến |
| Bản đọc | `docs/BO_QUY_TAC_AI.xlsx` | Workbook gộp **cả 2 nguồn** + 4 sheet use case: dùng cho người lọc, theo dõi, in |

Bảng định tuyến trong `AGENTS.md`:

| Tác vụ | Chương phải đọc |
|---|---|
| Code một chức năng | UC tương ứng trong `docs/use-cases/` (§17) + quy tắc theo lớp |
| API backend | §2, §5.1, §6, §7 |
| Giao diện | §5.2, §8 (nhất là §8.14), §9 |
| Module mới | §10 |
| Schema DB | §7.5, §7.6 |
| Auth / quyền | §7.8, §12.2 |
| Review | §12.9, §14 |

**Thứ tự hiệu lực khi mâu thuẫn:**

1. `AGENTS.md` — quy trình (bắt buộc đọc, bắt buộc hỏi, bắt buộc không bịa).
2. UC của task (`docs/use-cases/`) — hợp đồng cụ thể: trường, mã lỗi, file, nghiệm thu.
3. Tài liệu này — chi tiết kỹ thuật dùng chung.
4. Code hiện tại — nếu code khác tài liệu, code là hiện trạng, tài liệu là đích; **báo lại chỗ lệch**, không tự sửa lan man. Chỗ lệch của từng chức năng đã ghi sẵn ở §11 của UC.

Khi sửa tài liệu này, phải xuất lại `.xlsx` (gộp cả `AGENTS.md`):

```bash
python tools/md_to_xlsx.py docs/YEU_CAU_KY_THUAT.md AGENTS.md -o docs/BO_QUY_TAC_AI.xlsx
```

Cấu trúc workbook:

| Sheet | Nội dung |
|---|---|
| Tổng quan | Nguồn, thống kê, mục lục |
| Quy tắc | Toàn bộ quy tắc có mã, gộp mọi nguồn, lọc theo `Mức` |
| AGENTS - luật luôn nạp | Toàn bộ `AGENTS.md` dạng bảng phẳng (chương/mục/nội dung/mức) |
| Nợ kỹ thuật | P0 → P3, tô màu theo ưu tiên |
| Checklist | Các mục tick được |
| Danh mục UC | 1 dòng/UC: ID, actor, API, màn hình, trạng thái |
| Luồng | Mọi bước A/B/E của mọi UC, lọc theo `Loại` |
| Hợp đồng dữ liệu | Trường vào/ra của mọi UC: kiểu, bắt buộc, ràng buộc |
| Truy vết | UC → API → bảng DB → chuỗi file BE/FE → quy tắc |
| Mỗi chương 1 sheet | Mirror đầy đủ bảng của tài liệu |

---

## 1. Kiến trúc hiện tại (as-is)

### 1.1. Backend

```
backend/
├─ server.js                 # khởi tạo express, mount route, listen
├─ package.json              # CommonJS, express 5, pg, jwt, bcryptjs, multer
└─ src/
   ├─ config/
   │  └─ db.js               # pg Pool, export { query, connect }
   ├─ routes/
   │  ├─ san/*Routes.js          # /api/*
   │  └─ khachsan/*Routes.js     # /api/*
   ├─ controllers/
   │  ├─ san/*Controller.js      # nhận req, gọi service, trả res
   │  └─ khachsan/*Controller.js
   ├─ services/
   │  ├─ san/*Service.js         # nghiệp vụ, sinh mã, kiểm tra tồn tại
   │  └─ khachsan/*Service.js
   └─ models/
      ├─ san/*Model.js           # SQL thuần qua pg
      └─ khachsan/*Model.js
```

**Đặc điểm thực tế:**

| Điểm | Hiện trạng |
|---|---|
| Module hóa | Chia 2 nhóm `san` (quản trị sàn) và `khachsan` (tenant khách sạn) |
| Phân lớp | 4 lớp rõ: route → controller → service → model |
| DB access | `pg` + SQL thuần, không ORM |
| Response | GET trả mảng thô; POST/PUT/DELETE trả `{ message, data }` |
| Auth | JWT ký trong `authService`, **chưa có middleware bảo vệ route** |
| Validate | Chưa có lớp validate; controller dùng trực tiếp `req.body` |
| Error | Mỗi controller tự `try/catch`, trả `{ message }` |
| Khóa chính | Mã nghiệp vụ dạng chuỗi (`TH_Ma`, `PHONG_Ma`, `KS_Ma`) |

### 1.2. Frontend

```
frontend/
├─ vite.config.js
├─ tailwind.config.js        # design token
├─ eslint.config.js
└─ src/
   ├─ main.jsx               # mount + BrowserRouter
   ├─ App.jsx                # AuthProvider + AppRoutes
   ├─ config/
   │  └─ axiosClient.js      # instance axios + interceptor token/401
   ├─ services/
   │  ├─ san/*Service.js
   │  └─ khachsan/*Service.js
   ├─ hooks/
   │  └─ use*.js             # gom logic tải dữ liệu + state
   ├─ contexts/
   │  └─ AuthContext.jsx
   ├─ routes/
   │  ├─ AppRoutes.jsx
   │  ├─ AdminRoutes.jsx / HotelRoutes.jsx / AuthRoutes.jsx
   │  └─ ProtectedRoute.jsx
   ├─ layouts/
   │  ├─ DashboardLayout.jsx
   │  ├─ AdminBookingLayout.jsx
   │  └─ Sidebar.jsx / Header.jsx
   ├─ components/
   │  ├─ common/             # dùng chung toàn hệ thống
   │  ├─ san/                # riêng nhánh sàn
   │  └─ hotel/              # riêng nhánh khách sạn
   └─ pages/
      ├─ admin/*.jsx
      ├─ hotel/*.jsx
      ├─ auth/**/*.jsx
      └─ Home.jsx / NotFound.jsx
```

**Luồng dữ liệu thực tế:**

```mermaid
flowchart LR
  P[pages/*.jsx] --> H[hooks / contexts]
  P --> S[services/*.js]
  H --> S
  S --> A[axiosClient]
  A -->|HTTP JSON| R[routes/*.js]
  R --> C[controllers/*.js]
  C --> SV[services/*.js]
  SV --> M[models/*.js]
  M --> DB[(PostgreSQL)]
```

### 1.3. Điểm mạnh cần giữ

- Phân lớp 4 tầng rõ ràng, dễ trace một chức năng.
- Tách `san` / `khachsan` theo actor → dễ mở rộng thêm nhánh mới.
- Service đã chứa nghiệp vụ thật (sinh mã, kiểm tra tồn tại) → controller mỏng.
- Model chỉ có SQL → dễ test và dễ tối ưu.
- Frontend đã tách `services` khỏi component → đổi API chỉ sửa 1 chỗ.
- Có bộ component dùng chung (`CrudToolbar`, `CrudDataTable`, `CrudDrawer`, `ToastNotification`).

### 1.4. Điểm yếu phải sửa (chi tiết ở §13)

| # | Vấn đề | Mức |
|---|---|---|
| 1 | `authService` log **mật khẩu thô** ra console | Nghiêm trọng |
| 2 | Không có middleware xác thực → mọi API đang mở | Nghiêm trọng |
| 3 | `role: 'admin'` hard-code cho mọi tài khoản sàn | Cao |
| 4 | `axiosClient` hard-code URL API, không đọc `VITE_API_URL` | Cao |
| 5 | Không có lớp validate; tin `req.body` | Cao |
| 6 | Response không thống nhất (mảng thô vs `{message,data}`) | Trung bình |
| 7 | Trộn key `TH_Ma` và `th_ma` trong cùng luồng | Trung bình |
| 8 | Tên file lệch chuẩn (`DiaChiModel.js`, `trangLichTrinhController.js`, `nganhangCRUD.jsx`) | Thấp |
| 9 | Service frontend lúc named export, lúc default export | Thấp |
| 10 | `console.log` rải rác ở backend | Trung bình |
| 11 | `DashboardLayout` giới hạn `max-w-7xl` (1280px) → lãng phí nửa màn hình 27"/29" | Trung bình |

---

## 2. Kiến trúc đích (to-be)

Giữ nguyên framework, chỉ **chuẩn hóa** và **bổ sung lớp còn thiếu**.

### 2.1. Backend sau chuẩn hóa

```
backend/src/
├─ config/
│  ├─ db.js
│  └─ env.js               # đọc + validate biến môi trường (mới)
├─ middlewares/            # (mới)
│  ├─ auth.js              # verifyToken, requireRole
│  ├─ validate.js          # validate(schema)
│  ├─ upload.js            # multer cấu hình dùng chung
│  └─ errorHandler.js      # bắt lỗi tập trung
├─ validators/             # (mới) schema đầu vào theo module
│  └─ san/tinhValidator.js
├─ routes/
├─ controllers/
├─ services/
├─ models/
└─ shared/                 # (mới)
   ├─ errors/
   │  ├─ AppError.js
   │  └─ codes.js
   ├─ http/
   │  └─ respond.js        # ok(), created(), fail()
   └─ utils/
      ├─ codeGenerator.js  # sinh mã tuần tự an toàn
      └─ paging.js         # parse page/pageSize
```

**Không đổi:** CommonJS, `pg`, tên thư mục `san`/`khachsan`, tên lớp `*Model/*Service/*Controller/*Routes`.

### 2.2. Frontend sau chuẩn hóa

```
frontend/src/
├─ config/
│  ├─ axiosClient.js
│  └─ http.js              # unwrap(), toApiError()
├─ services/               # chỉ HTTP, không React
├─ hooks/                  # state + gọi service
├─ contexts/               # state toàn cục (auth)
├─ components/
│  ├─ common/              # dùng chung: Crud*, Toast, Modal, EmptyState
│  ├─ san/
│  └─ hotel/
├─ pages/                  # lắp ghép hook + component
├─ routes/                 # khai báo route + guard
└─ layouts/                # khung trang
```

**Không đổi:** Vite, React 19, React Router, Tailwind, axios.

### 2.3. Nguyên tắc kiến trúc (MUST)

| Mã | Nguyên tắc |
|---|---|
| ARCH-01 | Backend giữ 4 lớp; **cấm** nhảy lớp (route gọi thẳng model). |
| ARCH-02 | Frontend giữ 5 tầng: page → hook → service → axios → API. |
| ARCH-03 | Component **không** gọi axios; service **không** dùng React. |
| ARCH-04 | Module mới phải đủ **bộ file chuẩn ở §10.1**: 6 file backend + 1 dòng mount trong `server.js`; 3–4 file frontend + route + menu. Chỉ §10.1 được định nghĩa số lượng, nơi khác trỏ về đây. |
| ARCH-05 | Logic nghiệp vụ chỉ nằm ở `service` (BE) và `hook` (FE), không nằm ở controller/component. |
| ARCH-06 | SQL chỉ nằm ở `model`; không có chuỗi SQL nào trong controller/service. |
| ARCH-07 | Cấu hình (port, secret, URL) chỉ đọc từ env, không hard-code. |
| ARCH-08 | Thay đổi schema DB phải đi kèm file SQL trong `db/migrations/`. |
| ARCH-09 | Không thêm thư viện mới khi chưa được duyệt (§12.8). |
| ARCH-10 | Mọi thay đổi phải giữ hệ thống chạy được: `npm run dev` không lỗi. |

---

## 3. Bản đồ phụ thuộc & quy tắc import

### 3.1. Backend — được phép gọi

| Từ | Được gọi | Bị cấm |
|---|---|---|
| `routes/*` | `controllers`, `middlewares` | `models`, `config/db`, `pg` |
| `controllers/*` | `services`, `shared/http`, `shared/errors` | `models`, `config/db`, `pg` |
| `services/*` | `models`, `shared/*`, service cùng domain | `express`, `req`, `res` |
| `models/*` | `config/db` | `services`, `controllers`, `express` |
| `middlewares/*` | `shared/errors`, `config/env` | `models`, `services` |
| `shared/*` | chỉ thư viện chuẩn | bất kỳ lớp nghiệp vụ |

```mermaid
flowchart TD
  R[routes] --> C[controllers]
  C --> S[services]
  S --> M[models]
  M --> DB[(db.js)]
  C --> SH[shared]
  S --> SH
  R --> MW[middlewares]
  MW --> SH
```

### 3.2. Frontend — được phép gọi

| Từ | Được gọi | Bị cấm |
|---|---|---|
| `pages/*` | `hooks`, `components`, `contexts`, `layouts` | `axiosClient`, `services` trực tiếp |
| `hooks/*` | `services`, React hooks | JSX |
| `services/*` | `config/axiosClient`, `config/http` | React, `pages`, `components` |
| `components/*` | `components/common`, utils | `services`, `axiosClient` |
| `contexts/*` | `services` | `pages` |
| `routes/*` | `pages`, `layouts`, `ProtectedRoute` | `services` |
| `layouts/*` | `components`, `contexts` | `services` |

> **Ngoại lệ duy nhất:** `AuthContext` được gọi `services/authService` vì đó là nơi duy nhất giữ token.

### 3.3. Quy tắc import (MUST)

| Mã | Quy tắc |
|---|---|
| IMP-01 | Backend dùng `require` + `module.exports` (CommonJS). Không trộn `import`. |
| IMP-02 | Frontend dùng `import` + `export` (ESM). Không dùng `require`. |
| IMP-03 | Import theo thứ tự: thư viện → nội bộ tuyệt đối → tương đối → style. |
| IMP-04 | Không import vòng (A→B→A). Nếu cần, tách phần dùng chung ra `shared/`. |
| IMP-05 | Không import sâu quá 3 cấp (`../../../`). Quá 3 cấp ⇒ sai cấu trúc. |
| IMP-06 | Không import cả thư mục (`import x from '../components'`); chỉ import file cụ thể. |
| IMP-07 | Không dùng đường dẫn tuyệt đối tự chế nếu chưa cấu hình alias trong Vite. |

---

## 4. Đặt tên & vị trí file

### 4.1. Backend

| Loại | Mẫu | Ví dụ đúng | Ví dụ sai |
|---|---|---|---|
| Model | `<domain>Model.js` | `tinhModel.js` | `DiaChiModel.js` |
| Service | `<domain>Service.js` | `phongService.js` | `Phong_Service.js` |
| Controller | `<domain>Controller.js` | `tinhController.js` | `trangLichTrinhController.js` |
| Routes | `<domain>Routes.js` | `tinhRoutes.js` | `routeTinh.js` |
| Validator | `<domain>Validator.js` | `tinhValidator.js` | `validateTinh.js` |
| Middleware | `<vai trò>.js` | `auth.js` | `AuthMiddleware.js` |
| Shared | `<mục đích>.js` | `codeGenerator.js` | `utils.js` |

Quy tắc:

- `domain` viết **lowerCamel**, không dấu, không gạch: `maGiamGiaSan`, `tienNghiPhong`.
- Hậu tố lớp viết **PascalCase**: `Model`, `Service`, `Controller`, `Routes`.
- Không đặt tên chung chung: `utils.js`, `common.js`, `helper.js`, `index.js` (trừ barrel có chủ đích).
- Tên biến/hàm: **camelCase**, tiếng Anh: `getAll`, `getById`, `create`, `update`, `delete`, `findByEmail`.
- Hằng số: `UPPER_SNAKE`: `MAX_PAGE_SIZE`, `TOKEN_TTL`.
- Class: `PascalCase`: `AppError`.
- Không viết tắt khó hiểu: `ds`, `tt`, `xl` → cấm.

### 4.2. Frontend

| Loại | Mẫu | Ví dụ đúng | Ví dụ sai |
|---|---|---|---|
| Service | `<domain>Service.js` | `tinhService.js` | `tinhApi.js` |
| Hook | `use<Domain><Action>.js` | `usePhongGia.js` | `phongGia.js` |
| Context | `<Tên>Context.jsx` | `AuthContext.jsx` | `auth.jsx` |
| Page | `<Tên>Page.jsx` hoặc `<Tên>CRUD.jsx` | `TinhXaCRUD.jsx` | `nganhangCRUD.jsx` |
| Component | `PascalCase.jsx` | `CrudDataTable.jsx` | `crud-table.jsx` |
| Layout | `<Tên>Layout.jsx` | `DashboardLayout.jsx` | `layout.jsx` |
| Hằng số | `constants.js` | — | `config.js` (mơ hồ) |

Quy tắc bổ sung:

- Một file **một** export chính (component/hàm). Export phụ phải có lý do.
- Service frontend **luôn** named export: `export const tinhService = {...}`.
- Không đặt tên file theo tiếng Việt không dấu kiểu `nganhangCRUD`; dùng `NganHangCRUD`.
- File đã tồn tại sai chuẩn: **không đổi tên hàng loạt**; chỉ đổi khi có task chạm vào file đó, và cập nhật toàn bộ import liên quan.

### 4.3. Cấu trúc thư mục module

Module thuộc cùng một actor thì nằm cùng thư mục actor:

```
backend/src/models/san/tinhModel.js
backend/src/services/san/tinhService.js
backend/src/controllers/san/tinhController.js
backend/src/routes/san/tinhRoutes.js
frontend/src/services/san/tinhService.js
frontend/src/pages/admin/TinhXaCRUD.jsx
```

- Thêm **actor mới** (ví dụ `khachhang`, `huongdanvien`) ⇒ tạo cặp thư mục `san`-song-song ở cả 4 lớp.
- Thêm **entity mới** trong actor hiện có ⇒ thêm 4 file vào thư mục hiện có, không tạo thư mục mới.

### 4.4. Quy tắc đặt tên DB

| Đối tượng | Quy tắc |
|---|---|
| Bảng hiện có | Giữ nguyên (`TINH`, `PHONG`, `KHACH_SAN`), **cấm** đổi tên. |
| Cột hiện có | Giữ nguyên (`TH_Ma`, `PHONG_Ten`). |
| Bảng/cột mới | `snake_case` đầy đủ: `dat_tour`, `dat_tour_id`. |
| Khóa chính | Giữ mã nghiệp vụ dạng chuỗi; không tự đổi sang UUID. |
| Khóa ngoại | `<bảng>_ma` hoặc `<bảng>_id` theo bảng đích. |

> Lý do: PostgreSQL hạ chữ hoa thành chữ thường khi không quote. Vì vậy trong JS **luôn** dùng key lowercase (`th_ma`), không dùng `TH_Ma`. Xem §6.4.

## 5. Trách nhiệm từng lớp

### 5.1. Backend

| Lớp | Trách nhiệm duy nhất | Được làm | KHÔNG được làm | Độ dài |
|---|---|---|---|---|
| `Routes` | Khai báo đường dẫn + nối middleware | `router.get/post/put/delete`, gắn `verifyToken`, `validate` | Viết `if`, gọi service, tính toán | ≤ 30 dòng |
| `Controller` | Dịch HTTP ↔ nghiệp vụ | đọc `req.params/query/body`, gọi service, chọn status code, gọi `respond()` | SQL, `bcrypt`, `jwt`, business rule | ≤ 60 dòng/file |
| `Service` | Toàn bộ nghiệp vụ | kiểm tra tồn tại, sinh mã, tính tiền, gọi nhiều model, transaction | `req`, `res`, `express`, SQL thô | ≤ 150 dòng/file |
| `Model` | Truy cập dữ liệu | câu SQL, map row, `db.query` | `throw` lỗi nghiệp vụ, format HTTP | ≤ 120 dòng/file |
| `Validator` | Kiểm tra đầu vào | schema, kiểm tra kiểu/độ dài/bắt buộc | truy vấn DB | ≤ 80 dòng |
| `Middleware` | Cắt ngang | xác thực, phân quyền, upload, bắt lỗi | nghiệp vụ riêng của module | ≤ 80 dòng |
| `Shared` | Tiện ích thuần | `AppError`, `respond`, sinh mã, phân trang | phụ thuộc module | ≤ 100 dòng |

**Quy tắc vàng:** nếu một hàm cần cả `req` và câu SQL → đang sai lớp.

### 5.2. Frontend

| Lớp | Trách nhiệm duy nhất | Được làm | KHÔNG được làm | Độ dài |
|---|---|---|---|---|
| `Routes` | Khai báo đường dẫn + guard | `<Route>`, `<ProtectedRoute>` | JSX nghiệp vụ, gọi API | ≤ 80 dòng |
| `Layout` | Khung trang | sidebar, header, `<Outlet/>` | gọi API, xử lý form | ≤ 200 dòng |
| `Page` | Lắp ghép màn hình | dùng hook, render component, điều phối modal/drawer | axios, JSX quá phức tạp | ≤ 300 dòng |
| `Hook` | State + side effect | `useState`, `useEffect`, gọi service, `useCallback` | JSX, style | ≤ 120 dòng |
| `Service` | Gọi HTTP | `axiosClient.get/post/...`, map response | React, `setState`, JSX | ≤ 60 dòng |
| `Context` | State toàn cục | auth, theme, thông báo | nghiệp vụ riêng lẻ | ≤ 120 dòng |
| `Component` | Hiển thị + tương tác | props → UI, callback | gọi API, đọc localStorage, business rule | ≤ 150 dòng |
| `axiosClient` | Cấu hình HTTP | baseURL, timeout, interceptor | logic nghiệp vụ | ≤ 80 dòng |

### 5.3. Ví dụ phân vai (dựa trên code hiện tại)

| Việc | Đặt ở đâu | Không đặt ở |
|---|---|---|
| Sinh mã `TINH01` | `tinhService.create` | `tinhController`, `TinhXaCRUD.jsx` |
| Câu `SELECT * FROM TINH` | `tinhModel.getAll` | `tinhService`, `tinhController` |
| `res.status(201)` | `tinhController.create` | `tinhService` |
| `localStorage.setItem('token')` | `AuthContext` | `tinhService.js` |
| `useState` danh sách tỉnh | `TinhXaCRUD.jsx` hoặc hook riêng | `tinhService.js` |
| Nút "Thêm tỉnh" | `TinhXaCRUD.jsx` | `tinhService.js` |
| Format ngày `vi-VN` | `shared/utils/format.js` | trong JSX rải rác |

---

## 6. Hợp đồng dữ liệu giữa các lớp

### 6.1. Vòng đời một request

```mermaid
sequenceDiagram
  participant P as Page
  participant S as FE Service
  participant A as axiosClient
  participant R as BE Route
  participant C as Controller
  participant SV as Service
  participant M as Model
  participant DB as PostgreSQL

  P->>S: tinhService.create(payload)
  S->>A: POST /api/tinh
  A->>R: HTTP + JSON
  R->>R: verifyToken → validate
  R->>C: create(req,res)
  C->>SV: create(payload)
  SV->>M: insert(data)
  M->>DB: INSERT ... RETURNING *
  DB-->>M: row
  M-->>SV: row
  SV-->>C: object
  C-->>A: 201 {data, message}
  A-->>S: body
  S-->>P: payload đã bóc vỏ
  P->>P: setState + toast
```

### 6.2. Hợp đồng thành công (chuẩn cho endpoint mới)

```json
{
  "data": { "th_ma": "TINH06", "th_ten": "Đà Nẵng" },
  "message": "Thêm tỉnh thành công"
}
```

Danh sách:

```json
{
  "data": [ { "th_ma": "TINH01" } ],
  "meta": { "page": 1, "pageSize": 20, "total": 42, "totalPages": 3 }
}
```

Quy tắc:

| Mã | Quy tắc |
|---|---|
| DATA-01 | `data` luôn tồn tại; danh sách rỗng trả `[]`, không trả `null`. |
| DATA-02 | `message` là chuỗi tiếng Việt hiển thị được cho người dùng cuối. |
| DATA-03 | `meta` chỉ có khi phân trang hoặc cần thông tin phụ. |
| DATA-04 | Mã lỗi machine-readable đặt ở `code` (§6.3), không nhét vào `message`. |
| DATA-05 | Số tiền trả về dạng chuỗi thập phân (`"125000.00"`), không dùng float. |
| DATA-06 | Ngày giờ trả ISO-8601 UTC; FE tự format theo `vi-VN`. |

**Chuyển đổi:** endpoint cũ đang trả mảng thô vẫn chấp nhận được. Khi có task chạm module đó, chuẩn hóa module đó sang `{data}` và cập nhật service FE tương ứng. Không sửa toàn bộ một lần.

### 6.3. Hợp đồng lỗi

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Tên tỉnh không được để trống",
  "errors": [{ "field": "th_ten", "message": "Bắt buộc nhập" }]
}
```

| Code | HTTP | Dùng khi |
|---|---|---|
| `VALIDATION_ERROR` | 422 | Dữ liệu sai định dạng/thiếu trường |
| `UNAUTHORIZED` | 401 | Thiếu/sai/hết hạn token |
| `FORBIDDEN` | 403 | Đủ danh tính, thiếu quyền |
| `NOT_FOUND` | 404 | Không tìm thấy bản ghi |
| `CONFLICT` | 409 | Trùng mã, vi phạm khóa ngoại |
| `DUPLICATE_RESOURCE` | 409 | Trùng email/mã |
| `RATE_LIMITED` | 429 | Vượt giới hạn |
| `INTERNAL_ERROR` | 500 | Lỗi không lường trước |
| `FK_CONSTRAINT` | 409 | Xóa bản ghi đang được tham chiếu |
| `INVALID_FILE` | 422 | File sai loại/quá lớn |
| `PAYMENT_FAILED` | 402 | Thanh toán thất bại |

Quy tắc:

- `message` phục vụ người dùng; `code` phục vụ code FE.
- Không trả `error.message` thô của PostgreSQL (lộ tên bảng/cột).
- 5xx: message chung "Đã có lỗi xảy ra, vui lòng thử lại"; chi tiết chỉ ghi log.

### 6.4. Quy tắc "một tên, một kiểu" (quan trọng)

PostgreSQL trả về key **lowercase** (`th_ma`), nhưng payload FE hiện gửi **PascalCase** (`TH_Ma`). Đây là nguồn lỗi phổ biến.

**Quy tắc MUST:**

1. Model đọc row bằng key **lowercase** (`row.th_ma`).
2. Service nhận DTO đầu vào theo đúng key mà controller chuyển xuống; **một module chỉ dùng một kiểu**.
3. Nếu cần chuyển đổi, viết hàm map **tường minh** ở service:

```js
/** @param {{TH_Ma:string, TH_Ten:string, TH_GPS?:string}} input */
function toInsertData(input) {
  return {
    th_ma: input.TH_Ma,
    th_ten: input.TH_Ten,
    th_gps: input.TH_GPS ?? null,
  };
}
```

4. **Cấm** trong cùng một file vừa đọc `item.TH_Ma` vừa đọc `item.th_ma` để "chống lỗi".
5. Code cũ đang làm vậy (ví dụ `tinhService.js`) → sửa khi có task chạm file.

### 6.5. Phân trang

- Query: `?page=1&pageSize=20`; `pageSize` mặc định 20, tối đa 100.
- Model nhận `limit`, `offset`; không nhận chuỗi SQL.
- Response có `meta` như §6.2.
- Không phân trang cho bảng tra cứu nhỏ (< 200 dòng) — nhưng **vẫn** phải có `LIMIT` cứng (ví dụ 1000).

### 6.6. Hợp đồng phía Frontend

```js
// src/config/http.js
export const unwrap = (response) => response?.data?.data ?? response?.data;

export const toApiError = (error) => ({
  status: error?.response?.status ?? 0,
  code: error?.response?.data?.code ?? 'NETWORK_ERROR',
  message: error?.response?.data?.message ?? 'Không kết nối được máy chủ',
  errors: error?.response?.data?.errors ?? [],
});
```

Quy tắc:

| Mã | Quy tắc |
|---|---|
| FE-DATA-01 | Service trả **payload đã bóc vỏ**, không trả `AxiosResponse`. |
| FE-DATA-02 | Hook/page không truy cập `res.data` lần thứ hai. |
| FE-DATA-03 | Lỗi trong page dùng `toApiError(err).message`, không đọc `err.response` trực tiếp. |
| FE-DATA-04 | Không `console.log` response ở production. |

---

## 7. Quy tắc Backend

### 7.1. Routes

```js
// src/routes/san/tinhRoutes.js
const express = require('express');
const TinhController = require('../../controllers/san/tinhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { validateTinhCreate, validateTinhUpdate } = require('../../validators/san/tinhValidator');

const router = express.Router();

router.get('/', TinhController.getAll);
router.get('/:id', TinhController.getById);
router.post('/', verifyToken, requireRole('admin'), validate(validateTinhCreate), TinhController.create);
router.put('/:id', verifyToken, requireRole('admin'), validate(validateTinhUpdate), TinhController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TinhController.delete);

module.exports = router;
```

| Mã | Quy tắc |
|---|---|
| BE-RT-01 | Route chỉ khai báo + nối middleware; không logic. |
| BE-RT-02 | Thứ tự middleware: `verifyToken → requireRole → validate(controller)`. |
| BE-RT-03 | Path số nhiều, kebab-case: `/api/trang-thai-don`. |
| BE-RT-04 | Không đặt động từ trong path (`/getTinh`); dùng method HTTP. |
| BE-RT-05 | Route con đặt dưới `/:id`; không lồng quá 2 cấp. |
| BE-RT-06 | Mount route trong `server.js` theo nhóm, có comment nhóm. |
| BE-RT-07 | Endpoint mới phải được thêm vào `server.js` cùng PR. |

### 7.2. Controllers

```js
// src/controllers/san/tinhController.js
const TinhService = require('../../services/san/tinhService');
const { ok, created } = require('../../shared/http/respond');

const TinhController = {
  getAll: async (req, res, next) => {
    try {
      const data = await TinhService.getAll(req.query);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TinhService.create(req.body);
      return created(res, data, 'Thêm tỉnh thành công');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TinhController;
```

| Mã | Quy tắc |
|---|---|
| BE-CT-01 | Controller chỉ đọc input, gọi service, trả response. |
| BE-CT-02 | Mọi hàm `async` phải `try/catch` và `next(error)`. |
| BE-CT-03 | Không `res.json` trực tiếp; dùng `ok/created` để thống nhất format; lỗi đi qua `next(error)`. |
| BE-CT-04 | Không map lỗi PostgreSQL thủ công trong controller; để `errorHandler`. |
| BE-CT-05 | Không trả `error.message` thô. |
| BE-CT-06 | Mỗi controller export object `{ getAll, getById, create, update, delete, ... }`. |
| BE-CT-07 | Hàm bổ sung đặt tên động từ: `approveRoom`, `bulkUpdatePrice`. |

### 7.3. Services

```js
// src/services/san/tinhService.js
const TinhModel = require('../../models/san/tinhModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCode } = require('../../shared/utils/codeGenerator');

const TinhService = {
  getAll: async () => TinhModel.getAll(),

  getById: async (id) => {
    const item = await TinhModel.getById(id);
    if (!item) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tỉnh');
    return item;
  },

  create: async (payload) => {
    const ma = payload.th_ma || await nextCode('TINH', 'tinh', 'th_ma', 2);
    const existing = await TinhModel.getById(ma);
    if (existing) throw new AppError('DUPLICATE_RESOURCE', 409, 'Mã tỉnh đã tồn tại');
    return TinhModel.insert({ ...payload, th_ma: ma });
  },

  update: async (id, payload) => {
    await TinhService.getById(id); // ném NOT_FOUND nếu không có
    return TinhModel.update(id, payload);
  },

  delete: async (id) => {
    await TinhService.getById(id);
    try {
      return await TinhModel.remove(id);
    } catch (error) {
      if (error.code === '23503') {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì đang có xã trực thuộc');
      }
      throw error;
    }
  },
};

module.exports = TinhService;
```

| Mã | Quy tắc |
|---|---|
| BE-SV-01 | Service là nơi duy nhất chứa nghiệp vụ. |
| BE-SV-02 | Không nhận `req/res`; nhận DTO thuần. |
| BE-SV-03 | Kiểm tra tồn tại trước khi update/delete. |
| BE-SV-04 | Ném `AppError` với code chuẩn; không ném `new Error('...')` cho lỗi nghiệp vụ. |
| BE-SV-05 | Map lỗi PostgreSQL theo `error.code` (`23503` FK, `23505` unique, `23514` check). |
| BE-SV-06 | Ghi nhiều bảng ⇒ dùng transaction (§7.6). |
| BE-SV-07 | Không gọi HTTP/axios từ service backend. |
| BE-SV-08 | Không trả row thô nếu có dữ liệu nhạy cảm (hash mật khẩu). |

### 7.4. Models

```js
// src/models/san/tinhModel.js
const db = require('../../config/db');

const TinhModel = {
  getAll: async () => {
    const { rows } = await db.query(
      'SELECT th_ma, th_ten, th_gps FROM tinh ORDER BY th_ma ASC LIMIT 1000'
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(
      'SELECT th_ma, th_ten, th_gps FROM tinh WHERE th_ma = $1',
      [id]
    );
    return rows[0];
  },

  insert: async (data) => {
    const { rows } = await db.query(
      `INSERT INTO tinh (th_ma, th_ten, th_gps)
       VALUES ($1, $2, $3) RETURNING th_ma, th_ten, th_gps`,
      [data.th_ma, data.th_ten, data.th_gps]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE tinh SET th_ten = $1, th_gps = $2
       WHERE th_ma = $3 RETURNING th_ma, th_ten, th_gps`,
      [data.th_ten, data.th_gps, id]
    );
    return rows[0];
  },

  remove: async (id) => {
    const { rows } = await db.query('DELETE FROM tinh WHERE th_ma = $1 RETURNING th_ma', [id]);
    return rows[0];
  },
};

module.exports = TinhModel;
```

| Mã | Quy tắc |
|---|---|
| BE-MD-01 | Model chỉ chứa SQL + map row; không `throw` lỗi nghiệp vụ. |
| BE-MD-02 | Chỉ dùng parameterized query (`$1`). Cấm nối chuỗi. |
| BE-MD-03 | Liệt kê cột cụ thể; cấm `SELECT *` (trừ bảng cấu hình nhỏ). |
| BE-MD-04 | Danh sách phải có `ORDER BY` ổn định + `LIMIT`. |
| BE-MD-05 | Tên hàm chuẩn: `getAll`, `getById`, `insert`, `update`, `remove`, `findByX`. |
| BE-MD-06 | Trả `rows` / `rows[0]`; không trả object `Result` của pg. |
| BE-MD-07 | Truy vấn > 100ms phải có index hoặc `EXPLAIN` trong PR. |
| BE-MD-08 | Không gọi nhiều query trong vòng lặp (N+1); dùng `WHERE x = ANY($1)`. |

### 7.5. SQL & DB

| Mã | Quy tắc |
|---|---|
| BE-SQL-01 | Mọi thay đổi schema có file trong `db/migrations/`, đánh số tăng dần. |
| BE-SQL-02 | Không sửa migration đã chạy; sửa bằng migration mới. |
| BE-SQL-03 | Tên bảng/cột giữ nguyên hiện trạng; bảng mới dùng `snake_case`. |
| BE-SQL-04 | Mọi FK phải có index. |
| BE-SQL-05 | Cột tiền dùng `numeric(15,2)`; không `float`. |
| BE-SQL-06 | Thời gian dùng `timestamptz`, mặc định `now()`. |
| BE-SQL-07 | Soft delete (nếu thêm) dùng `deleted_at`; query mặc định lọc `IS NULL`. |
| BE-SQL-08 | Không dùng `SELECT *` trong JOIN lớn; đặt alias rõ (`t.th_ma AS ma_tinh`). |
| BE-SQL-09 | `ILIKE '%x%'` chỉ trên tập nhỏ; tập lớn dùng full-text index. |
| BE-SQL-10 | Không mở transaction trong lúc chờ I/O ngoài (upload, email). |

**Quyền của AI:** được `SELECT` và được `INSERT`/`UPDATE`/`DELETE` **dữ liệu nghiệp vụ** để tạo/dọn dữ liệu kiểm thử; **cấm DDL** (`CREATE`/`ALTER`/`DROP`/`TRUNCATE`/`GRANT`/`REVOKE`) và cấm đổi `.env`. Đổi cấu trúc → tạo migration rồi đưa lệnh cho người dùng chạy (`DB-RO-01..07`, §0.4-C).

### 7.6. Transaction

Chỉ dùng khi ghi ≥ 2 bảng hoặc cần đọc-khóa-ghi.

```js
async function taoPhongVaGia(payload) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const phong = await PhongModel.insertWithClient(client, payload);
    await GiaPhongModel.insertManyWithClient(client, phong.phong_ma, payload.gia);
    await client.query('COMMIT');
    return phong;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
```

| Mã | Quy tắc |
|---|---|
| BE-TX-01 | `client.release()` trong `finally`, luôn luôn. |
| BE-TX-02 | `ROLLBACK` trước khi ném lỗi. |
| BE-TX-03 | Model MUST nhận thêm tham số `client` với mặc định `db`: `insert(data, client = db)`. |
| BE-TX-04 | Không lồng transaction. |
| BE-TX-05 | Transaction ngắn: không gọi HTTP/email bên trong. |

### 7.7. Validation

Tạo `validators/<actor>/<domain>Validator.js` — **không cần thư viện mới**, viết hàm thuần:

```js
// src/validators/san/tinhValidator.js
const { AppError } = require('../../shared/errors/AppError');

function validateTinhCreate(body) {
  const errors = [];
  if (!body.th_ten || String(body.th_ten).trim().length < 2) {
    errors.push({ field: 'th_ten', message: 'Tên tỉnh phải có ít nhất 2 ký tự' });
  }
  if (body.th_gps && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(body.th_gps)) {
    errors.push({ field: 'th_gps', message: 'GPS phải có dạng "vĩ độ, kinh độ"' });
  }
  if (errors.length) throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
  return {
    th_ten: String(body.th_ten).trim(),
    th_gps: body.th_gps ? String(body.th_gps).trim() : null,
  };
}

module.exports = { validateTinhCreate };
```

| Mã | Quy tắc |
|---|---|
| BE-VL-01 | Mọi input từ client phải qua validate trước khi vào service. |
| BE-VL-02 | Validator trả **dữ liệu đã chuẩn hóa** (trim, ép kiểu), không trả boolean. |
| BE-VL-03 | Thông báo lỗi tiếng Việt, gắn `field`. |
| BE-VL-04 | Không validate bằng niềm tin vào ràng buộc DB là đủ. |
| BE-VL-05 | Không thêm thư viện validate khi chưa duyệt. |

### 7.8. Xác thực & phân quyền

```js
// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const { AppError } = require('../shared/errors/AppError');

function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('UNAUTHORIZED', 401, 'Vui lòng đăng nhập'));
  }
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return next(new AppError('UNAUTHORIZED', 401, 'Phiên đăng nhập đã hết hạn'));
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(new AppError('FORBIDDEN', 403, 'Bạn không có quyền thực hiện'));
    }
    return next();
  };
}

module.exports = { verifyToken, requireRole };
```

| Mã | Quy tắc |
|---|---|
| BE-AUTH-01 | Route ghi dữ liệu MUST có `verifyToken` + `requireRole`. |
| BE-AUTH-02 | Role lấy từ payload JWT, không lấy từ body. |
| BE-AUTH-03 | Role do **endpoint đăng nhập** quyết định (`/auth/admin/login` → `admin`, `/auth/hotel/login` → `hotel`), không lấy từ body; DB chưa có cột role nên không đọc từ bảng người dùng. |
| BE-AUTH-04 | Token TTL ≤ 1 ngày; secret chỉ trong `.env`. |
| BE-AUTH-05 | Mật khẩu hash bằng `bcryptjs` (đang dùng), cost ≥ 10. |
| BE-AUTH-06 | **Cấm tuyệt đối** log mật khẩu, hash, token. |
| BE-AUTH-07 | So sánh mật khẩu luôn qua `bcrypt.compare`. |
| BE-AUTH-08 | Trả cùng một message cho sai email và sai mật khẩu. |
| BE-AUTH-09 | Không trả `hashpass` trong bất kỳ response nào. |
| BE-AUTH-10 | Route admin yêu cầu role `admin`; route khách sạn yêu cầu `hotel` và kiểm tra `ks_ma` thuộc token. |

### 7.9. Upload file

| Mã | Quy tắc |
|---|---|
| BE-UP-01 | Dùng `multer` tập trung ở `middlewares/upload.js`. |
| BE-UP-02 | Giới hạn 5MB/ảnh; chỉ `image/jpeg|png|webp`. |
| BE-UP-03 | Đổi tên file ngẫu nhiên (`crypto.randomUUID()`), giữ phần mở rộng. |
| BE-UP-04 | Lưu ngoài thư mục source; phục vụ qua `/uploads`. |
| BE-UP-05 | Xóa file cũ khi cập nhật ảnh; không để rác. |
| BE-UP-06 | Không tin `originalname` của client. |

### 7.10. Sinh mã tự động

Hiện trạng: service lấy `max + 1` rồi format. Cách này **có race condition** khi 2 request đồng thời.

| Mã | Quy tắc |
|---|---|
| BE-GEN-01 | Sinh mã tập trung ở `shared/utils/codeGenerator.js`, không copy-paste. |
| BE-GEN-02 | Format cố định: `<PREFIX><số padStart>`, ví dụ `TINH01`, `ST00000001`. |
| BE-GEN-03 | Với bảng có sequence sẵn → dùng `nextval`. |
| BE-GEN-04 | Với bảng không có sequence → dùng `SELECT ... FOR UPDATE` hoặc advisory lock trong transaction. |
| BE-GEN-05 | Bắt lỗi `23505` (unique) và retry tối đa 3 lần. |
| BE-GEN-06 | Không sinh mã ở frontend. |

### 7.11. Logging & lỗi

| Mã | Quy tắc |
|---|---|
| BE-LOG-01 | Không `console.log` dữ liệu nghiệp vụ ở production. |
| BE-LOG-02 | Chỉ log lỗi 5xx kèm `method`, `url`, `status`, `message`. |
| BE-LOG-03 | Không log body request của auth, thanh toán, upload. |
| BE-LOG-04 | Error handler tập trung: `app.use(errorHandler)` đặt **sau** tất cả route. |
| BE-LOG-05 | Trả `500 INTERNAL_ERROR` cho lỗi không xác định. |

### 7.12. `server.js`

| Mã | Quy tắc |
|---|---|
| BE-SRV-01 | `server.js` chỉ: đọc env → middleware chung → mount route → error handler → listen. |
| BE-SRV-02 | Middleware chung: `cors`, `express.json({limit:'1mb'})`, static uploads. |
| BE-SRV-03 | Mount route theo nhóm có comment; không để route mồ côi. |
| BE-SRV-04 | Có `GET /health` trả `{status:'ok'}`. |
| BE-SRV-05 | Không log secret/config khi khởi động. |
| BE-SRV-06 | Có xử lý `SIGTERM`: đóng server + pool. |

### 7.13. Giá khách phải trả & phí sàn — `GIA-01..08`

Chốt 15/12/2026. Đây là quy tắc **xuyên suốt** phòng và dịch vụ; hợp đồng chi tiết ở
`docs/use-cases/UC-KH-GIA-01.md`.

| Mã | Quy tắc |
|---|---|
| GIA-01 | `gia_phong.gp_giathue` và `gia_dich_vu.gdv_gia` là **giá khách sạn thực nhận sau khi trả phí sàn**, không phải giá bán. Khách trả = `giá × (1 + phí/100)`; `phí` = `phichieckhausan.pcks_phantram` của **mốc `pcks_thoidiem` mới nhất** theo `ndv_ma` (ngành dịch vụ của phòng / của dịch vụ) + sàn `ST00000002`. |
| GIA-02 | Công thức nằm **một chỗ duy nhất**: `backend/src/shared/utils/giaKhachTra.js`. BE tính, FE chỉ hiển thị. **Cấm** FE tự nhân phí, cấm chép công thức sang file khác. |
| GIA-03 | **Không** làm tròn lên nghìn: giá khách trả giữ tới đồng. Chỉ `Math.round` để bỏ phần lẻ dưới 1 đồng; nhân trong không gian số nguyên `(giá × (100 + phí)) / 100` để không lệch số thực. |
| GIA-04 | Mọi API phục vụ khách trả **giá khách trả**: `gia_tu`, `lichGia[].mucGia[].gia`, `dichVu[].gia`. Không trả kèm giá gốc cho khách. |
| GIA-05 | API phục vụ khách sạn / sàn trả **cả hai** để đối chiếu: `gp_giathue` (khách sạn **thực nhận sau phí sàn**) và `gp_giakhachtra` (khách trả). Dòng "Sàn thu" trong tooltip = `gp_giakhachtra − gp_giathue`. |
| GIA-06 | Ngành chưa cấu hình phí (không có dòng trong `phichieckhausan`) ⇒ phí = 0, giá khách trả **bằng** giá khách sạn thực nhận (không nhân, không làm tròn). |
| GIA-07 | `phichieckhausan` là bảng **lịch sử**: đổi phí chỉ được `INSERT` mốc mới, **cấm** `UPDATE` dòng cũ; phí mới không hồi tố giá đã hiển thị/đã chốt trước đó. |
| GIA-08 | Con số khách trả phải **khớp ở mọi màn**: thẻ phòng ở danh sách, "Giá thấp nhất hôm nay", bảng lịch giá, dòng tạm tính, giá dịch vụ và popup dịch vụ. Lệch một màn là lỗi. |

### 7.14. Thu phí sàn theo hạn trả của đơn — `PHISAN-01..13`

Chốt 16/12/2026. Hợp đồng chi tiết: `docs/use-cases/UC-ADM-PHISAN-01.md`,
`docs/use-cases/UC-KS-PHISAN-01.md`. Bảng `thanhtoan_phisan` (migration
`017_phi_san_thu.sql`), hạn trả trên đơn + một phiếu mở/khách sạn (migration
`018_phi_san_han_tra.sql`), hạn hiệu lực mã QR (migration `020_phi_san_han_qr.sql`).

| Mã | Quy tắc |
|---|---|
| PHISAN-01 | Hạn trả nằm trên **từng đơn**: `hoadonkhachsan.hdks_phisan_han` = ngày khách thanh toán xong đơn (`thanhtoan_hdks.tt_thoidiemtt`) **+ 15 ngày dương lịch**; đơn đã thanh toán mà không có dòng thanh toán thì lấy `hdks_thoidiemlaphd + 15`. Hằng số duy nhất `SO_NGAY_HAN_PHI_SAN` trong `shared/constants/phiSan.js`. |
| PHISAN-02 | Chỉ đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`, `hdks_phisan > 0` và `hdks_ttps_ma IS NULL` mới vào phiếu; mỗi đơn thuộc **đúng một** phiếu. |
| PHISAN-03 | `ttps_sotien = SUM(hdks_phisan)` lấy **snapshot trên đơn**, không tính lại theo `phichieckhausan` hiện tại (`GIA-07`): đổi phí không hồi tố phiếu đã chốt. |
| PHISAN-04 | Mỗi khách sạn tối đa **một phiếu mở** (unique `uq_ttps_ks_mo` trên `ttps_trangthai = 'CHUA_THANH_TOAN'`); phiếu gom **mọi** đơn đã thanh toán chưa thuộc phiếu (kể cả đơn chưa đến hạn). `ttps_han = MIN(hdks_phisan_han)`; `ttps_tungay/denngay` = ngày lập sớm nhất/muộn nhất của các đơn; `ttps_ky` = tháng của `ttps_han` (**chỉ để báo cáo, không còn là khoá**). |
| PHISAN-05 | Lập phiếu là **quét lazy** khi sàn mở `/admin/phi-san` hoặc khách sạn mở `/hotel/phi-san`: lập cho mọi khách sạn có ≥1 đơn **đến hạn** (≤200 khách sạn/lần, mỗi khách sạn một `SAVEPOINT`, lỗi quét chỉ `console.warn`). **Không** thêm `node-cron`. Khách sạn trả sớm bằng `POST /api/phi-san-ks/lap-phieu`; sàn lập ngay bằng `POST /api/phi-san/chot` (không nhận kỳ). |
| PHISAN-06 | Chỉ **sàn gốc** `ST00000002` (`STMDTL_MAC_DINH` — sàn đã dùng để tính `hdks_phisan`) được lập phiếu và xem chi tiết; admin sàn khác nhận `403 FORBIDDEN`, danh sách rỗng + `duoc_thu: false` (không 500). |
| PHISAN-07 | `ttps_noidung = "PT######## KS########"` (≤30 ký tự) và **duy nhất** (`uq_ttps_noidung`); webhook tra phiếu bằng `timMaPhieuThu` rồi đối chiếu `phieu.stmdtl_ma === :stmdtlMa` trên URL. |
| PHISAN-08 | **Trễ chỉ cảnh báo**, không phạt, không chặn bán phòng: phiếu chưa trả có `ttps_han < current_date` ⇒ trả `tre: true`, `so_ngay_tre`, `so_don_tre`; lọc `han=QUA_HAN` / `han=SAP_DEN_HAN` (≤3 ngày) ở cả màn sàn và khách sạn. Phiếu đã trả sau hạn vẫn giữ số ngày trễ để đối soát. |
| PHISAN-09 | Chuyển **thiếu** ⇒ giữ `CHUA_THANH_TOAN` + log `THIEU_TIEN` (không ghi nhận một phần); chuyển **đúng/thừa** ⇒ `DA_THANH_TOAN` (không hoàn lại tự động); trả `200 { success: true }` cho mọi trường hợp đã/không xử lý được để SePay ngừng gửi lại. Chỉ `401` khi chữ ký sai, `500` khi lỗi hệ thống. **Gửi lại cùng giao dịch**: `whl_sepay_id` UNIQUE nên chỉ có một dòng log; nếu lần trước kết thúc ở trạng thái *chưa thu được tiền* (`KHONG_TIM_THAY`, `THIEU_TIEN`, `SAI_TAIKHOAN`, `THIEU_CAU_HINH`, `LOI`…) thì lần gửi sau **xử lý lại trên dòng cũ**, chỉ bỏ qua khi đã `THANH_CONG`/`TRUNG`/`DA_HUY_HOAN_TIEN` (`nenXuLyLai`). **Tài khoản dùng chung**: khi sàn và khách sạn dùng **cùng một tài khoản nhận tiền** (dữ liệu dev: `KS0000001` và `ST00000002` đều là `0798239093`) thì webhook khách sạn `…/sepay/ks/:ksMa/:nhgMa` **cũng** nhận nội dung `PT########`: ghi nhận khi tiền vào đúng `ttps_sotaikhoan` in trên phiếu và đủ `ttps_sotien`, nhờ vậy một webhook phục vụ cả tiền đơn và phí sàn. |
| PHISAN-10 | QR dùng **snapshot** tài khoản mặc định của sàn tại lúc lập phiếu (`ttps_nhg_ma/ttps_sotaikhoan/ttps_chutaikhoan`). Phiếu lập khi sàn chưa cấu hình có các cột này `NULL`; khi sàn cấu hình xong, `chuanBiThanhToan` bù **đúng một lần** rồi QR cố định. |
| PHISAN-11 | Secret webhook lưu theo dòng `(stmdtl_ma, nhg_ma)`, mã hoá AES-256-GCM; không endpoint nào trả lại secret (kể cả bản giải mã). Idempotent theo `webhook_sepay_log.whl_sepay_id` UNIQUE — gửi lại không cộng tiền lần hai. |
| PHISAN-12 | Đơn bị **huỷ/hoàn tiền sau khi khách đã trả** chưa có luồng điều chỉnh: phiếu giữ nguyên số đã chốt, sàn xử lý tay. Cấm tự sửa `ttps_sotien`/`hdks_phisan_han` bằng tay trên CSDL (`DB-RO-01..07`). |
| PHISAN-13 | **Mã QR tất toán chỉ hiện 15 phút** kể từ lần đầu khách sạn mở phiếu: `thanhtoan_phisan.ttps_han_qr = now() + 15 phút` (hằng `SO_PHUT_HAN_QR`), chỉ đặt khi `NULL` — hai tab mở cùng lúc không đẩy hạn hai lần. Hết hạn ⇒ màn khách sạn **ẩn ảnh QR**, trả `qr_url: null` + `qr_het_han: true`, hiện nút **Tạo mã mới** (`POST /api/phi-san-ks/:ttpsMa/ma-moi`) = gia hạn thêm 15 phút, **giữ nguyên** số tiền/nội dung/hạn trả nên tiền chuyển theo mã cũ vẫn khớp. Hạn mã chỉ là lớp giao diện: webhook **vẫn** ghi nhận tiền về muộn (`PHISAN-09`), phiếu đã trả thì không tạo lại mã (`409`). Màn sàn **không** có đồng hồ đếm ngược, vẫn hiện QR để đối soát. |

### 7.15. Đánh giá phòng, dịch vụ, vệ sinh, phục vụ — `DG-01..DG-18`

Chốt 16/12/2026, mở rộng cùng ngày: **4 mục đánh giá** (phòng, dịch vụ, vệ sinh, phục vụ),
**ảnh tối đa 5/nhận xét** và **thời điểm phản hồi** cho cả 4 loại.
Hợp đồng chi tiết: `docs/use-cases/UC-KH-DANHGIA-01.md`, `docs/use-cases/UC-KH-DANHGIA-02.md`,
`docs/use-cases/UC-KS-DANHGIA-02.md`, `docs/use-cases/UC-KS-DANHGIA-01.md`.
Đợt 1 dùng bảng có sẵn `danhgiaphong`, `danhgiadichvuks` (không migration); đợt 2 thêm
`danhgiakhachsan` + 3 bảng ảnh + 2 cột thời điểm phản hồi bằng migration `028`
(`028_tao_bang_danh_gia_khach_san_va_hinhanh.sql`), **chờ người dùng chạy**.

| Mã | Quy tắc |
|---|---|
| DG-01 | Chỉ đánh giá khi đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'` **và** một trong hai điều kiện: (a) **đã trả phòng** — phòng: suất chứa phòng đó đã có `checkin_hdks.cko_luc`; dịch vụ/tiêu chí: **mọi** suất của đơn đã trả (`CI-20`); hoặc (b) **ngày dùng đã qua hẳn** — phòng dùng `MAX(chitiethd_phong.cthd_phong_ngay) < CURRENT_DATE`, dịch vụ dùng `MAX(chitiethd_dvks.cthd_dvks_ngay) < CURRENT_DATE`. Nhờ (a), khách trả phòng sớm trong ngày đánh giá được **ngay hôm đó**. Đơn chưa trả và hôm nay chưa qua ngày ⇒ chưa đánh giá được. Trạng thái `TTD03 Hoàn thành` (`DH-01..DH-06`) dùng **cùng** hai mốc (a)/(b) nhưng **chỉ để hiển thị**: điều kiện đánh giá vẫn kiểm (a)/(b) trực tiếp trên dữ liệu suất/ngày, **không** đọc `TTD03`, nên xoá tay mốc trạng thái không mở/khoá được quyền đánh giá. |
| DG-02 | Mỗi **phòng vật lý** (`danhgiaphong`) và mỗi **dịch vụ** (`danhgiadichvuks`) của một đơn có tối đa **một** nhận xét. Khoá chính hai bảng có cả cột thời điểm nên không chặn được trùng ở CSDL: service kiểm trùng trong transaction sau `SELECT … FROM hoadonkhachsan … FOR UPDATE` để hai lần gửi song song không tạo hai dòng. Lần hai ⇒ `409 DUPLICATE_RESOURCE`. |
| DG-03 | `sao` là số nguyên `1..5` (`CHECK dgp_sao`/`dgdv_ks_sao`); `noi_dung` không bắt buộc, tối đa **1000** ký tự sau trim; mỗi lần gửi tối đa 30 mục. Không nhận giá/tiền/điểm trung bình từ client. |
| DG-04 | Điểm khách sạn `khachsan.ks_danhgia` = `ROUND(AVG(danhgiaphong.dgp_sao), 2)` của **toàn bộ đánh giá phòng thuộc khách sạn** (đi qua `phong.dmp_ma → danhmucphong.ks_ma`), app tự `UPDATE` trong **cùng transaction** với lần ghi nhận xét. Đây là nguồn duy nhất của điểm; khách sạn/admin vẫn **không** gửi được trường này (`UC-KS-DANHGIA-01`). |
| DG-05 | Điểm danh mục phòng `dmp_danhgia` **không ghi cột**: tính lúc đọc bằng `RATING_SQL` trong `models/khachsan/danhMucPhongModel.js` từ `danhgiaphong`; đổi nhận xét là đổi ngay lần đọc sau. |
| DG-06 | Đánh giá **dịch vụ** chỉ hiển thị trung bình riêng (trang khách sạn, màn khách sạn); **không** ghi `dvks_danhgia`/`dmdvks_danhgia` (cột integer) và không trộn vào `ks_danhgia`. |
| DG-07 | Nhận xét **công khai ngay**, không qua duyệt, không sửa/xoá. Khách sạn phản hồi **một lần** cho mỗi nhận xét qua `dgp_phanhoi`/`dgdv_ks_phanhoi`/`dgks_phanhoi` (`UPDATE … AND …phanhoi IS NULL`); lần hai ⇒ `409 CONFLICT`. Thời điểm phản hồi ghi kèm theo `DG-14`; ảnh theo `DG-11..DG-13`. |
| DG-08 | Mọi endpoint **công khai** chỉ trả **tên hiển thị** của khách (`hoadonkhachsan.hdks_tenkhach` qua `tenKhachCongKhai` — chuẩn hoá khoảng trắng, rỗng ⇒ `"Khách"`), **không** trả `kh_ma`, email, số điện thoại, mã đơn. **Chốt 20/12/2026**: bỏ che họ tên (`"Nguyễn V.A."`) để trang chi tiết phòng/khách sạn hiện **đầy đủ tên** người đánh giá; các trường định danh khác vẫn cấm. |
| DG-09 | Màn **khách** không trả `phong_ten`, `phong_so`, `giathue`, `phi_san` của phòng vật lý (kế thừa luật ẩn của `UC-KH-TAIKHOAN-03`); mục đánh giá phòng chỉ hiện nhãn **danh mục phòng** (`dmp_ten`). Màn khách sạn/sàn hiện đủ. |
| DG-10 | Endpoint: khách `GET/POST /api/auth/customer/orders/:hdksMa/danh-gia` (phòng/dịch vụ), `POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi` (vệ sinh/phục vụ), `POST …/danh-gia/phong/:phongMa/hinh-anh`, `…/danh-gia/dichvu/:dvksMa/hinh-anh`, `…/danh-gia/tieu-chi/:loai/hinh-anh`; công khai `GET /api/cong-khai/phong/:phongMa/danh-gia`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` (**nhận thêm `loai=phong\|dichvu\|vesinh\|phucvu`** để lọc một tiêu chí, bỏ trống = cả 4 loại); khách sạn `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi`, `PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi`. Mọi danh sách phân trang **phía server** (`FE-PAG-01..14`), mặc định 20, tối đa 100. |
| DG-11 | **Bốn mục đánh giá** của một đơn: phòng (`danhgiaphong`), dịch vụ (`danhgiadichvuks`), vệ sinh và phục vụ (`danhgiakhachsan` với `dgks_loai IN ('VESINH','PHUCVU')`). Vệ sinh/phục vụ là **hai dòng độc lập**, mỗi dòng có sao, nội dung, phản hồi và ảnh riêng. Khoá chính `danhgiakhachsan (hdks_ma, dgks_loai)` chặn trùng ở CSDL; hai bảng cũ vẫn chống trùng ở service + `FOR UPDATE` (`DG-02`). Bốn mục gửi **độc lập**, không bắt gửi đủ. |
| DG-12 | Ảnh đánh giá nằm ở 3 bảng: `hinhanhdanhgiaphong`, `hinhanhdanhgiadichvuks`, `hinhanhdanhgiakhachsan`. Mỗi bảng có PK mã riêng, `link` (bắt buộc), `mota` (≤ 200 ký tự), `sothutu`, và **FK tổng hợp** trỏ đúng PK của bảng nhận xét với `ON DELETE CASCADE`: phòng `(hdks_ma, phong_ma, dgp_thoidiem)`, dịch vụ `(hdks_ma, dvks_ma, dgdv_ks_thoidiem)`, tiêu chí `(hdks_ma, dgks_loai)`. Tối đa **5 ảnh/nhận xét**, mỗi ảnh ≤ 5MB, chỉ `jpeg/png/webp`, lưu `public/uploads/danh-gia`, phục vụ qua `/uploads/...` sẵn có. |
| DG-13 | Ảnh được gắn **sau khi nhận xét tồn tại** bằng endpoint riêng (multipart, trường `images`); không sửa/xoá ảnh đã gửi, chỉ thêm tới khi đủ 5. Service khoá dòng nhận xét `SELECT … FOR UPDATE` rồi đếm ảnh hiện có: tổng vượt 5 ⇒ `422 VALIDATION_ERROR`; request lỗi phải xoá file vừa upload (`BE-UP-05`). Ảnh phải thuộc đúng đơn của khách trong token. |
| DG-14 | Thời điểm phản hồi lưu ở cột riêng: `danhgiaphong.dgp_phanhoi_thoidiem`, `danhgiadichvuks.dgdv_ks_phanhoi_thoidiem`, `danhgiakhachsan.dgks_phanhoi_thoidiem` (timestamp, cho phép `NULL`). Ghi `now()` **cùng câu UPDATE** với nội dung phản hồi. Dữ liệu phản hồi có trước migration 028 không có thời điểm ⇒ giữ `NULL`, giao diện hiện **"Đã phản hồi"** không kèm giờ; **không** bịa/không lấy giờ nhận xét thay thế. Ràng buộc: có thời điểm thì phải có nội dung phản hồi. |
| DG-15 | Điểm: `khachsan.ks_danhgia` **giữ nguyên** = `ROUND(AVG(danhgiaphong.dgp_sao), 2)` (`DG-04`); dịch vụ vẫn tính riêng (`DG-06`). Thêm `diem_vesinh` và `diem_phucvu` **tính lúc đọc** bằng `ROUND(AVG(dgks_sao) FILTER (WHERE dgks_loai = 'VESINH'/'PHUCVU'), 2)` của toàn khách sạn; **không** thêm cột điểm trên `khachsan`, không trộn vào `ks_danhgia`. |
| DG-16 | Điều kiện đánh giá vệ sinh/phục vụ dùng chung `DG-01`: đơn `DA_THANH_TOAN` **và** hoặc **mọi suất của đơn đã trả phòng**, hoặc mọi ngày dùng đã qua hẳn — `MAX(cthd_phong_ngay, ctdh_dvks_ngay) < CURRENT_DATE`. Đơn chỉ có phòng hoặc chỉ có dịch vụ vẫn đánh giá được tiêu chí. Gửi trùng tiêu chí ⇒ `409 DUPLICATE_RESOURCE`. |
| DG-17 | Ảnh đánh giá **công khai** cùng nhận xét: trang phòng/khách sạn và màn khách sạn hiện thumbnail, bấm xem lớn; API công khai trả `hinh_anh: [{ link, mo_ta }]`. Không trả `kh_ma`, email, số điện thoại, mã đơn (`DG-08`); màn khách vẫn ẩn `phong_ten`/`phong_so`/`giathue`/`phi_san` (`DG-09`). |
| DG-18 | Thay đổi cấu trúc của đợt 2 chỉ qua migration `028_tao_bang_danh_gia_khach_san_va_hinhanh.sql` + `028_…down.sql`: tạo `danhgiakhachsan`, 3 bảng ảnh, thêm 2 cột thời điểm phản hồi và 2 ràng buộc CHECK. AI **không** tự chạy DDL; phải giao file + lệnh và chờ người dùng xác nhận (`DB-RO-03..05`). |

### 7.16. Tra cứu phòng vật lý trống & tồn dịch vụ theo ngày — `TON-01..TON-30`, `VH-01..VH-12`

Chốt 16/12/2026: khách sạn cần **một màn** trả lời “ngày nào, khung giờ nào, đúng
**phòng vật lý** nào còn trống, phòng nào đang bị đơn nào chiếm, dịch vụ nào còn chỗ”.
Hợp đồng chi tiết: `docs/use-cases/UC-KS-TRACUU-01.md`. Màn tra cứu **chỉ đọc** dữ liệu
bán; hai thao tác ghi duy nhất là nhận/trả phòng của suất đã bán (`TON-23`) và
**vô hiệu / mở lại phòng** (`VH-01..VH-12`, hợp đồng `docs/use-cases/UC-KS-VOHIEU-01.md`).
Dùng chung role `hotel`.
Bảng gán phòng tạo bằng migration `029_phong_da_dat.sql` (**chờ người dùng chạy**).
Mã `TTP04 "Vô Hiệu"` bảo đảm bằng migration **dữ liệu** `049_trang_thai_vo_hieu.sql`
(**chờ người dùng chạy**).
Chốt 20/12/2026 (`VH-09..VH-12`): vô hiệu **theo từng khung giờ** của phòng, không cần
bảng/cột mới — `chi_tiet_tt_phong.kg_ma` đã là một phần khoá chính.

| Mã | Quy tắc |
|---|---|
| TON-01 | **Phòng vật lý** = `phong.is_dai_dien IS NOT TRUE`, gồm phòng con của nhóm (`nhom_phong_ma` khác `NULL`) và phòng độc lập (`nhom_phong_ma` là `NULL`). **Phòng đại diện không phải phòng vật lý**: nhóm 5 phòng con có **5 suất**, không phải 1 + 5. Lưới tra cứu và bảng gán chỉ dùng phòng vật lý; đơn vẫn trỏ `phong_ma` của đại diện/độc lập như hiện tại. |
| TON-02 | Mỗi suất phòng của đơn được gán **một dòng** `phong_da_dat (phong_ma, kg_ma, pdd_ngay, hdks_ma, pdd_donvi)`, ghi trong **cùng transaction** với `phong_ton_ngay`; đặt lỗi/rollback thì không còn dòng gán nào. |
| TON-03 | Chọn phòng: hạt nhân = phòng vật lý **lâu chưa dùng nhất**, đo bằng ngày trả phòng gần nhất trong **quá khứ** (`MAX(pdd_ngay)` của phòng; chưa từng có dòng = lâu nhất), hoà thì `phong_so` nhỏ trước. Sau hạt nhân mở rộng sang phòng **kề** (cùng tầng **và** số phòng liền nhau), hết phòng kề mới lấy phòng trống lâu nhất kế tiếp. Ví dụ 5 và 10 lâu nhất, đặt 3 ⇒ `4,5,6` / `5,6,7` / `2,3,5`. |
| TON-04 | Một suất phòng giữ **cùng một phòng vật lý** cho **mọi ngày và mọi khung giờ** của đơn. Không đủ phòng cho cả đơn ⇒ `409` + rollback toàn bộ (không tạo hoá đơn). Không chấp nhận “ngày 1 phòng A, ngày 2 phòng B”. |
| TON-05 | **Kiểm cấu hình bảng giá — chỉ cảnh báo**: trần bán của phòng bán được (`gia_phong.so_luong` sau `tranPhong`) **lớn hơn** số phòng vật lý thật ⇒ ô `LOI_CAU_HINH`, cảnh báo đầu trang tra cứu của khách sạn, **không chặn bán**. Chốt 17/12/2026: trần bán **thực tế** = `tranBanThucTe` = `min(trần khai, số phòng vật lý)` (`shared/utils/tonPhong.js`), áp ở **cả** màn khách (`con_lai`) và lúc tạo đơn (`tangTonPhong`) nên khách chỉ chọn/bán được tới số phòng vật lý; khai vượt **không còn** làm đơn `409`. Trần **nhỏ hơn hoặc bằng** ⇒ bán đúng trần khai. Phòng **độc lập** khai `so_luong > 1` cũng chỉ bán 1 (một phòng vật lý). Chốt 20/12/2026 (`VH-05`): tách **ba** con số — *tổng phòng vật lý* (chỉ để phát hiện `LOI_CAU_HINH`), *số phòng đang mở bán* (**theo từng cặp khung giờ × ngày** — `VH-09`, trừ phòng vô hiệu đúng khung giờ đó, dùng kẹp trần), và *trần thực tế = `min(trần khai, số phòng mở bán)`*. |
| TON-06 | `pdd_donvi` = số thứ tự suất trong **một dòng đơn** (`1..cthd_phong_soluong`). `UNIQUE (hdks_ma, pdd_donvi, kg_ma, pdd_ngay)` bảo đảm mỗi suất đúng một phòng cho mỗi khung giờ/ngày. |
| TON-07 | PK `(phong_ma, kg_ma, pdd_ngay)` chặn hai đơn cùng chiếm một phòng ở cùng khung giờ/ngày — CSDL là chốt cuối; service vẫn kiểm trước để trả message tiếng Việt. |
| TON-08 | Chặn **giao giờ** khi hai khung giờ khác nhau trong cùng ngày dùng chung một phòng: khoảng là **nửa mở** `[checkin, checkout)`, chạm mép **không** tính trùng (08:00–12:00 và 12:00–16:00 xếp được cùng phòng), giao thật thì `409`. Khung **qua đêm** (checkout ≤ checkin) tính theo **ngày nhận**; phần sau 24h thuộc ngày kế tiếp. |
| TON-09 | Huỷ đơn, quá hạn giữ chỗ **2 phút** (`TT-02`), hoàn tiền ⇒ **xoá mọi dòng** `phong_da_dat` của đơn trong **cùng transaction** hoàn `phong_ton_ngay` (`hoanTonPhong`). Không đổi trạng thái dòng gán thành “đã huỷ” — xoá hẳn để PK nhả phòng. |
| TON-10 | `phong_ton_ngay.ptn_daban` **vẫn là nguồn duy nhất** của “đã bán” theo (phòng bán được, khung giờ, ngày). Bảng gán là lớp chi tiết thêm (phòng vật lý + đơn), **không** thay thế tồn và **không** dùng để tính lại `ptn_daban`. |
| TON-11 | Trước khi đọc lưới/chi tiết, service gọi `ThanhToanService.huyDonQuaHan()` (quét lazy) để đơn quá hạn nhả phòng. Lỗi ở bước quét chỉ `console.warn`, **không** làm hỏng trang tra cứu. |
| TON-12 | Mọi endpoint tra cứu dùng `verifyToken` + `requireRole('hotel')`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ query/body (`BE-AUTH-10`). Phòng/khung giờ không thuộc khách sạn ⇒ `404`. |
| TON-13 | Trạng thái một ô (phòng vật lý × khung giờ) của ngày đang xem: `TRONG` (không có dòng gán), `DA_BAN` (đơn `DA_THANH_TOAN`), `GIU_CHO` (đơn chưa thanh toán còn hạn), `KHONG_BAN` (không có dòng giá phủ ngày / trần 0 / phòng chưa duyệt), `LOI_CAU_HINH` (`TON-05`), `VO_HIEU` (**đúng khung giờ của ô** đang vô hiệu, kể cả kế thừa phòng đại diện — `VH-05`, `VH-09`). Một ô nhiều đơn: `DA_BAN` > `GIU_CHO` > `TRONG`; ô đã có đơn **giữ** nhãn đơn dù phòng vừa bị vô hiệu. |
| TON-13a | Thứ tự ưu tiên đầy đủ của `trangThaiO`: **có đơn** (`DA_BAN`/`GIU_CHO`) → **vô hiệu** (`VO_HIEU`) → **chưa duyệt** (`KHONG_BAN`) → **không có giá / trần 0** (`KHONG_BAN`) → **trần > tổng phòng vật lý** (`LOI_CAU_HINH`) → **tổng phòng mở bán = 0** (`KHONG_BAN`) → `TRONG`. |
| TON-14 | Cửa sổ ngày tra cứu = **hôm nay .. hôm nay + 59** (khớp `UC-KH-DATPHONG-03`); ngoài khoảng hoặc sai định dạng ⇒ `422`. Bảng dịch vụ cho chọn `tu_ngay` trong cùng cửa sổ, `so_ngay` 1..30, mặc định 7. |
| TON-15 | `meta.tong_quan` tính trên **toàn bộ** phòng vật lý sau bộ lọc (không chỉ trang hiện tại); mỗi phòng xếp **một** nhóm theo thứ tự `DA_BAN` → `GIU_CHO` → `VO_HIEU` → `TRONG`; `phong_ban_duoc` = phòng có ít nhất một ô bán được **và không** vô hiệu; phòng chỉ có ô `KHONG_BAN` vào `phong_khong_ban`, phòng có `LOI_CAU_HINH` vào `phong_loi_cau_hinh` và **không** tính vào công suất. `cong_suat = round((da_ban + giu_cho) / (da_ban + giu_cho + trong) × 100, 1)`, mẫu 0 ⇒ `0`. |
| TON-16 | API: `GET /api/ton-phong-ks` (lưới 1 ngày, phân trang **phía server** 20/50/100), `GET /api/ton-phong-ks/chi-tiet` (chi tiết một ô), `GET /api/ton-dich-vu-ks` (dịch vụ × N ngày). Danh sách phòng phân trang server (`FE-PAG-01..14`), không tải hết rồi chia trang. |
| TON-17 | Tồn dịch vụ trả theo **ngày**, dựng bằng `buildTonTheoNgay` + `gomTonTheoDichVu` (`shared/utils/tonDichVu.js`) để khớp màn tồn dịch vụ đang có: `con_lai = null` = không giới hạn (trần 0 dữ liệu cũ), `0` = hết suất. Không thêm tồn dịch vụ theo khung giờ. |
| TON-18 | Giao diện tự làm mới **20 giây** khi tab đang hiện (`document.visibilityState`), dừng khi tab ẩn, hiện lại làm mới ngay một lần; có nút **Cập nhật ngay** + nhãn giờ cập nhật; mất mạng thì **giữ số cũ** + nhãn “Mất kết nối, đang thử lại”. **Không** thêm thư viện realtime/socket (repo chưa có). |
| TON-19 | Màn tra cứu **không** đặt hộ, không sửa/xoá đơn, không sửa bảng giá. Hai nhóm việc **ghi** được phép: (1) nhận/trả/huỷ nhận/huỷ trả phòng của suất đã bán (`TON-23`) — đi qua đúng endpoint của `UC-KS-CHECKIN-01`; (2) **vô hiệu / mở lại phòng** (`VH-01..VH-12`) — đi qua `UC-KS-VOHIEU-01`. Mọi nút còn lại trỏ về luồng sẵn có (`/hotel/dat-phong/:hdksMa`, `/hotel/khung-gio`, bảng giá phòng). |
| TON-20 | Cấu trúc CSDL chỉ đổi qua `backend/db/migrations/029_phong_da_dat.sql` (+ `.down.sql`): bảng `phong_da_dat`, 1 PK, 1 UNIQUE, 3 FK, 1 index phụ, backfill đơn cũ. Dữ liệu bảng giá sai sửa bằng file DML riêng `030_sua_gia_phong_p0000140.sql`, **không** đổi cấu trúc. AI **không tự chạy** migration, phải giao file + lệnh và chờ xác nhận (`DB-RO-03..05`). |
| TON-21 | Ô `DA_BAN` có **bốn trạng thái nhận phòng** do **BE** suy ra bằng giờ server, trả thêm `nhan_trang_thai` ∈ `CHUA_NHAN` \| `QUA_GIO` \| `DANG_O` \| `DA_TRA` và `tre_phut` (số phút sau ngưỡng `CI_QUA_GIO_PHUT = 30`): `DA_TRA` khi có `cko_luc` → `DANG_O` khi có `cki_luc` → `QUA_GIO` khi đã quá giờ vào + 30 phút → còn lại `CHUA_NHAN`. `trang_thai` của ô **giữ nguyên** 6 giá trị `TON-13`; FE chỉ đổi nhãn, **không** tự tính lại giờ. Ô `DA_BAN` chỉ hiện `Chờ nhận` / `Quá giờ N′` / `Đang ở HH:MM` / `Đã trả HH:MM`, **không** ghi tên khách trên ô — tên khách chỉ có ở panel chi tiết ô. |
| TON-22 | Trang tra cứu có **hai chế độ xem**: **Lưới phòng** (mặc định — giữ nguyên lưới vật lý × khung giờ, 6 thẻ tồn phòng) và **Danh sách suất** (bảng lễ tân: 8 thẻ tổng quan, bộ lọc, tick nhiều suất). Mỗi chế độ **một dải thẻ riêng** và **khoá phân trang URL riêng** (lưới `page`/`pageSize`, danh sách `s_page`/`s_pageSize` + `s_kg_ma`/`s_trang_thai`/`s_tre_gio`/`s_q`); ngày dùng chung `ngay`, chế độ ở `xem=luoi\|danh-sach` (thiếu = lưới). Trang lễ tân `/hotel/le-tan` **giữ nguyên, chạy song song**. |
| TON-23 | Nhận/trả/huỷ nhận/huỷ trả phòng **từ panel chi tiết ô**: panel chỉ có `hdks_ma` + `don_vi` nên FE hỏi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>` (nguồn của màn lễ tân, không thêm endpoint) rồi mở hộp thoại; mọi lệnh ghi dùng `POST .../checkin`, `POST .../checkout`, `DELETE .../checkin/:donVi`, `DELETE .../checkout/:donVi`. Chỉ hiện nút khi ô `DA_BAN` đã thanh toán; ô `TRONG`/`GIU_CHO`/`KHONG_BAN`/`LOI_CAU_HINH` không có nút. |
| TON-24 | Giữ `tran` trong payload/query để dựng cảnh báo cấu hình (`TON-05`, dải đỏ đầu trang) nhưng giao diện **không** hiển thị chữ “trần” ở ô lưới lẫn panel chi tiết. `meta` lưới trả thêm `gio_server` (ISO) để FE đối chiếu giờ mà không tự đoán. |
| TON-25 | Mỗi trạng thái con của ô `DA_BAN` có màu riêng (nhãn vẫn do BE suy ra — `TON-21`): `CHUA_NHAN` / `QUA_GIO` nền **hổ phách** (`bg-amber-100`, viền `amber-300`, chữ `amber-900`) = đã đặt nhưng **chưa check-in**; `DANG_O` nền **xanh dương** (`bg-blue-100`, viền `blue-300`, chữ `blue-900`); `DA_TRA` giữ nền đỏ nhạt của nhóm đã bán. Chú giải dưới lưới có **6 mục**: Trống / Chờ nhận / Đang ở / Đã trả / Giữ chỗ / Không bán. Ở màn **≥ 2560px** (lưới + panel chi tiết cạnh nhau) có **vách kéo giãn** giữa hai phần: bề rộng panel 300–720px, mặc định 380px, nhớ bằng `localStorage` (`hotel:tra-cuu-chi-tiet-width`), kéo bằng chuột/cảm ứng, phím `←`/`→` 16px (Shift 32), `Home`/`End` về min/max, double-click về mặc định; vách có `role="separator"` + `aria-valuenow`. Dưới 2560px vẫn là panel nổi `92vw × 88dvh` (`FE-RSP-23`), **không** kéo giãn. Panel chi tiết **không** hiện số phòng vật lý ở dòng trạng thái (vẫn giữ dòng “Số phòng vật lý của đơn” và câu cảnh báo lỗi cấu hình). |
| TON-26 | Chi tiết ô trả thêm **cửa sổ nhận phòng** của suất để panel khoá nút: `nhan_tu` (mốc sớm nhất), `nhan_den` (mốc muộn nhất), `nhan_duoc` (giờ server đang trong cửa sổ), `ly_do_khoa` ∈ `CHUA_TOI` \| `QUA_GIO_RA` \| `null` — cùng quy tắc `CI-30`, tính trên **mọi khung giờ của suất** (`min` giờ vào → `max` giờ trả, khung qua đêm cộng 1 ngày) chứ không chỉ khung giờ của ô đang xem. `nhan_trang_thai`/`tre_phut` **giữ nguyên** (`TON-21`); ô lưới không đổi nhãn/màu. Ô chưa bán ⇒ bốn trường `null`. |
| TON-27 | **Tên phòng trên lưới là nút mở thẻ xem trước** kiểu trang khách: rê chuột 400ms hoặc bấm để mở; **bấm thì ghim** thẻ (chỉ đóng bằng bấm ra ngoài, `Esc`, hoặc bấm lại đúng tên phòng), rê thì tự đóng sau khi rời 200ms. Thẻ đọc **API công khai** `GET /api/cong-khai/phong/:phongMa?soNgay=1` — **không thêm endpoint**: phòng con trong nhóm dùng `phong_ban_ma` (phòng đại diện) vì API công khai chỉ trả phòng đại diện hoặc phòng độc lập. Nội dung thẻ: ảnh chính + số ảnh, loại/danh mục phòng, số phòng + tên phòng, khu/tầng, sức chứa, diện tích, số khung giờ, **5 tiện nghi đầu (+N)**, đánh giá, **giá từ** (`gia_tu` đã gồm phí sàn — `UC-KH-GIA-01`). **Bấm thẻ ⇒ mở `/phong/:phongMa` ở tab mới** (`target="_blank"` + `rel="noopener noreferrer"`). Phòng chưa duyệt hoặc chưa có trang công khai (`404`) ⇒ thẻ vẫn hiện thông tin sẵn có nhưng **khoá** đường dẫn + ghi lý do. Thẻ `position: fixed` neo theo nút, tự đổi phía/kẹp trong màn hình, rộng ≤ 340px và ≤ `100vw − 16px`, cao theo nội dung trần `80dvh`, cuộn trong thẻ (`FE-RSP-02`, `FE-RSP-23`). |
| TON-28 | Chi tiết ô trả kèm **danh sách khách lưu trú thực tế của đúng suất** trong `don.checkin.khach[]`: mỗi phần tử đủ 7 trường khai lúc check-in (`CI-21`) — `stt`, `ho_ten`, `loai_giay_to` ∈ `CCCD` \| `HOCHIEU` \| `KHAC`, `so_giay_to`, `ngay_sinh`, `gioi_tinh` ∈ `NAM` \| `NU` \| `KHAC`, `quoc_tich`, `que_quan`, `thuong_tru` — sắp theo `ckk_stt`, **khách #1 là người đại diện**. Dữ liệu đọc từ bảng `checkin_khach` (migration `039`) qua `toKhachItem` (`shared/utils/checkin.js`) — **không thêm bảng/cột/endpoint**, không đổi `trang_thai`/`nhan_trang_thai`/`tre_phut`. Panel chi tiết ô hiện **mỗi khách một thẻ** đủ 7 trường (dùng lại `NHAN_LOAI_GIAY_TO`/`NHAN_GIOI_TINH` của `utils/leTan.js`), kèm số khách đã khai; suất nhận trước migration `039` (chưa khai) ghi rõ “Suất này chưa khai báo khách lưu trú.”; số khai nhận phòng (`checkin.so_khach`) **lớn hơn** số dòng đã khai thì hiện dải cảnh báo. Lưới/ô không đổi. Chỉ `role` `hotel` của đúng khách sạn đọc được (`TON-12`, `CI-12`). |
| TON-29 | **Lưới phân trang theo nhóm phòng** thay vì theo dòng phòng vật lý: BE đọc danh sách **nhóm phòng** (`phong_loc.ban_ma`) sau bộ lọc, cắt trang bằng `chiaTrangTheoNhom` (`shared/utils/paging.js`) — nhận các nhóm liên tiếp cho tới khi đủ `pageSize` dòng rồi **khép nhóm cuối**, nên **không bao giờ cắt nhóm qua trang** và mỗi trang có thể vượt `pageSize` vài dòng (nhóm 21 phòng với `pageSize` 20 ⇒ trang 21 dòng). Trang chỉ tải **trọn** phòng vật lý của các nhóm đó. `meta`: `total` = số phòng **khớp bộ lọc** (không đổi nghĩa), `totalPages` do server tính **theo số nhóm** (không suy từ `total/pageSize`), thêm `so_nhom` = số nhóm khớp. Nhóm vào trang khi có **≥ 1 phòng khớp** nhưng trả **đủ** phòng của nhóm; phòng không khớp có `khop_loc = false`, tiêu đề nhóm ghi `… · 3 phòng · AA.104–AA.106 · 1 khớp lọc`. Footer dùng `summary` của `Pagination` ghi số phòng + số nhóm **của trang đang xem** (vd `21 phòng · 7 nhóm`) và ô chọn nhãn “Số dòng tối thiểu”; URL vẫn `page`/`pageSize`, đổi `pageSize`/bộ lọc về trang 1 (`FE-PAG-05`), URL còn `page` vượt số trang thì hook tự lùi về trang cuối. Chế độ `xem=danh-sach` (`s_page`/`s_pageSize`) **giữ nguyên**. Không DDL, không endpoint mới, không thư viện mới. |
| TON-30 | **Bảng “Dịch vụ còn chỗ” làm giống phòng**: tên dịch vụ là nút mở **thẻ xem trước** (rê 400ms hiện thẻ; bấm tên **ghim** thẻ; bấm lại tên / bấm ra ngoài / `Esc` đóng) và **hộp thoại chi tiết tại chỗ** (`CenterModal size="lg"`) ngay trong `/hotel/tra-cuu-phong` — không rời trang, không mở form sửa. Bấm thẻ hoặc `Enter`/`Space` khi focus tên mở hộp thoại. Thẻ: ảnh chính, phân loại, tên, giờ phục vụ, trần/ngày, khu, đánh giá, **giá mới nhất**, dòng “Xem chi tiết”. Hộp thoại: gallery ảnh + thumbnail, giá mới nhất, giờ, trần, khu, phân loại, đánh giá + lượt xem/mua, mô tả, **bảng giá gần đây** (tối đa 10 mốc, ghi “và N mốc trước”), **tồn 7 ngày**, chân có nút mở `/hotel/dich-vu` ở tab mới. Dữ liệu đọc **API hotel-only sẵn có** — `GET /api/dich-vu-ks/:id`, `/:id/gia`, `/:id/hinh-anh`, `/:id/ton?soNgay=7` — **không đổi hợp đồng** `GET /api/ton-dich-vu-ks`, không endpoint/CSDL/thư viện mới; chi tiết + giá **cache theo `dvks_ma`** trong phiên, ảnh/tồn lỗi riêng lẻ thì vẫn hiện phần còn lại + **Thử lại**. Dịch vụ thiếu ảnh/giá/mô tả ghi rõ “Chưa có ảnh”/“Chưa có giá”/“Chưa có mô tả”, không bịa. Chỉ áp cho bảng dịch vụ ở trang tra cứu; tab dịch vụ lễ tân và trang quản lý `/hotel/dich-vu` **không đổi**. Thẻ nổi cạnh tên, trần `80dvh`, cuộn trong thẻ; hộp thoại nổi giữa vùng nội dung, trần `80dvh` — dùng được 320→3440px, không cuộn ngang (`FE-RSP-02`, `FE-RSP-22/23`). |
| TON-31 | **Tìm phòng theo SĐT khách đặt** ở chế độ lưới `/hotel/tra-cuu-phong`: thêm query param `sdt` cho `GET /api/ton-phong-ks` — BE bỏ mọi ký tự không phải chữ số (và tiền tố `84` của số quốc tế), 3–15 chữ số (vượt ⇒ `422`), không có chữ số ⇒ **không lọc**; so khớp **chứa** trên `hoadonkhachsan.hdks_sdt` nên gõ `0798 239 093`, `+84 798-239-093` hay `9093` đều ra. Điều kiện là một `EXISTS (phong_da_dat × hoadonkhachsan)` **đúng ngày đang xem** (`pdd_ngay = ngày`) và **đúng `ks_ma` của token** — chỉ phòng của đơn trong ngày đó khớp, đơn nhiều phòng khớp đủ phòng vật lý của đơn; `sdt` **AND** với mọi bộ lọc cũ, dùng chung `buildWhere` nên lưới + thẻ tổng quan + `khop_loc` không lệch. `meta` thêm `sdt` (đã chuẩn hoá hoặc `null`), `ngay_co_don` (mảng `YYYY-MM-DD`, sớm → muộn, tối đa 6) + `so_ngay_co_don`, **chỉ** tính khi có `sdt` **và** ngày đang xem 0 phòng khớp — các ngày **khác** trong cửa sổ `TON-14` có đơn của SĐT đó. FE: ô **SĐT khách** riêng (`inputMode="tel"`, url `sdt`, debounce như `q`, xếp dọc ở 320px / hai ô cạnh nhau từ 768px, không đặt trần px), “Xoá bộ lọc” xoá cả `sdt`, phòng khớp được **tô nổi** + nhãn “Khớp lọc”, empty state ghi rõ ngày + SĐT, có nút mở từng ngày gợi ý và câu giải thích khi đang bật “Chỉ hiện còn trống” (phòng của khách đã bán nên không hiện). **Không** DDL, không endpoint mới, không thư viện mới; không trả SĐT của khách khác, không log SĐT. Chỉ khớp SĐT **người đặt** (chưa khớp SĐT khách lưu trú ở `checkin_khach`). |
| VH-01 | **Biểu diễn “vô hiệu” không cần DDL**: `phong` không có cột trạng thái hoạt động ⇒ dùng đúng mã `TTP04 "Vô Hiệu"` của `chi_tiet_tt_phong`. Mỗi lần vô hiệu ghi **một dòng cho mỗi khung giờ** của khách sạn (hoặc **đúng một dòng** khi gửi `kg_ma` — `VH-09`) trên **chính phòng được gọi**, hiệu lực `ttp_thoidiembd = hôm nay`, `ttp_thoidiemkt = 9999-12-31`; đọc theo `ngày BETWEEN ttp_thoidiembd AND ttp_thoidiemkt`. Mở lại = **xoá** các dòng `TTP04` của đúng phòng (và đúng khung giờ nếu có — `VH-06`), không giữ lịch sử ⇒ mỗi cặp (phòng, khung giờ) chỉ có tối đa một khoảng hiệu lực. Ghi/xoá trong **một** transaction, khoá dòng phòng `FOR UPDATE` để hai lần bấm không ghi chồng. |
| VH-02 | **Phòng con kế thừa phòng đại diện theo đúng khung giờ** (`VH-09`, `VH-11`): vô hiệu phòng đại diện chỉ ghi dòng trên **phòng đại diện**; mọi phòng con cùng `nhom_phong_ma` coi là vô hiệu **ở đúng khung giờ đó** bằng truy vấn (`pv.is_dai_dien IS TRUE AND pv.nhom_phong_ma = <alias>.nhom_phong_ma AND c.kg_ma = <khung giờ>`). Vô hiệu **phòng vật lý** chỉ ảnh hưởng đúng phòng đó; các phòng khác của nhóm vẫn bán bình thường. Điều kiện SQL dùng chung một nguồn `backend/src/shared/utils/phongVohieu.js` (`dangVoHieu`/`khongVoHieu`/`tuVoHieu`) để trang khách, lưới tra cứu, tạo đơn và gán phòng không lệch nhau. |
| VH-03 | **Ẩn khỏi trang khách**: `WHERE_PHONG_CONG_KHAI` cộng thêm “chính phòng **không vô hiệu toàn bộ** hôm nay” (`khongVoHieu`, `VH-10`). Vô hiệu **phòng đại diện ở mọi khung giờ** ⇒ phòng biến khỏi `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:phongMa` trả `404`, `POST /api/auth/customer/orders` trả `404` (không đặt được). Vô hiệu **một khung giờ** ⇒ phòng **vẫn hiện**, ô của khung giờ đó có `con_lai = 0` (“Hết”), khung giờ khác bình thường (`VH-11`). Vô hiệu **phòng vật lý** không ẩn nhóm; khách thấy `con_lai` giảm đúng số phòng bị vô hiệu ở đúng khung giờ đó. |
| VH-04 | **Chặn khi còn đơn**: quét đơn quá hạn (`quetDonQuaHan`) trước, rồi kiểm `phong_da_dat` của phòng sắp vô hiệu (đại diện ⇒ toàn bộ phòng con) có `pdd_ngay >= CURRENT_DATE` — vô hiệu **một khung giờ** chỉ xét đơn của đúng khung giờ đó (`VH-12`); còn dòng nào ⇒ `409 CONFLICT` kèm **ngày**, **khung giờ**, **mã đơn** (tối đa 3 suất, phần còn lại ghi “và N suất khác”) và **không ghi** dòng `TTP04` nào. Đơn trong quá khứ không chặn. |
| VH-05 | **Trần bán theo phòng đang mở bán**: `tranBanThucTe(tranKhai, soPhongMoBan, tongSoPhongVatLy)` — `tổng` chỉ dùng phát hiện `LOI_CAU_HINH` (so với **tổng**, không so với số mở bán), `số mở bán` kẹp trần. Chốt 20/12/2026 (`VH-09`): `số mở bán` tính **theo đúng (khung giờ, ngày)**, nên vô hiệu một khung giờ chỉ làm `con_lai` của khung đó về 0. Tất cả phòng vật lý vô hiệu ở **mọi** khung giờ nhưng đại diện vẫn bật ⇒ trang khách **vẫn hiện** nhóm với `con_lai = 0` ở từng khung giờ (“Hết”), đơn mới `409`; không ẩn nhóm, không báo lỗi cấu hình oan. Ô lưới có trạng thái `VO_HIEU`; thẻ tổng quan giữ `phong_vo_hieu` = số phòng vô hiệu **toàn bộ**. |
| VH-06 | **Mở lại**: chỉ xoá dòng `TTP04` của **đúng phòng** gọi API (và **đúng khung giờ** khi gửi `kg_ma`). Mở lại phòng đại diện **không** tự mở các phòng con đang vô hiệu riêng. Mở lại phòng con khi phòng đại diện đang vô hiệu ⇒ `409` (“mở lại phòng đại diện trước”); mở lại **một khung giờ** của phòng con chỉ bị chặn khi đại diện vô hiệu **đúng khung giờ đó**. Gọi lại khi phòng/khung giờ đã ở trạng thái đích ⇒ `200`, message idempotent, không ghi/xoá gì thêm. |
| VH-07 | **Lưới nội bộ**: dòng phòng có nhãn “Vô hiệu” (`Vô hiệu theo nhóm` khi **mọi** khung giờ đều kế thừa đại diện), hoặc “Nghỉ k/N khung giờ” khi vô hiệu một phần (`VH-09`); ô `VO_HIEU` nền xám gạch ngang, chú giải thêm mục **Vô hiệu**; thẻ tổng quan giữ `phong_vo_hieu` = số phòng vô hiệu **toàn bộ**. Cả nhóm hết phòng ở **mọi** khung giờ ⇒ cảnh báo **cam** “hết phòng ở cả N khung giờ” (không dùng dải đỏ của lỗi cấu hình). Panel chi tiết có khối **Bán phòng** (`VH-09`, `VH-12`): **Vô hiệu khung giờ này**, **Vô hiệu cả phòng**, **Vô hiệu cả nhóm** (ô là phòng con), và khi ô đang vô hiệu: **Mở lại khung giờ này** (kèm “(nhóm)” khi kế thừa đại diện), **Mở lại cả phòng**, **Mở lại cả nhóm**; xác nhận bằng `useConfirm` trước khi gọi API vô hiệu (mở lại không hỏi). |
| VH-08 | **Bảo vệ mã hệ thống**: `TTP04` không sửa, không xoá được ở màn Quản lý Trạng thái phòng (`409 CONFLICT` kèm lý do) — đổi tên làm lưới hiện sai nhãn, xoá làm mọi phòng đang vô hiệu mất trạng thái. Xoá **khung giờ** đang có dòng `TTP04` bị FK `RESTRICT` chặn ⇒ trả `409 FK_CONSTRAINT` với message thân thiện (không phải lỗi `500`). Không đổi cấu trúc CSDL; mã `TTP04` có sẵn nhờ migration dữ liệu `049_trang_thai_vo_hieu.sql`. |
| VH-09 | **Vô hiệu theo từng khung giờ**: `POST /api/ton-phong-ks/vo-hieu` và `/mo-lai` nhận thêm `kg_ma` **tuỳ chọn** — có `kg_ma` ⇒ chỉ đổi đúng cặp (phòng, khung giờ); thiếu ⇒ đổi **cả phòng** (mọi khung giờ của khách sạn) như cũ. `kg_ma` phải thuộc khách sạn của token (không ⇒ `404`). Một nguồn SQL duy nhất `dangVoHieu(alias, ngày, kgExpr)` (`shared/utils/phongVohieu.js`) dùng ở **cả 5 chỗ**: lưới tra cứu (`tonPhongKSModel`), cảnh báo đầu trang, trang khách (`phongCongKhaiModel`: danh sách + `getSoPhongTheoNgay`), tạo đơn (`datPhongService`: kẹp trần bán + gán phòng) và ẩn khỏi trang khách. Data trả thêm `kg_ma`, `kg_ten`, `ca_phong`, `so_khung_gio_anh_huong`. |
| VH-10 | **"Cả phòng vô hiệu" suy ra bằng đếm, không thêm mã trạng thái**: phòng coi là vô hiệu toàn bộ khi khách sạn có ít nhất một khung giờ và **mọi** khung giờ đều có dòng `TTP04` hiệu lực (`voHieuCaPhong` / `khongVoHieu`). Không migration, không cột mới. Lưới trả `vo_hieu` (cả phòng), `vo_hieu_rieng` / `nhom_vo_hieu` (mức dòng phòng), `so_khung_gio`, `so_khung_gio_vo_hieu`, và cờ theo **đúng ô** trong `o[]`; chi tiết ô trả thêm mảng `kg_vo_hieu`, `kg_vo_hieu_rieng` và `so_phong_mo_ban` của khung giờ đang xem. Thẻ tổng quan `phong_vo_hieu` và cảnh báo cam `tat_ca_vo_hieu` (kèm `so_khung_gio`) chỉ tính theo nghĩa này. |
| VH-11 | **Kế thừa theo đúng khung giờ**: vô hiệu khung giờ ở **phòng đại diện** ⇒ mọi phòng con cùng `nhom_phong_ma` nghỉ **đúng khung giờ đó**, các khung giờ khác vẫn bán; chỉ ghi dòng trên phòng đại diện, phòng con suy ra bằng truy vấn. Trang khách chỉ **ẩn nhóm** khi mọi khung giờ đều vô hiệu (`WHERE_PHONG_CONG_KHAI` + `khongVoHieu`); khung giờ bị vô hiệu vẫn hiện trong lịch giá với `con_lai = 0` (“Hết”) — nhóm còn ít nhất một khung giờ mở thì vẫn thấy. |
| VH-12 | **Chặn và phản hồi theo đúng phạm vi**: vô hiệu **một khung giờ** chỉ `409` khi còn đơn/giữ chỗ **của khung giờ đó** từ hôm nay; vô hiệu **cả phòng** `409` khi còn đơn của bất kỳ khung giờ nào (message nêu ngày · khung giờ · mã đơn). Ô đang vô hiệu không bán được: lưới `VO_HIEU`, tạo đơn vào đúng (khung giờ, ngày) đó bị loại khỏi bước gán phòng ⇒ `409` như hết phòng, `con_lai = 0`. Panel chi tiết đổi bộ nút theo ô đang vô hiệu hay không và theo ô là phòng con hay phòng độc lập. |

### 7.17. Tự chuyển trạng thái duyệt khi sửa dữ liệu bán — `BE-BR-05`

Chốt 17/12/2026: khách sạn sửa dữ liệu bán của phòng thì **chỉ phòng đang Đã duyệt**
mới phải duyệt lại. Quy tắc áp dụng **thống nhất** cho mọi đường ghi dữ liệu bán:
`PUT /api/phong/:id` (thông tin phòng), tiện nghi phòng, ảnh phòng. Hàm thuần:
`backend/src/shared/utils/duyetPhongTrangThai.js` → `phaiDuyetLai(current)`.

| Mã | Quy tắc |
|---|---|
| BE-BR-05 | Trạng thái phòng là `trang_thai_duyet_phong` (`TTDP01` Chưa gửi duyệt, `TTDP02` Chờ duyệt, `TTDP03` Đã duyệt, `TTDP04` Đình chỉ); trạng thái **hiệu lực** của phòng vật lý là trạng thái của phòng đại diện cùng `nhom_phong_ma`, ghi tối đa **một** dòng cho phòng đại diện. |
| BE-BR-05a | Sửa dữ liệu bán khi phòng đang `TTDP03` ⇒ ghi **một** dòng `TTDP02` kèm lý do tự động (`yeu_cau_ks`), để sàn duyệt lại. |
| BE-BR-05b | Phòng đang `TTDP01`, `TTDP02`, `TTDP04` hoặc **chưa có dòng trạng thái** ⇒ **giữ nguyên**, không sinh dòng trạng thái. `TTDP01` chỉ chuyển khi khách sạn tự bấm **Gửi duyệt**; `TTDP04` muốn bán lại cũng phải tự bấm **Gửi duyệt** (`TTDP04 → TTDP02`). |
| BE-BR-05c | Đường ghi phải kiểm tra trạng thái **trong cùng transaction** với dữ liệu vừa sửa; lỗi giữa chừng ⇒ rollback cả dữ liệu và trạng thái. |
| BE-BR-05d | Không dùng điều kiện “khác `TTDP02`” để quyết định ghi trạng thái — điều kiện đó đẩy `TTDP01`/`TTDP04` sang Chờ duyệt ngoài ý muốn. Mọi nơi phải gọi `phaiDuyetLai(current)`. |

### 7.18. Cảnh báo khung giờ trước khi tạo đơn — `DP-01..DP-06`

Chốt 17/12/2026: trước khi hiện mã QR, khách phải thấy khung giờ của đơn so với **bây giờ**.
Hợp đồng chi tiết: `docs/use-cases/UC-KH-DATPHONG-03.md` §6.1. Hàm thuần:
`frontend/src/components/khachhang/phongLichGia.js` → `khungGioSomNhat()`, `moTaKhoangThoiGian()`;
giao diện `frontend/src/components/datphong/XacNhanKhungGio.jsx`.

| Mã | Quy tắc |
|---|---|
| DP-01 | Mốc so sánh là **giờ nhận phòng** (`khung_gio.kg_checkin`) của khung **sớm nhất** trong đơn (ngày tăng dần, cùng ngày thì theo giờ nhận phòng). Đọc **đồng hồ máy khách** tại lúc bấm nút — không đọc lúc mở form, không gọi API lấy giờ server. |
| DP-02 | **Chỉ cảnh báo, không chặn**: đã qua giờ nhận phòng vẫn tạo được đơn. BE giữ nguyên `validateTaoDon` (chỉ chặn ngày trước hôm nay / quá 60 ngày); không thêm cột, không thêm kiểm giờ ở BE. |
| DP-03 | Cửa sổ đứng **giữa form liên hệ và `POST /api/auth/customer/orders`**: chưa tạo đơn, chưa giữ tồn. `Esc`/bấm nền/nút **Quay lại chọn giờ** = về form, giữ dữ liệu đã nhập; chỉ nút **Xác nhận & thanh toán** mới gọi API. |
| DP-04 | Hiện với **mọi đơn**; câu chữ nói về **khung sớm nhất** + dòng “Và N khung giờ khác trong đơn.” Khung qua đêm dùng câu “đã qua giờ nhận phòng”, **không** nói “khung giờ đã kết thúc”. |
| DP-05 | `kg_checkin` hỏng ⇒ không hiện câu đếm ngược, vẫn cho đặt. Ngày khung sớm nhất **< hôm nay** ⇒ chỉ còn nút **Quay lại chọn giờ** (BE cũng trả `422`). Định dạng: `≥ 1 ngày` → “X ngày Y giờ”, `≥ 1 giờ` → “X giờ Y phút”, `< 1 giờ` → “X phút”, `< 1 phút` → “dưới 1 phút”. |
| DP-06 | Không thêm thư viện; hàm thuần ở FE + component `XacNhanKhungGio.jsx` **chỉ nhận props** (`FE-CP-01`); dùng `CenterModal` (`FE-RSP-22/23`), `autoFocus` nút chính (`A11Y-04`). Không đổi hợp đồng API, không đổi CSDL. |

### 7.19. Lễ tân — nhận / trả phòng thực tế theo suất phòng — `CI-01..CI-30`

Chốt 18/12/2026 (bổ sung trả phòng cùng ngày, bổ sung **khách lưu trú** cùng ngày): khách sạn cần **một màn lễ tân** trả lời
— *phòng vật lý nào đang thực sự có khách*, *mỗi suất có bao nhiêu khách thực tế và khách là ai*,
*suất nào quá giờ chưa tới*, *suất nào đã trả phòng lúc mấy giờ*, *suất nào còn ở mà đã quá giờ trả*.
Hợp đồng chi tiết: `docs/use-cases/UC-KS-CHECKIN-01.md`,
`docs/use-cases/UC-KS-TRAPHONG-01.md`.
Bảng `checkin_hdks` tạo bằng migration `036_checkin_hdks.sql`; cột trả phòng thêm bằng
`037_checkout_hdks.sql`; bảng khách lưu trú `checkin_khach` thêm bằng `039_checkin_khach.sql`
(036/037/039 đã chạy trên DB dev 18/12/2026 — người dùng tự chạy, AI không chạy DDL, `DB-RO-03..05`).
Hằng số: `backend/src/shared/constants/checkin.js`; hàm thuần:
`backend/src/shared/utils/checkin.js`.

| Mã | Quy tắc |
|---|---|
| CI-01 | Đơn vị nhận phòng là **suất** = `(hoadonkhachsan.hdks_ma, phong_da_dat.pdd_donvi)` = **một phòng vật lý** giữ nguyên cho mọi ngày/khung giờ của đơn (`TON-04`, `TON-06`), không phải đầu đơn. Chỉ đơn `hdks_trangthai_tt = 'DA_THANH_TOAN'`, trạng thái mới nhất trong `chitiettrangthai_hdks` khác `TTD02` và **có** dòng `phong_da_dat` mới nhận phòng; đơn không có phòng vật lý (dữ liệu trước `029`) ⇒ `409`. |
| CI-02 | Mỗi suất có **tối đa một** dòng `checkin_hdks`; PK `(hdks_ma, pdd_donvi)` chặn nhận phòng hai lần, service còn khoá đơn `FOR UPDATE` để hai request song song không cùng lọt. Lần hai ⇒ `409 CONFLICT`. |
| CI-03 | Khách lưu trú **chỉ** khai lúc nhận phòng và chỉ sửa khi suất đang ở (`CI-21`, `CI-24`); `cki_so_khach` do server đặt = **số khách đã khai**, không nhận số khách từ client, 1..20. Biểu mẫu đặt phòng của khách, `POST /api/auth/customer/orders` và `chitiethd_phong` **không** đổi — không thêm cột “số khách” vào đơn. |
| CI-04 | `cki_luc` = **giờ server** (`now()` trong câu INSERT); không nhận thời điểm nhận phòng từ client, không dùng giờ máy lễ tân. |
| CI-05 | Chặn nhận phòng khi **phòng vật lý** đang bị **đơn khác** chiếm với khoảng giờ chồng lấn: khoảng là **nửa mở** `[checkin, checkout)`, khung **qua đêm** tính sang ngày kế tiếp (`TON-08`); chỉ tính đơn đã thanh toán, chưa huỷ. Chạm mép (08:30 = 08:30) **không** tính trùng ⇒ không chặn; giao thật ⇒ `409` kèm mã đơn đang chiếm. |
| CI-06 | Năm trạng thái suất **suy ra, không lưu**: `DA_TRA` (đã trả phòng — ưu tiên cao nhất), `DANG_O` (đã có dòng nhận phòng, chưa trả), `GIU_CHO` (đơn chưa thanh toán — **không còn xuất hiện** trong danh sách lễ tân kể từ `TT-03`; chỉ giữ cho dữ liệu cũ), `QUA_GIO` (quá `CI_QUA_GIO_PHUT = 30` phút sau `kg_checkin` mà chưa nhận phòng), `CHO_NHAN`. Thứ tự ưu tiên đúng như trên. Trạng thái tính **trong SQL** (`checkinKSModel`) bằng giờ server để lọc/sắp xếp/phân trang cùng một nguồn; `TRONG` vẫn là trạng thái của màn tra cứu ô phòng (`TON-13`) — danh sách lễ tân chỉ có suất đã đặt **và đã thanh toán**. |
| CI-07 | Quá giờ **chỉ cảnh báo**: quá 30 phút chưa tới ⇒ `QUA_GIO` + nhãn “Quá giờ chưa tới”; **không** tự huỷ đơn, **không** nhả tồn, **không** đổi `hdks_trangthai_tt`, **không** thêm trạng thái `trangthaidon`. Vẫn nhận phòng được (khách tới muộn) **miễn còn trong cửa sổ nhận phòng** của suất; đã bằng/quá `kg_checkout` (mốc muộn nhất của suất) thì `409` (`CI-30`). |
| CI-08 | Danh sách của ngày `X` gồm suất có khung giờ ngày `X` **và** suất **qua đêm của ngày `X-1`** đã nhận phòng, chưa tới giờ trả (khách còn trong phòng). Suất qua đêm hôm qua **chưa** nhận phòng không hiện ở ngày `X` (no-show của hôm qua thuộc báo cáo giai đoạn 2). |
| CI-09 | Nhận phòng **ngoài cửa sổ** bị chặn `409` (`CI-30`) nên cảnh báo `SOM_GIO` **không còn sinh ra**; chỉ còn `QUA_GIO` (đã quá 30 phút sau giờ vào nhưng vẫn trong cửa sổ) và `VUOT_SUC_CHUA`: số khách vượt `phong.phong_succhua` chỉ cảnh báo, **không** chặn (server vẫn nhận tới 20 khách/suất cho dữ liệu gửi ngoài giao diện). Cảnh báo không ghi vào CSDL, chỉ trả trong response. Giao diện lễ tân thì **không cho thêm** khách quá sức chứa (`CI-26`). |
| CI-10 | Huỷ nhận phòng nhầm bằng `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi`: **xoá** dòng `checkin_hdks` (không đánh dấu huỷ), chỉ đơn của khách sạn trong token, suất chưa nhận ⇒ `404`. Xoá xong suất trở lại `CHO_NHAN`/`QUA_GIO`/`GIU_CHO`. |
| CI-11 | Chọn **nhiều suất** rồi lưu **một lần**: `POST` nhận `suat[]` và ghi trong **một transaction** — một suất/khách lỗi thì **không** suất nào được ghi (all-or-nothing); `donVi` trùng nhau trong cùng request ⇒ `422`. Mỗi suất một mảng `khach[]` (1..20 khách, `CI-21`); `soKhach` **không** nhận từ client mà suy ra từ số khách đã khai; `ghiChu` dùng chung cho cả lượt. |
| CI-12 | Trả phòng **không** đánh dấu “khách không đến”, **không** nhả tồn/hoàn tiền (chi tiết `CI-13..CI-20`). **Ngoại lệ duy nhất** về `trangthaidon` (bổ sung 20/12/2026): trả **đủ** mọi suất của đơn ⇒ ghi mốc `TTD03 Hoàn thành` (`DH-03`); huỷ trả phòng ⇒ xoá mốc do hệ thống ghi đó (`DH-05`). Màn **khách không bao giờ** thấy dữ liệu nhận/trả phòng **và khách lưu trú**: `GET /api/auth/customer/orders/:hdksMa` giữ nguyên payload (`anThongTinNoiBo = true` không trả `phongVatLy`, không trả `checkin`/`checkout`, không trả khách) — chỉ **thêm** `phong[].phong_ten` + `phong[].cong_khai` để khách biết mình đã đặt phòng nào và mở `/phong/:phongMa` (`DH-01`, `DH-02`). Mọi endpoint nhận/trả phòng/sửa khách dùng `verifyToken` + `requireRole('hotel')`, `ks_ma` lấy từ token (`BE-AUTH-10`); đơn của khách sạn khác ⇒ `404`. |
| CI-13 | Đơn vị trả phòng là **suất** như nhận phòng (`CI-01`): ghi **trên cùng dòng** `checkin_hdks` bằng 3 cột `cko_luc`, `cko_ghi_chu`, `cko_ks_ma` (migration `037`), không tạo bảng mới. Chỉ suất **đã nhận phòng** của đơn `DA_THANH_TOAN`, trạng thái mới nhất khác `TTD02` và chưa hoàn tiền mới trả được; suất chưa nhận ⇒ `409`. Đơn có suất chưa nhận phòng thì chỉ trả được các suất đã nhận. |
| CI-14 | `cko_luc` = **giờ server** (`now()` trong câu UPDATE); không nhận thời điểm từ client. CHECK `cko_luc IS NULL OR cko_luc >= cki_luc` bảo đảm không trả trước khi nhận. Mỗi suất chỉ trả một lần: đã có `cko_luc` ⇒ `409`. |
| CI-15 | Trả phòng **sớm luôn được** — ngay sau khi nhận, bất kể khung giờ; **không** chặn, **không** cảnh báo, **không** hỏi xác nhận thêm. Trả sớm **không** nhả suất, **không** đổi `phong_ton_ngay`, **không** đổi giá/tra cứu/tìm phòng: suất vẫn bán hết khung giờ đã đặt (cùng tinh thần `CI-20`). |
| CI-16 | Chọn **nhiều suất** của **một đơn** rồi lưu **một lần**: `POST /api/dat-phong-ks/:hdksMa/checkout` nhận `suat[]` + `ghiChu`, ghi trong **một transaction** — một suất lỗi thì **không** suất nào được ghi; `donVi` trùng trong cùng request ⇒ `422`; suất không thuộc đơn ⇒ `422`; suất chưa nhận / đã trả ⇒ `409`. |
| CI-17 | `DA_TRA` là trạng thái **suy ra** ưu tiên cao nhất (trước `DANG_O`), hiện nhãn “Đã trả phòng · HH:MM”; suất đã trả **vẫn nằm trong danh sách của ngày của suất** (không biến mất ngay khi vừa trả; suất qua đêm của hôm qua vẫn theo `CI-08` — chỉ hiện khi còn trong khung trả) và **vẫn cộng** vào thẻ “Tổng khách”. Không thêm trạng thái **suy ra của suất** và không đổi `hoadonkhachsan.hdks_trangthai_tt`; mốc `TTD03 Hoàn thành` của **đơn** (`DH-03`) là việc riêng, không thay `DA_TRA` của suất. |
| CI-18 | `TRE_GIO` là **cảnh báo hiển thị**, không chặn: suất còn `DANG_O` mà giờ server đã quá `gio_tra = MAX(pdd_ngay + kg_checkout)` (khung qua đêm cộng 1 ngày) ⇒ nhãn “Trễ trả phòng · X phút”, kèm bộ lọc `tre_gio=1`. Chỉ tính trên suất **đã nhận phòng, chưa trả**; suất `QUA_GIO` (no-show) không bị tính trễ trả. Trả phòng xong thì hết cảnh báo. |
| CI-19 | Huỷ trả phòng nhầm bằng `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi`: đưa `cko_luc/cko_ghi_chu/cko_ks_ma` về `NULL`, **giữ** dòng nhận phòng. Chỉ khi suất **đã trả** và **chưa có** nhận xét phòng của đúng suất đó (`danhgiaphong` theo `hdks_ma` + `phong_ma`); đã có đánh giá ⇒ `409`; chưa nhận/chưa trả ⇒ `404`. Suất đã trả phòng thì **không** huỷ nhận phòng được (`409`) — phải huỷ trả trước. |
| CI-20 | Trả phòng **không** đổi `hdks_trangthai_tt`, **không** hoàn tiền, **không** đổi phí sàn, **không** nhả tồn, **không** đổi payload khách hàng. Đánh giá (`DG-01`, `DG-16`): phòng của đơn mở đánh giá **ngay** khi suất của phòng đó đã trả; mục **dịch vụ / vệ sinh / phục vụ** mở khi **mọi** suất của đơn đã trả (hoặc khi ngày dùng đã qua như cũ). Dữ liệu trả phòng chỉ hiện ở màn khách sạn (`/hotel/le-tan`, chi tiết đơn, chi tiết ô tra cứu). |
| CI-21 | **Khai khách lưu trú** của từng suất: 1 dòng `checkin_khach` = 1 khách, PK `(hdks_ma, pdd_donvi, ckk_stt)`; `ckk_stt` = thứ tự khai (khách #1 là người đại diện). Mỗi khách **bắt buộc** đủ 8 trường: `ckk_hoten` (≤ 50), `ckk_loaigiayto` (`CCCD` mặc định / `HOCHIEU` / `KHAC`), `ckk_sogiayto` (≤ 20; CCCD đúng 12 chữ số, hộ chiếu 6–12 chữ/số, khác ≥ 3 ký tự), `ckk_ngaysinh` (`YYYY-MM-DD`, không ở tương lai), `ckk_gioitinh` (`NAM`/`NU`/`KHAC`), `ckk_quoctich` (≤ 50, mặc định “Việt Nam”), `ckk_quequan` và `ckk_thuongtru` (nhập tay, ≤ 200). Số khách của suất = **số khách đã khai**, 1..20. |
| CI-22 | Trong **một suất** không được trùng số giấy tờ (UNIQUE `(hdks_ma, pdd_donvi, ckk_sogiayto)`); trùng ⇒ `422`. Giai đoạn này **không** lưu ảnh giấy tờ, **không** xuất danh sách khách cho công an, **không** đối chiếu CSDL dân cư. |
| CI-23 | Khách ghi **cùng transaction** với dòng `checkin_hdks`; một khách sai ⇒ **không** suất nào được ghi. Huỷ nhận phòng xoá khách của suất theo FK `ON DELETE CASCADE`; huỷ trả phòng **không** đụng khách. Sửa khách là **thay toàn bộ** danh sách của suất, không lưu lịch sử sửa. |
| CI-24 | Sửa khách của suất **đang ở**: `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach` nhận `khach[]` (1..20, cùng ràng buộc `CI-21`/`CI-22`), xoá hết khách cũ rồi ghi lại và đặt `cki_so_khach` = số khách mới trong **một transaction**. Suất chưa nhận ⇒ `409`; suất đã trả phòng ⇒ `409` (phải huỷ trả trước, `CI-19`); đơn huỷ/hoàn tiền ⇒ `409`; đơn của khách sạn khác ⇒ `404`. |
| CI-25 | **Phạm vi hiển thị khách**: danh sách lễ tân chỉ trả `checkin.so_khach`, `checkin.khach_dai_dien` (tên khách #1) và cờ `da_khai_khach`, **không** trả số giấy tờ/ngày sinh/địa chỉ; chi tiết đơn màn khách sạn trả đủ danh sách khách của từng suất; chi tiết ô tra cứu trả tên đại diện + số khách và danh sách khách đã khai của đúng suất (`TON-28`). Suất nhận phòng trước migration `039` hiện “Chưa khai báo khách” (không backfill) và sửa được qua `CI-24`; màn khách **không** thấy bất kỳ trường nào (`CI-12`). |
| CI-26 | **Không cho khai quá sức chứa**: hộp thoại nhận phòng và hộp thoại sửa khách tắt nút **Thêm khách** khi số biểu mẫu đã bằng `MIN(phong_succhua, 20)` (phòng chưa khai sức chứa ⇒ 20), nhãn đổi thành `(tối đa N)`; hàm thuần `utils/leTan.js` → `soKhachToiDaSuat`. Hàm thêm khách ở page/hook cũng tự chặn để không lách được bằng bàn phím. Đây là **chặn ở giao diện**, không đổi hợp đồng API: server vẫn nhận tới 20 khách/suất và chỉ cảnh báo `VUOT_SUC_CHUA` (`CI-09`). |
| CI-27 | **Kiểm định dạng ngay trên giao diện**: với khách đã nhập số giấy tờ, kiểm `CCCD` đúng 12 chữ số, `HOCHIEU` 6–12 chữ/số, `KHAC` ≥ 3 ký tự; ngày sinh không được sau hôm nay (giờ máy). Sai ⇒ viền đỏ + câu báo dưới ô (`aria-invalid`, `aria-describedby`), trang **không** gửi request; lỗi chỉ hiện từ lần bấm **Xác nhận**/**Lưu khách** đầu tiên để không báo đỏ khi đang gõ. Hàm thuần `loiDinhDangKhach`; server **vẫn** kiểm lại toàn bộ (`E15`) — FE chỉ là lớp phụ, không thay validator. |
| CI-28 | **Hiện đủ chi tiết lỗi `422`**: khi response có `errors[]`, FE hiện từng lỗi kèm vị trí thay vì chỉ `message` chung “Dữ liệu không hợp lệ” — `suat[i].khach[j].field` ⇒ `Suất 1 · khách 2: CCCD phải gồm đúng 12 chữ số` (số suất lấy từ `don_vi` thật của request, không lấy index), `suat[i].field` ⇒ `Suất 1: …`, `khach[j].field` (nhánh `PUT .../khach`) ⇒ `Khách 2: …`. Hàm thuần `moTaLoiCheckin` / `moTaLoiKhach`. |
| CI-29 | **Giờ nhận/trả trên dòng + xem khách trong phòng**: mỗi dòng **đã nhận phòng** của bảng lễ tân hiện hai dòng giờ — `Nhận HH:MM` (thực tế `cki_luc`) và `Trả HH:MM` (thực tế `cko_luc`; chưa trả thì `HH:MM (dự kiến)` theo `gio_tra`); dòng **chưa nhận** phòng giữ nguyên, không hiện giờ rỗng. Bấm **bất kỳ chỗ nào trên dòng** (trừ ô tick, liên kết SĐT `tel:` và cột **Thao tác**) mở hộp thoại **Khách lưu trú của suất**: đầu hộp thoại có giờ nhận, giờ trả (thực tế/dự kiến), giờ hẹn, số khách/sức chứa và ghi chú nhận/trả; mỗi khách một thẻ đủ **8 trường** (`CI-21`). Dữ liệu khách lấy từ `GET /api/dat-phong-ks/:hdksMa` → `phongVatLy[].khach` khi mở (`CI-25`), **không** mở rộng `GET /api/le-tan`, không thêm endpoint; đang tải thì khung xương, lỗi thì nút **Thử lại**, suất chưa khai khách thì “Chưa khai báo khách”. Dòng bấm được bằng bàn phím (`Tab` + `Enter`/`Space`, có `aria-label`), con trỏ đổi thành bàn tay. Hook `useKhachSuat`, component `HopThoaiKhachSuat`. |
| CI-30 | **Cửa sổ nhận phòng**: chỉ nhận phòng từ mốc **sớm nhất** `MIN(phong_da_dat.pdd_ngay + phong_khung_gio.kg_checkin)` tới **trước** mốc **muộn nhất** `MAX(pdd_ngay + kg_checkout)` (khung qua đêm cộng 1 ngày) trên **mọi khung giờ của suất**, tính bằng **giờ server**, khoảng **nửa mở** `[nhan_tu, nhan_den)`: sớm hơn ⇒ `409 CONFLICT` `Suất N của đơn <mã>: chưa tới giờ nhận phòng (từ HH:MM DD/MM/YYYY)`; bằng/quá mốc trả ⇒ `409 CONFLICT` `Suất N của đơn <mã>: đã quá giờ trả phòng (HH:MM DD/MM/YYYY), không nhận phòng được`. Suất nhiều khung cách quãng (Sáng 1 + Sáng 2) vẫn nhận được trong khoảng giữa — cửa sổ là `min..max` của **suất**, không phải của ô đang xem. Thiếu mốc giờ (dữ liệu cũ/sai khung giờ) ⇒ **không chặn** (tránh khoá oan). `GET /api/le-tan` trả thêm 4 trường `nhan_tu`, `nhan_den`, `nhan_duoc`, `ly_do_khoa` (`CHUA_TOI` \| `QUA_GIO_RA` \| `null`); `GET /api/ton-phong-ks/chi-tiet` trả cùng 4 trường ở cấp `data` (`TON-26`); **không** đổi `nhan_trang_thai`/`trang_thai` nên lưới giữ nguyên nhãn/màu. FE khoá nút **Nhận phòng** + nêu lý do ở **cả ba nơi**: panel chi tiết ô, bảng + hộp thoại nhận phòng của chế độ danh sách, và `/hotel/le-tan`; hộp thoại còn chặn **Xác nhận** nếu có suất ngoài cửa sổ. Server vẫn là nơi chặn cuối (FE có thể đã cũ). |

#### 7.19.1. Lễ tân — nhận **lượt dùng dịch vụ** thực tế — `DVCI-01..DVCI-10`

Chốt 18/12/2026: `chitiethd_dvks` chỉ lưu **dòng tiền** của dịch vụ
(`cthd_dvks_soluong` lượt đã bán), không có chỗ ghi khách **đã tới dùng hay chưa**, nên màn
Lễ tân không trả lời được *hôm nay dịch vụ nào đã bán cho đơn nào, khách dùng mấy lượt, còn
mấy lượt*. Bổ sung bảng `checkin_dvks` (migration `046_checkin_dvks.sql`, người dùng tự chạy,
AI không chạy DDL — `DB-RO-03..05`) và **tab Dịch vụ** trên `/hotel/le-tan`. Hợp đồng chi
tiết: `docs/use-cases/UC-KS-CHECKINDV-01.md`. Hằng số:
`backend/src/shared/constants/checkinDvks.js`; hàm thuần:
`backend/src/shared/utils/checkinDvks.js`, `frontend/src/utils/dichVuLeTan.js`.

| Mã | Quy tắc |
|---|---|
| DVCI-01 | Đơn vị nhận dịch vụ là **lượt**: 1 dòng `checkin_dvks` = 1 lần khách dùng dịch vụ của dòng `chitiethd_dvks (hdks_ma, dvks_ma, cthd_dvks_ngay)`. `cdv_donvi` chạy `1..cthd_dvks_soluong`; PK `(hdks_ma, dvks_ma, cdv_ngay, cdv_donvi)` chặn nhận trùng một lượt. Dòng dịch vụ vẫn là đơn vị tiền (`cthd_dvks_thanhtien`), **không** tách mỗi lượt thành một dòng tiền. |
| DVCI-02 | `cdv_luc` = **giờ server** (`now()` trong câu INSERT); `cdv_ks_ma` lấy từ token (`getHotelId`), cho `NULL` khi khách sạn bị xoá; `cdv_ghi_chu` ≤ 500 ký tự sau trim, dùng chung cho mọi dòng của một lượt nhận. Không nhận thời điểm từ client. |
| DVCI-03 | Chỉ nhận/huỷ được khi: đơn thuộc **đúng khách sạn trong token** (khác ⇒ `404`); `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`; trạng thái mới nhất trong `chitiettrangthai_hdks` khác `TTD02`; chưa hoàn tiền. Đơn huỷ/hoàn tiền/chưa thanh toán ⇒ `409`. **Không** đòi hỏi đã nhận phòng: dịch vụ dùng được độc lập với `checkin_hdks` (`CI`). |
| DVCI-04 | Nhận/huỷ dịch vụ **chỉ** ghi/xoá `checkin_dvks`; **không** đổi `chitiethd_dvks`, `dichvutonngay`, `hoadonkhachsan`, `chitiettrangthai_hdks`, tiền, phí sàn, tồn dịch vụ hay trạng thái đơn. Huỷ nhận nhầm là **xoá cứng** (không đánh dấu huỷ), không lưu lịch sử. |
| DVCI-05 | Trạng thái dòng **suy ra, không lưu**, tính **trong SQL** (`checkinDvksModel`) bằng giờ server để lọc/sắp xếp/phân trang dùng đúng một nguồn: `DA_DUNG` (đã dùng đủ `cthd_dvks_soluong`), `CHUA_DUNG` (giờ server trước khung phục vụ), `QUA_GIO` (đã bằng/quá giờ kết thúc mà chưa dùng đủ), `DANG_DUNG` (trong khung và còn lượt). Thứ tự ưu tiên đúng như trên. |
| DVCI-06 | **Đúng ngày, đúng khung giờ**: chỉ nhận khi `cdv_ngay` = ngày của dòng = **hôm nay theo giờ server** và giờ server nằm trong `[dvks_khunggiobatdauphucvu, dvks_khunggiothoiphucvu)` (thiếu giờ ⇒ coi như `00:00–23:59`). Sai ngày ⇒ `409` “chỉ nhận đúng ngày”; trước giờ ⇒ `409` chưa tới giờ phục vụ; bằng/quá giờ kết thúc ⇒ `409` đã quá giờ phục vụ. **Không** có ghi đè, không nhận bù hôm qua/hôm sau. |
| DVCI-07 | Chọn **nhiều dòng** của **một đơn** rồi lưu **một lần**: `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin` nhận `dong[]` (1..20 phần tử `{ dvksMa, ngay, soLuong }`), ghi trong **một transaction** — một dòng lỗi thì **không** dòng nào được ghi. Dòng lặp `(dvksMa, ngày)` trong cùng request ⇒ `422`; dòng không thuộc đơn / sai ngày của dòng ⇒ `422`; `soLuong` > số lượt còn lại ⇒ `409`. Mỗi dòng nhận các số thứ tự lượt **trống nhỏ nhất** nên huỷ lượt giữa vẫn dùng lại được số đó. |
| DVCI-08 | Giới hạn dữ liệu: `soLuong` nguyên `1..1000` (`DVCI_SO_LUOT_TOI_DA`, trần kỹ thuật) nhưng **luôn kẹp** theo `cthd_dvks_soluong - đã dùng`; tối đa 20 dòng/lượt (`DVCI_SO_DONG_TOI_DA`); ghi chú ≤ 500. Vượt ⇒ `422`; tranh chấp hai lễ tân cùng nhận một lượt ⇒ lỗi PK `23505` được map thành `409` thay vì `500`. |
| DVCI-09 | Huỷ **một lượt** đã nhận nhầm: `DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi`, chỉ khi `cdv_ngay` = **hôm nay** (giờ server) và đơn còn hiệu lực (`DVCI-03`) — **không** phụ thuộc khung giờ phục vụ để còn sửa được sau giờ đóng cửa. Lượt/dòng không tồn tại ⇒ `404`; khác ngày ⇒ `409`. |
| DVCI-10 | **Phạm vi hiển thị**: màn lễ tân thấy `so_luot`, `da_dung`, `con_lai`, trạng thái, danh sách lượt (`don_vi`, `luc`, `ghi_chu`) của đơn mình; chi tiết đơn màn khách sạn thêm cột **Đã dùng** (`da_dung/so_luot`) và `con_lai`. Màn **khách** chỉ thấy `đã dùng / tổng` của dòng dịch vụ (`GET /api/auth/customer/orders/:hdksMa`), **không** thấy `cdv_ghi_chu`, `cdv_ks_ma`, giờ nhận từng lượt hay trạng thái nội bộ. Danh sách phân trang **phía server** (mặc định 20, tối đa 100) và chỉ trong cửa sổ ngày **hôm qua .. hôm nay + 30**. |

### 7.20. Thống kê doanh thu & nhận xét của khách sạn — `TK-01..TK-16`

Chốt 18/12/2026. Chỉ actor `khachsan`; hợp đồng chi tiết ở
`docs/use-cases/UC-KS-THONGKE-01.md` (doanh thu) và `UC-KS-THONGKE-02.md` (nhận xét).

| Mã | Quy tắc |
|---|---|
| TK-01 | Mọi endpoint thống kê dùng `verifyToken` + `requireRole('hotel')`; `ks_ma` **chỉ** lấy từ token (`getHotelId`), không nhận từ query/body. Chỉ đọc dữ liệu của chính khách sạn. Quản trị sàn đọc qua route riêng `/api/thong-ke-san/*` (`requireRole('admin')`, `UC-ADM-THONGKE-01`), cũng chỉ đọc; `ksMa` do validator sàn kiểm tồn tại. |
| TK-02 | Mốc thời gian doanh thu = ngày khách thanh toán `thanhtoan_hdks.tt_thoidiemtt`; đơn chưa thanh toán lấy ngày lập `hoadonkhachsan.hdks_thoidiemlaphd`. Không đổi cấu trúc CSDL. Mỗi đơn có tối đa một dòng `DA_THANH_TOAN` (partial unique index `015`), nên phép nối không nhân dòng. |
| TK-03 | **Hai** cách tính trên **dòng hóa đơn**, đều nhân `soluong`: `ks_nhan = SUM(giathue × SL)` = **khách sạn thực nhận sau khi trả phí sàn** (khách chuyển `dongia` vào tài khoản khách sạn, sau đó sàn thu lại `dongia − giathue`); `khach_tra = SUM(dongia × SL)` = số tiền khách đã chuyển. **Không có** cách thứ ba “sau phí sàn”: nó **chính là** `ks_nhan`, trừ thêm `SUM((dongia − giathue) × SL)` là **trừ phí sàn hai lần** (sai). Mặc định `ks_nhan`. Alias cũ `sau_phi`, `khach_san_nhan` vẫn nhận và quy về `ks_nhan` (`ALIAS_CHE_DO`). Công thức nằm **một chỗ**: `backend/src/models/khachsan/thongKeKSModel.js` (`MONEY`); FE chỉ hiển thị, **cấm** tự tính lại. |
| TK-04 | `trangThai` của hóa đơn: `da_tt` = `hdks_trangthai_tt = 'DA_THANH_TOAN'` (mặc định, **lựa chọn duy nhất trên giao diện**); `chua_tt` giữ tham số cho link cũ nhưng điều kiện là **`FALSE`** (đơn chưa trả tiền chỉ sống 2 phút rồi bị xoá cứng — `TT-03`, nên không còn hóa đơn chưa thanh toán); `tat_ca` = `'DA_THANH_TOAN'` và **không** gồm hóa đơn `HOAN_TIEN`/`HUY`. FE **không** vẽ hai lựa chọn chết này, chỉ ghi “Chỉ tính hóa đơn đã thanh toán”. `tam_tinh` luôn `false` vì mọi số liệu là tiền thật. |
| TK-05 | Doanh thu phòng lấy từ `chitiethd_phong` theo `phong_ma`; doanh thu dịch vụ từ `chitiethd_dvks` theo `dvks_ma`. Không cộng `phuphi_hdks` và không trừ hoàn tiền trong giai đoạn này. |
| TK-06 | Phân tích theo **khu**: phòng lấy `phong.tang_stt → tang.khu_ma`; dịch vụ lấy `dichvuks_khu`. Dịch vụ gắn **đúng một** khu mới gán khu đó; nhiều khu ⇒ `NHIEU_KHU`; chưa gắn ⇒ `CHUA_XEP_KHU`. Tổng doanh thu vẫn khớp tổng quan. |
| TK-07 | “Danh mục phòng” = `danhmucphong` (`dmp_ma`), “Loại phòng” = `loaiphong` (`lp_ma`) — **hai bảng riêng**, hai nhóm riêng. Không gộp chung một nhóm. |
| TK-08 | Bảng theo thời gian và theo nhóm đều **phân trang phía server** (`page`, `pageSize` mặc định 20, tối đa 100); đổi bộ lọc/nhóm về trang 1. Cấm tải hết rồi cắt trang (`FE-PAG-01..14`). |
| TK-09 | Nhận xét thống kê gồm **4 loại độc lập**: phòng, dịch vụ, vệ sinh, phục vụ. Vệ sinh/phục vụ là cấp khách sạn, **không** gắn khu/phòng/dịch vụ: khi lọc `khuMa`/`phongMa` hai loại này bị ẩn; bỏ lọc (“Toàn khách sạn”) thì hiện lại. Nhóm `khu` chỉ tính nhận xét phòng/dịch vụ. |
| TK-10 | Trang thống kê **chỉ đọc**: không có endpoint phản hồi/xoá trong trang thống kê. Phản hồi nhận xét vẫn ở `/hotel/danh-gia` (`UC-KS-DANHGIA-02`). |
| TK-11 | Hai trang thống kê dùng route `React.lazy` + `Suspense` + skeleton giữ chỗ; có đủ trạng thái loading / rỗng / lỗi (kèm nút thử lại); mọi bảng cuộn trong khung `overflow-x-auto`, cột đầu dính; dùng `min-h-dvh` và co giãn 320–3440px (`FE-RSP-01..18`, `FE-LZY-01..08`). |
| TK-12 | **Không** thêm thư viện biểu đồ. Số liệu trình bày dạng bảng số và thanh/vạch **CSS thuần** (tỷ lệ phản hồi, điểm 5 vạch); đơn vị đồng, định dạng `vi-VN`. Màu theo ngưỡng điểm (≥4 / ≥3 / <3) luôn **kèm số**, không truyền đạt chỉ bằng màu. |
| TK-13 | Ngày trên URL/response dùng `YYYY-MM-DD`; không dùng `toISOString()` để cắt ngày (lệch múi giờ). Tổng hợp theo kỳ bằng `to_char` trong SQL. |
| TK-14 | Bộ lọc phải khớp giữa thẻ tổng quan và hai bảng bên dưới (cùng tham số); dropdown khu/phòng/dịch vụ lấy từ `GET /api/thong-ke-ks/loc-danh-gia`, giới hạn số dòng và lọc phòng/dịch vụ theo khu/danh mục đã chọn. |
| TK-15 | Chiều phân tích `nhom=khach_san` (18/12/2026): gom theo `hoadonkhachsan.ks_ma`, nhãn lấy `khachsan.ks_ten`; **không** lọc loại dòng nên mỗi khách sạn một dòng gồm cả phòng + dịch vụ. Chỉ màn sàn vẽ lựa chọn “Khách sạn”; màn khách sạn không vẽ nhưng API vẫn nhận và trả đúng **một** dòng của chính khách sạn. Khi gộp toàn sàn, nhãn **không** ghép lặp tên khách sạn (khác các nhóm khu/phòng/dịch vụ). |
| TK-16 | **Bộ lọc trang thống kê nhận xét nằm trên URL** (`tuNgay`, `denNgay`, `loai`, `sao`, `tt`, `khuMa`, `phongMa`, `dvksMa`, `dmdvksMa`, `nhomTg`, `nhomPt`; trang sàn thêm `ksMa`) và **áp dụng ngay** khi bấm chip/đổi ô — **không** còn nút “Áp dụng”. Đổi lọc xoá `tPage`/`gPage` (về trang 1); F5, back/forward và chia sẻ liên kết giữ đúng bộ lọc; giá trị mặc định không ghi lên URL. Chip **đếm** lấy từ `tong_quan` cùng bộ lọc (không thêm request); không có số đếm cho “số sao”. Bảng đổi thành **thẻ dọc dưới 640px** (không cuộn ngang), từ 640px là bảng và chỉ hiện cột cốt lõi, từ 1024px đủ cột. Bấm kỳ/nhóm mở `/hotel/danh-gia` **đã lọc sẵn** (trang sàn không có màn danh sách nhận xét nên không gắn liên kết). Trang nhận xét đọc đúng các tham số đó, hiện chip “Đang lọc theo” + “Xoá bộ lọc”. |

### 7.21. Giữ chỗ 2 phút, không có đơn khi chưa trả tiền & sổ lần thanh toán — `TT-01..TT-14`

Chốt 18/12/2026 (thay quy tắc giữ chỗ 15 phút của `015`): khách đặt phòng **chỉ thật sự có
đơn khi tiền đã về**. Trong 2 phút giữ chỗ, hệ thống vẫn cần một đơn tạm để khoá tồn phòng
(`phong_ton_ngay`, `phong_da_dat`) — nhưng đơn đó **bị ẩn hoàn toàn** và **bị xoá cứng** khi
khách đóng hộp thoại QR, khi hết hạn, hoặc khi không có tiền.

Hợp đồng chi tiết: `docs/use-cases/UC-KH-THANHTOAN-01.md` (luồng khách + webhook),
`docs/use-cases/UC-KS-CHUYENTIENTRE-01.md` (tab của khách sạn),
`docs/use-cases/UC-KH-DATPHONG-03.md` (popup đặt phòng). Bảng mới: migration
`040_lan_thanh_toan.sql` (đã chạy trên DB dev 18/12/2026 — người dùng tự chạy, AI không chạy DDL,
`DB-RO-03..05`).
Hằng số: `backend/src/shared/constants/thanhToan.js` (`GIU_CHO_PHUT = 2`).

| Mã | Quy tắc |
|---|---|
| TT-01 | Mỗi lần cấp mã QR ghi **một** dòng `lan_thanh_toan` (sổ lần thanh toán) và mã `TT########` sinh từ chính bảng này (`nextCodeWithLock(client, 'TT', 'lan_thanh_toan', 'ltt_ma', 8)`) ⇒ **không bao giờ tái sử dụng**, kể cả khi đơn tạm bị xoá. `thanhtoan_hdks.tt_ma` là FK trỏ `lan_thanh_toan.ltt_ma`, nên không thể có giao dịch QR nằm ngoài sổ. Mã `HD` của đơn tạm thì **được** tái sử dụng (chỉ là số hiển thị, không dùng để khớp tiền) — chấp nhận khoảng trống trong dãy `HD`. |
| TT-02 | Giữ chỗ đúng **2 phút** (`GIU_CHO_PHUT = 2`): `hoadonkhachsan.hdks_hanthanhtoan = lan_thanh_toan.ltt_han = now() + interval '2 minutes'`, cùng một mốc. Không đổi hạn QR của **phiếu phí sàn** (`PHISAN-13` vẫn 15 phút — nghiệp vụ khác). Đồng hồ đếm ngược ở FE đọc `het_han_luc` của server, không tự đặt lại mốc. |
| TT-03 | Đơn `CHUA_THANH_TOAN` là **đơn tạm**, không phải đơn của khách: **ẩn** khỏi `GET /api/auth/customer/orders` (danh sách của khách), `GET /api/dat-phong-ks` (danh sách của khách sạn), `GET /api/le-tan` (lễ tân) và mọi bảng thống kê doanh thu. Chỉ hiện ở **lưới tồn phòng** dưới dạng ô `GIU_CHO` (`TON-13`) và ở `GET /api/auth/customer/orders/:hdksMa` khi **chính** khách đang mở hộp thoại QR. Sau khi `DA_THANH_TOAN` đơn hiện bình thường ở mọi màn. |
| TT-04 | Đóng hộp thoại QR khi **chưa** có tiền (nút **X**, `Esc`, bấm nền, nút **Huỷ**) ⇒ huỷ **ngay**, không chờ hết hạn: `POST /api/auth/customer/orders/:hdksMa/cancel` xoá **cứng** đơn tạm (hoàn `phong_ton_ngay`/`dichvutonngay`, xoá `phong_da_dat`) trong **một transaction**, rồi đặt `lan_thanh_toan.ltt_trangthai = 'DA_HUY'`. Sau đó **không còn** dòng nào trong `hoadonkhachsan` cho lần đặt đó. Gọi lại nhiều lần vẫn `200` (idempotent). |
| TT-05 | Hết **2 phút** ⇒ FE tự đóng hộp thoại và gọi đúng endpoint huỷ của `TT-04`; BE **cũng** tự dọn (lazy sweep `quetDonQuaHan`) mỗi khi đọc danh sách/chi tiết/tạo QR ⇒ dòng sổ sang `HET_HAN`. Không có tiến trình nền (chưa duyệt thêm thư viện); trễ tối đa bằng lần đọc kế tiếp. |
| TT-06 | Xoá đơn tạm kéo theo `thanhtoan_hdks` (FK `ON DELETE CASCADE`) nhưng **không** xoá `lan_thanh_toan`: mã, số tiền, nội dung, tên/SĐT khách, mô tả đơn còn **vĩnh viễn** để đối soát và để webhook về muộn còn chỗ bám (`TT-08`). |
| TT-07 | Tiền về khi đơn tạm **còn tồn tại** và còn hạn ⇒ luồng thanh toán bình thường: `thanhtoan_hdks` + `hoadonkhachsan` sang `DA_THANH_TOAN`, đồng thời sổ ghi `ltt_trangthai = 'DA_THANH_TOAN'`, `ltt_thoidiemtt`, `ltt_sotiennhan`, `ltt_sepay_id`. |
| TT-08 | Tiền về khi đơn tạm **đã bị xoá** / đã `HET_HAN` / đã `DA_HUY` ⇒ **không** tạo đơn, **không** hồi sinh đơn, **không** đổi `phong_ton_ngay`/`phong_da_dat`, **không** chiếm phòng: sổ sang `ltt_trangthai = 'TRA_TRE'`, lưu `ltt_sepay_id`, `ltt_sotiennhan`, `ltt_thoidiemtt`, kết quả webhook `TRA_TRE`; khách sạn xử lý ở tab **Chuyển tiền trễ** (`TT-09`). |
| TT-09 | Tab **Chuyển tiền trễ** `/hotel/chuyen-tien-tre` (nhóm menu **Quản lý kinh doanh**, tách khỏi **Đơn đặt phòng**): `GET /api/chuyen-tien-tre-ks` phân trang **phía server** (`page`/`pageSize` mặc định 20, tối đa 100), lọc `trangThai` (`TRA_TRE` mặc định / `DA_HOAN_TIEN` / `BO_QUA` / `TAT_CA`), tìm `q` theo mã `TT`, mã đơn tạm, tên khách, SĐT. Mỗi dòng trả mã `TT`, `hdks_ma`, khách, SĐT, `ltt_sotien`, `ltt_noidung`, `ltt_han`, `ltt_thoidiemtt`, `ltt_sotiennhan`, `ltt_mota`, `ltt_trangthai`, `ltt_ghichu`. **Không** có nút tạo đơn lại từ dòng tiền trễ. |
| TT-10 | Khách sạn đánh dấu `DA_HOAN_TIEN` hoặc `BO_QUA` kèm ghi chú ≤ 500 ký tự bằng `PATCH /api/chuyen-tien-tre-ks/:lttMa`; chỉ đổi được dòng `TRA_TRE` (dòng đã xử lý ⇒ `409`), lưu `ltt_ghichu` + `ltt_xulyluc`. Đơn tạm **không** được hồi sinh trong mọi trường hợp. |
| TT-11 | Chống trùng theo **giao dịch SePay**: `uq_ltt_sepay` (`ltt_sepay_id`) + `webhook_sepay_log.whl_sepay_id` UNIQUE. Gửi lại **cùng** giao dịch ⇒ `TRUNG`, không cộng tiền lần hai. Một giao dịch **khác** về sau khi dòng đã `DA_HOAN_TIEN`/`BO_QUA` ⇒ đưa dòng về `TRA_TRE` (giữ `ltt_ghichu` cũ, nối thêm ghi chú hệ thống) để khách sạn xử lý tiếp. |
| TT-12 | VietQR là **ảnh tĩnh** nên không có cách chặn khách chuyển tiền sau khi hết hạn ở tầng ngân hàng; hạn 2 phút chỉ là hạn **giữ phòng**, không phải hạn huỷ giao dịch. Đây là **hạn chế đã biết**; tab **Chuyển tiền trễ** (`TT-09`) là biện pháp bù. Không thêm cổng thanh toán/thư viện mới. |
| TT-13 | Không đổi cấu trúc `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks`, `phong_ton_ngay`, `phong_da_dat`; `thanhtoan_hdks` chỉ **thêm FK** `tt_ma` (migration `040`). Luồng giữ chỗ **không** thêm trạng thái `trangthaidon`: đơn tạm bị **xoá cứng** nên không cần trạng thái huỷ, dòng lịch sử `chitiettrangthai_hdks` của đơn tạm cũng bị xoá theo (không giữ lại lịch sử của một đơn chưa từng tồn tại). Ngoại lệ nằm ngoài luồng này: `TTD03 Hoàn thành` do migration `050` (chỉ DML) thêm cho đơn đã kết thúc — `DH-01..DH-06`. |
| TT-14 | Phân quyền: mọi endpoint của tab dùng `verifyToken` + `requireRole('hotel')`, `ks_ma` **chỉ** lấy từ token (`getHotelId`) — không nhận từ query/body, đơn/sổ của khách sạn khác ⇒ `404`. Khách **không** có endpoint đọc `lan_thanh_toan`; payload của khách (`GET .../orders/:hdksMa`) **không** thêm khoá nào về sổ thanh toán. |


### 7.22. Trạng thái `TTD03 Hoàn thành` và liên kết phòng ở màn khách — `DH-01..DH-06`

Chốt 20/12/2026 (bổ sung ngoại lệ cho `CI-12`, `CI-17`, `DG-01`, `TT-13`): đơn phải có **điểm
kết thúc**, nếu không khách thấy đơn đã trả phòng nằm mãi ở “Đã đặt”. `TTD03` là **dữ liệu**
trong `trangthaidon` **và** mốc thật trong `chitiettrangthai_hdks` — không suy ra lúc đọc.
Migration: `backend/db/migrations/050_trang_thai_hoan_thanh.sql` (chỉ DML + backfill; người dùng
tự chạy, `DB-RO-03..05`). Hằng số: `backend/src/shared/constants/thanhToan.js`
(`TTD_HOAN_THANH`, `GHI_CHU_HE_THONG_TTD03`).

| Mã | Quy tắc |
|---|---|
| DH-01 | Chi tiết đơn của khách trả **tên hạng phòng** cho từng dòng (`phong[].phong_ten`) để khách biết mình đã đặt phòng nào. Vẫn **không** trả `phong_so`, phòng vật lý, giờ nhận/trả thực tế, khách lưu trú và `giathue` (`CI-12`, `TT-14`). Hai màn dùng chung `toDonChiTiet`: `phong_ten` + `cong_khai` trả cho **cả hai**, `phong_so`/`giathue` chỉ màn khách sạn. |
| DH-02 | FE chỉ tạo liên kết `/phong/:phongMa` (tab mới, `rel="noreferrer"`) khi `cong_khai = true` — cùng điều kiện `WHERE_PHONG_CONG_KHAI` của trang phòng công khai, nên không bao giờ có link 404. Phòng đã ngừng nhận đặt (`cong_khai = false`) ⇒ hiện tên + biểu tượng khoá kèm chú thích, không có link. |
| DH-03 | Trả phòng **đủ mọi suất** của đơn (`checkin_hdks.cko_luc` không còn suất nào `NULL`, tính cả suất chưa nhận) ⇒ ghi mốc `TTD03` trong **cùng transaction** với lần trả phòng, ghi chú bắt đầu bằng `GHI_CHU_HE_THONG_TTD03`. Bỏ qua khi đơn đã ở `TTD03`; `INSERT … WHERE EXISTS (SELECT 1 FROM trangthaidon …)` để admin xoá mã trong danh mục thì luồng trả phòng không gãy vì FK. |
| DH-04 | Đơn `DA_THANH_TOAN`, trạng thái mới nhất **khác** `TTD02`, **có** suất phòng và `MAX(chitiethd_phong.cthd_phong_ngay) < CURRENT_DATE` ⇒ `TTD03` **kể cả khi chưa trả suất nào** (`danhDauHoanThanhQuaNgay`). Quét **lazy** trên đường đọc qua `quetDonQuaHan` (cùng chỗ `TT-05`), idempotent bằng `NOT EXISTS` mốc `TTD03`; không có tiến trình nền. Mốc “ngày đã qua” giống `DG-01`(b) nên nhãn và quyền đánh giá không lệch. |
| DH-05 | Huỷ trả phòng ⇒ xoá **chỉ** mốc `TTD03` do hệ thống ghi (theo tiền tố ghi chú), giữ mốc người dùng nhập. Nếu đơn đã qua ngày thì lần quét kế tiếp ghi lại `TTD03` — đúng `DH-04`, không có trạng thái “nửa hoàn thành”. |
| DH-06 | `GET /api/auth/customer/orders` nhận thêm `ttd` (1..10 ký tự `[A-Za-z0-9_]`); mã sai định dạng ⇒ `422`, mã đúng định dạng nhưng không tồn tại ⇒ danh sách rỗng. Bộ lọc ở FE lấy từ `GET /api/trang-thai-don/lookup` (trạng thái là **dữ liệu** nên `TTD03` tự xuất hiện), đổi bộ lọc ⇒ về trang 1; `total` do server tính theo đúng bộ lọc. Màn **khách sạn** giữ nguyên bộ lọc hiện có (đã có `ttd` từ trước). |

## 8. Quy tắc Frontend

### 8.1. `axiosClient`

```js
// src/config/axiosClient.js
import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = /\/auth\/(login|register)/.test(error.config?.url || '');
    if (status === 401 && !isAuthCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      const role = (() => {
        try { return JSON.parse(localStorage.getItem('user') || '{}').role; } catch { return null; }
      })();
      window.location.replace(role === 'hotel' ? '/hotel/login' : '/admin/login');
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
```

| Mã | Quy tắc |
|---|---|
| FE-AX-01 | `baseURL` đọc từ `VITE_API_URL`; giá trị mặc định **phải khớp** port backend. |
| FE-AX-02 | Không set `Cache-Control/Pragma` thủ công; để HTTP cache xử lý. |
| FE-AX-03 | Chỉ 1 instance axios cho toàn app. |
| FE-AX-04 | Interceptor 401 chỉ redirect, không hiển thị toast (tránh spam). |
| FE-AX-05 | Không refresh token tự động khi backend chưa hỗ trợ refresh. |
| FE-AX-06 | Không log config/headers (chứa token). |

### 8.2. Services

```js
// src/services/san/tinhService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const tinhService = {
  getAll: () => axiosClient.get('/tinh').then(unwrap),
  getById: (id) => axiosClient.get(`/tinh/${id}`).then(unwrap),
  create: (payload) => axiosClient.post('/tinh', payload).then(unwrap),
  update: (id, payload) => axiosClient.put(`/tinh/${id}`, payload).then(unwrap),
  remove: (id) => axiosClient.delete(`/tinh/${id}`).then(unwrap),
};
```

| Mã | Quy tắc |
|---|---|
| FE-SV-01 | Service chỉ chứa 1 dòng/1 endpoint; không `if`, không `try/catch`. |
| FE-SV-02 | Tên hàm khớp method: `getAll/getById/create/update/remove`. |
| FE-SV-03 | Luôn `unwrap` để trả payload sạch. |
| FE-SV-04 | Không đặt tên `delete` (từ khóa); dùng `remove`. |
| FE-SV-05 | Không format dữ liệu trong service; format ở hook/util. |
| FE-SV-06 | Named export, không default export. |
| FE-SV-07 | Không gọi service này từ service khác (tránh tầng ẩn). |

### 8.3. Hooks

```js
// src/hooks/useTinhList.js
import { useCallback, useEffect, useState } from 'react';
import { tinhService } from '../services/san/tinhService';
import { toApiError } from '../config/http';

export function useTinhList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await tinhService.getAll());
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { items, loading, error, reload };
}
```

| Mã | Quy tắc |
|---|---|
| FE-HK-01 | Hook chỉ trả state + hàm; không trả JSX. |
| FE-HK-02 | Mọi hook async phải có `loading`, `error`, `reload`. |
| FE-HK-03 | Hàm tải dữ liệu bọc `useCallback` để dùng được trong `useEffect`. |
| FE-HK-04 | Không gọi API trong `useEffect` trực tiếp; gọi qua hàm `useCallback`. |
| FE-HK-05 | Hook dưới 120 dòng; quá → tách hook con. |
| FE-HK-06 | Tên hook bắt đầu bằng `use`. |

### 8.4. Contexts

| Mã | Quy tắc |
|---|---|
| FE-CTX-01 | Chỉ dùng context cho state **toàn cục thật**: auth, theme, thông báo. |
| FE-CTX-02 | Không đưa danh sách CRUD vào context. |
| FE-CTX-03 | Context phải export `use<Name>()` kèm kiểm tra provider. |
| FE-CTX-04 | Không lưu token trong state React nếu đã lưu localStorage (tránh lệch). |
| FE-CTX-05 | `AuthContext` là nơi duy nhất đọc/ghi `user`, `token`. |

### 8.5. Components

| Mã | Quy tắc |
|---|---|
| FE-CP-01 | Component chỉ nhận props và render; không gọi API. |
| FE-CP-02 | Component dùng chung đặt ở `components/common/`; component đặc thù actor đặt ở `components/<actor>/`. |
| FE-CP-03 | Không import component của actor khác (trừ `common`). |
| FE-CP-04 | Props phải có giá trị mặc định hợp lý; không `undefined` lan ra UI. |
| FE-CP-05 | Callback đặt tên `onXxx`; prop dữ liệu đặt tên danh từ. |
| FE-CP-06 | Không dùng `index` làm `key` cho danh sách có thao tác xóa/sửa. |
| FE-CP-07 | Component > 150 dòng ⇒ tách nhỏ. |
| FE-CP-08 | Không style bằng inline object trừ giá trị động. |
| FE-CP-09 | Bảng dùng chung (`CrudDataTable`) chỉ render cột "Thao tác" khi có `onEdit` hoặc `onDelete`; trang tự khai báo cột hành động riêng thì **không** truyền 2 prop này. **Cấm** 2 header/cột "Thao tác" trong cùng bảng. |

### 8.6. Pages

| Mã | Quy tắc |
|---|---|
| FE-PG-01 | Page là nơi duy nhất được lắp hook + component + modal/drawer. |
| FE-PG-02 | Page không gọi axios/service trực tiếp. |
| FE-PG-03 | Page xử lý 3 trạng thái: loading / rỗng / lỗi. |
| FE-PG-04 | Page không chứa logic tính toán phức tạp; đưa vào hook/util. |
| FE-PG-05 | Mỗi page map với 1 route; không page "dùng chung" mơ hồ. |
| FE-PG-06 | Page ≤ 300 dòng; vượt ⇒ tách section component. |

### 8.7. Routes & guard

```jsx
// src/routes/AdminRoutes.jsx
import { Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AdminDashboard from '../pages/admin/Dashboard';

export default function AdminRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
      <Route path="/admin" element={<AdminDashboard />}>
        <Route index element={<AdminHome />} />
        <Route path="tinh-xa" element={<TinhXaCRUD />} />
      </Route>
    </Route>
  );
}
```

| Mã | Quy tắc |
|---|---|
| FE-RT-01 | Mỗi nhánh actor có file route riêng, export **component** (không gọi hàm). |
| FE-RT-02 | `AppRoutes` lắp `<AdminRoutes />`, `<HotelRoutes />`, `<AuthRoutes />`. |
| FE-RT-03 | Route bảo vệ bọc bằng `<ProtectedRoute allowedRoles={[...]} />`. |
| FE-RT-04 | `ProtectedRoute` chỉ chặn UI; **quyền thật do backend quyết định**. |
| FE-RT-05 | Route 404 đặt cuối cùng. |
| FE-RT-06 | Path kebab-case, tiếng Việt không dấu: `/admin/trang-thai-don`. |
| FE-RT-07 | Không hard-code đường dẫn trong component; đặt hằng `ROUTES`. |

### 8.8. Layouts

| Mã | Quy tắc |
|---|---|
| FE-LT-01 | Layout chỉ dựng khung + `<Outlet/>`. |
| FE-LT-02 | Menu cấu hình bằng mảng `{title, path, children}` truyền vào layout. |
| FE-LT-03 | Layout không gọi API; nhận `user` từ context. |
| FE-LT-04 | Responsive: mobile drawer, desktop sidebar thu gọn. |

### 8.9. Styling (Tailwind)

| Mã | Quy tắc |
|---|---|
| FE-ST-01 | Dùng token trong `tailwind.config.js` (`primary`, `surface`, `on-surface`...). |
| FE-ST-02 | Không hard-code mã màu mới nếu token đã có. |
| FE-ST-03 | Không dùng `!important`; không `style={{}}` cho layout tĩnh. |
| FE-ST-04 | Class dài > 15 token ⇒ tách component hoặc dùng `clsx`/mảng nối chuỗi. |
| FE-ST-05 | Không CSS toàn cục ngoài `index.css`/`global.css`. |
| FE-ST-06 | Spacing theo thang 4px (`p-4`, `gap-2`), không số lẻ tùy tiện. |
| FE-ST-07 | Dark mode (nếu có) dùng `dark:` — không nhân đôi component. |

### 8.10. Form

| Mã | Quy tắc |
|---|---|
| FE-FM-01 | Form state cục bộ trong page/component, khởi tạo đủ field. |
| FE-FM-02 | Mỗi input có `name`, `value`, `onChange`, `label` liên kết (`htmlFor`/`id`). |
| FE-FM-03 | Validate phía client chỉ để UX; backend vẫn validate lại. |
| FE-FM-04 | Nút submit disable khi đang gửi; chống double submit. |
| FE-FM-05 | Hiển thị lỗi cạnh field hoặc trong drawer, không `alert` trừ trường hợp khẩn. |
| FE-FM-06 | Sau khi lưu: đóng drawer + toast + reload danh sách. |
| FE-FM-07 | Không reset form khi đang lỗi (giữ dữ liệu người dùng nhập). |

### 8.11. Trạng thái UI bắt buộc

Mỗi màn hình danh sách/chi tiết MUST có:

| Trạng thái | Cách thể hiện |
|---|---|
| Loading | Skeleton hoặc spinner, không nháy layout |
| Rỗng | `EmptyState` có icon + mô tả + nút hành động |
| Lỗi | Thông báo + nút "Thử lại" |
| Không có quyền | Ẩn nút hoặc trang 403 |

### 8.12. Toast & xác nhận

| Mã | Quy tắc |
|---|---|
| FE-NT-01 | Thành công dùng `ToastNotification`, không `alert`. |
| FE-NT-02 | Lỗi nghiệp vụ hiển thị message từ backend. |
| FE-NT-03 | Xóa dùng `ConfirmDialog`/`window.confirm` thống nhất một kiểu. |
| FE-NT-04 | Toast tự ẩn 3 giây; không chồng quá 3 toast. |

### 8.13. Hiệu năng frontend

| Mã | Quy tắc |
|---|---|
| FE-PF-01 | Danh sách > 100 dòng: phân trang hoặc virtualization. |
| FE-PF-02 | Ảnh: `loading="lazy"`, `width/height` cố định. |
| FE-PF-03 | Route nặng dùng `React.lazy` + `Suspense`. |
| FE-PF-04 | Không import toàn bộ thư viện icon; dùng đúng icon cần. |
| FE-PF-05 | Gọi API song song bằng `Promise.all` khi độc lập. |
| FE-PF-06 | Debounce ô tìm kiếm 300ms. |
| FE-PF-07 | Phân trang là **bắt buộc**, không phải tuỳ chọn — chi tiết `FE-PAG-01..14` (§8.15.1). |
| FE-PF-08 | Lazy-load là **bắt buộc** ở mức route — chi tiết `FE-LZY-01..08` (§8.15.2). |

### 8.14. Responsive — bắt buộc cho mọi kích thước màn hình

> Yêu cầu: giao diện phải dùng được trên **320px đến ultrawide 3440px**, bao gồm 27" 16:9 và 29" 21:9. Không được vỡ layout, không tràn ngang, không bóp méo nội dung.

#### 8.14.1. Mốc kích thước phải hỗ trợ

| Tên | min-width (CSS px) | Thiết bị đại diện |
|---|---|---|
| `base` | 0 | Điện thoại dọc (320–430px) |
| `sm` | 640 | Điện thoại ngang / tablet dọc |
| `md` | 768 | Tablet ngang |
| `lg` | 1024 | Laptop 13" |
| `xl` | 1280 | Laptop 1366×768 |
| `2xl` | 1536 | Desktop 1920×1080 |
| `3xl` | 1920 | **27" 16:9** (2560×1440 @125%) |
| `4xl` | 2560 | **29"/34" 21:9** ultrawide |

**Lưu ý quan trọng về độ phân giải vật lý vs CSS px** (do Windows scaling):

| Màn hình | Độ phân giải | Scaling | CSS px thực tế |
|---|---|---|---|
| 27" 16:9 | 2560×1440 | 100% | 2560 |
| 27" 16:9 | 2560×1440 | 125% | 2048 |
| 27" 16:9 | 2560×1440 | 150% | 1707 |
| 29" 21:9 | 2560×1080 | 100% | 2560 |
| 34" 21:9 | 3440×1440 | 125% | 2752 |

⇒ Thiết kế theo **CSS px**, không theo inch. Phải test ở cả 100% / 125% / 150%.

#### 8.14.2. Quy tắc responsive (MUST)

| Mã | Quy tắc |
|---|---|
| FE-RSP-01 | **Mobile-first**: style gốc cho màn nhỏ, mở rộng bằng `sm: md: lg: xl: 2xl: 3xl: 4xl:`. |
| FE-RSP-02 | Không có thanh cuộn ngang ở mọi bề rộng ≥ 320px. |
| FE-RSP-03 | Nội dung chính dùng `w-full` + padding ngang, **co giãn 100%** tới 3440px — **không** đặt trần px cố định. Đoạn văn dài vẫn giới hạn `max-w-reading` (FE-RSP-04). |
| FE-RSP-04 | Đoạn văn dài giới hạn 60–80ch (`max-w-reading`). |
| FE-RSP-05 | Bảng dữ liệu: `overflow-x-auto` + sticky cột đầu; không ép cột co lại làm mất chữ. |
| FE-RSP-06 | Sidebar: cố định ở `lg+`, drawer ở `<lg`; không đổi width theo `vw`. |
| FE-RSP-07 | Lưới card/KPI: 1 cột (mobile) → 2 (`sm`) → 3 (`lg`) → 4 (`2xl`). |
| FE-RSP-08 | Dùng `min-h-dvh` thay `h-screen`; không dùng `100vh` cho layout chính. |
| FE-RSP-09 | Ảnh: `max-w-full h-auto`, có `aspect-ratio` để chống nhảy layout. |
| FE-RSP-10 | Không scale font theo `vw`; chỉ dùng `clamp()` cho heading hero nếu thật cần. |
| FE-RSP-11 | Cấm width cố định px cho khối layout chính (`w-[1920px]` → cấm). |
| FE-RSP-12 | Modal/Drawer: **nổi giữa vùng nội dung** ở mọi bề rộng (cấm trượt từ phải/trái, cấm dính đáy), **cao theo nội dung**, chỉ đặt **trần 80%** vùng nội dung (`max-h-[80dvh]`, `max-w-[80%]`); mobile `92vw × 88dvh`; thân cuộn dọc. **Cấm** chiều cao cố định (`h-full`, `h-dvh`, `h-4/5`, `h-[88%]`) cho hộp thoại. |
| FE-RSP-13 | Form: 1 cột mobile, 2 cột từ `md`, không quá 2 cột kể cả ultrawide. |
| FE-RSP-14 | Nút/ô nhập trên mobile có vùng chạm ≥ 44×44px. |
| FE-RSP-15 | Ultrawide: tăng **số cột**, không tăng cỡ chữ hay chiều cao dòng. |
| FE-RSP-16 | Test ở 100/125/150% OS scaling, không chỉ zoom trình duyệt. |
| FE-RSP-17 | Không ẩn chức năng quan trọng chỉ vì màn nhỏ; dùng menu gọn/drawer. |
| FE-RSP-18 | Không dùng `position: fixed` cho khối cao hơn viewport. |
| FE-RSP-19 | Khung nội dung MUST dùng `w-full` + padding ngang, **co giãn liên tục 320 → 3440px**; **cấm** đặt trần px (`max-w-[1600px]`, `max-w-7xl`...) cho khung chính. Không được có khoảng trắng chết hai bên ở màn ≥ 1536px. |
| FE-RSP-20 | Bộ lọc nhiều cấp: lưới từ `lg` có **đúng số cột bằng số cấp** (2 cấp → 2 cột, 3 cấp → 3 cột); **cấm** 4 cột khi chỉ có ≤ 3 cấp. Gợi ý dưới ô lọc chỉ hiện khi danh mục rỗng; hướng dẫn thường trực dùng `placeholder`. |
| FE-RSP-21 | Ô lọc (tỉnh/xã/khách sạn, ô lọc của trang danh sách…) và **ô tìm kiếm** MUST chiếm trọn không gian còn lại của hàng (`w-full`, `flex-1 min-w-0`) và **co giãn liên tục theo màn hình**; **cấm** đặt trần px cho các ô này (kể cả `max-w-md` = 448px). Không có "mức chặn" cố định cho nhóm lọc / tìm kiếm ở bất kỳ bề rộng nào. |
| FE-RSP-22 | Hộp thoại dùng chung `CrudDrawer` MUST là **popup giữa vùng nội dung** (khung phủ theo `--sidebar-offset` nên không đè lên sidebar): nhận prop `size` để chọn trần bề rộng (`sm` 416px · `md` 544px · `lg` 704px · `xl` 896px) theo số trường; cao theo nội dung (trần `80dvh`, mobile `88dvh`); header/footer cố định, thân cuộn dọc; hiệu ứng fade + scale nhẹ (95% → 100%). Lớp phủ **không che sidebar**. |
| FE-RSP-23 | Trần bề rộng popup luôn là `min(80%, bậc)` — **không** đặt px cứng làm popup rộng quá 80% vùng nội dung ở laptop 1366px. **Cấm** drawer trượt ngang và bottom sheet cho hộp thoại; mọi hộp thoại **nổi giữa**, cao theo nội dung. Ngoại lệ được dùng trọn `80dvh`: lightbox ảnh (`AnhDanhGia`), khung hội thoại nhiều tin (`KienNghiThreadDrawer`), popup hai cột cuộn độc lập (`DuyetPhongDetailDrawer`). Ngoại lệ **không phải popup**: panel cạnh bảng của màn tra cứu phòng ở ≥ 2560px. |

#### 8.14.3. Mẫu bố cục theo bề rộng

| Bề rộng | Bố cục |
|---|---|
| < 640px | 1 cột, sidebar = drawer, bảng cuộn ngang, nút full width |
| 640–1023px | 1–2 cột, sidebar vẫn drawer |
| 1024–1535px | sidebar cố định + nội dung 1 cột rộng |
| 1536–1919px | sidebar + nội dung 2 cột (danh sách + chi tiết) |
| ≥ 1920px (27" 16:9) | sidebar + 12-col grid, KPI 4 cột, nội dung co giãn 100% |
| ≥ 2560px (29"/34" 21:9) | **master–detail 2 panel**, panel trái 380–420px, panel phải flex; không kéo giãn text |

#### 8.14.4. Cấu hình Tailwind bắt buộc

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      screens: {
        '3xl': '1920px',
        '4xl': '2560px',
      },
      maxWidth: {
        // FE-RSP-03: nội dung co giãn 100% theo màn hình, không đặt trần 1600px.
        // Chỉ đoạn văn dài bị giới hạn bằng `max-w-reading`.
        content: '100%',
        reading: '72ch',
      },
    },
  },
};
```

#### 8.14.5. Ma trận kiểm thử bắt buộc

| # | CSS px | Đại diện | Phải kiểm |
|---|---|---|---|
| 1 | 320×568 | iPhone SE | Không tràn ngang, nút bấm được |
| 2 | 375×812 | iPhone X | Form 1 cột, drawer mở/đóng |
| 3 | 768×1024 | iPad dọc | Bảng cuộn, menu gọn |
| 4 | 1366×768 | Laptop phổ thông | Không cắt nội dung, sidebar |
| 5 | 1920×1080 | Desktop 24" | Nội dung co giãn 100%, không trần |
| 6 | 2560×1440 | **27" 16:9** | KPI 4 cột, không giãn chữ |
| 7 | 2560×1080 | **29" 21:9** | Master–detail, không khoảng trắng chết |
| 8 | 3440×1440 | 34" ultrawide | Layout 2 panel, nội dung co giãn 100% |

#### 8.14.6. Lỗi responsive thường gặp (cấm)

| Lỗi | Cách sửa |
|---|---|
| Bảng rộng làm tràn trang | Bọc `overflow-x-auto`, sticky cột đầu |
| `w-screen` gây scroll ngang | Dùng `w-full` |
| Đoạn văn giãn hết màn 34" | `max-w-reading` (60–80ch) |
| Sidebar đè nội dung | `lg:ml-64` hoặc flex layout |
| Modal cao hơn màn hình | `max-h-[80dvh]` + thân `overflow-y-auto` (FE-RSP-12/23) |
| Popup to mà rỗng (2 trường vẫn 1300×939) | Bỏ `h-dvh`/`h-full`/`w-4/5`; dùng `size` + trần `min(80%, bậc)` |
| Ảnh méo | `object-cover` + `aspect-ratio` |
| Font nhỏ trên 27" | Dùng rem cố định, không `vw` |
| Layout vỡ khi zoom 150% | Test ở 150%, dùng `rem`/`%` thay px cứng |

### 8.15. Phân trang & lazy-load — bắt buộc mọi màn hình danh sách

> Hai việc này **không phải tối ưu hoá tuỳ chọn**. Danh sách không phân trang và route không lazy-load bị coi là lỗi, kể cả khi UI chạy đúng.

#### 8.15.1. Phân trang (FE-PAG)

Nguyên tắc gốc: **phân trang ở server, không phân trang ở client.** Cắt mảng bằng `slice()` sau khi tải hết dữ liệu là vi phạm.

| Mã | Quy tắc |
|---|---|
| FE-PAG-01 | Mọi danh sách lấy từ API MUST phân trang phía server: `GET /x?page=1&pageSize=20`. |
| FE-PAG-02 | **Cấm** tải toàn bộ danh sách rồi `slice()` để chia trang. |
| FE-PAG-03 | Đọc `meta.total` / `meta.totalPages` từ response để render thanh phân trang. |
| FE-PAG-04 | `pageSize` mặc định **20**; cho chọn 10/20/50/100; tối đa 100. |
| FE-PAG-05 | Đổi từ khoá tìm kiếm hoặc bộ lọc ⇒ reset `page = 1`. |
| FE-PAG-06 | Xóa bản ghi cuối cùng của trang cuối ⇒ tự lùi về trang trước, không để trang rỗng. |
| FE-PAG-07 | Danh sách < 20 dòng vẫn hiển thị thanh phân trang dạng `1–7 / 7` (ẩn nút, không ẩn thanh). |
| FE-PAG-08 | Hook danh sách trả `{ items, page, pageSize, total, loading, error, setPage, setPageSize, reload }`. |
| FE-PAG-09 | Khi đổi trang: **giữ dữ liệu cũ + overlay loading**, cấm xoá trắng bảng gây nhảy layout. |
| FE-PAG-10 | Trạng thái trang phản ánh lên URL (`?page=2`) để F5 hoặc Back không mất ngữ cảnh. |
| FE-PAG-11 | Đổi trang nhanh liên tục: phải huỷ request cũ (AbortController hoặc cờ `ignore`) — cấm để response cũ ghi đè. |
| FE-PAG-12 | Sau thêm/sửa/xoá: gọi lại đúng trang hiện tại, không tự nhảy về trang 1 (trừ khi thêm mới). |
| FE-PAG-13 | Cấm nút "Xem tất cả" tải hết bản ghi; nếu cần xuất thì dùng endpoint export riêng. |
| FE-PAG-14 | Backend tương ứng MUST có `LIMIT/OFFSET` + `meta` (§6.5) — thiếu thì bổ sung trước khi làm UI. |
| FE-PAG-15 | Ô chọn `pageSize` MUST đủ rộng cho cả số và caret: `min-w-[4.5rem] pl-2 pr-8` (plugin forms vẽ caret 24px); **cấm** `px-2` làm caret đè lên chữ số. |
| FE-PAG-16 | Thanh phân trang và ô `pageSize` luôn hiển thị, kể cả khi danh sách rỗng (`0–0 / 0`); nút không dùng được chỉ `disabled`, không ẩn thanh. |
| FE-PAG-17 | Danh sách mà **một nhóm phải hiện trọn** (nhóm đại diện + phòng con) được phép phân trang theo **mục** thay vì theo dòng: API nhận cờ riêng (ví dụ `gomNhom=true`), `meta.total` đếm **mục**, mỗi trang trả đủ phòng trong mục. Vẫn là phân trang phía server (`FE-PAG-01`, `FE-PAG-14`); FE MUST ghi rõ đơn vị cạnh số đếm (ví dụ `1–2 / 2 nhóm/phòng`) để không nhầm với số phòng. |

Mẫu hook chuẩn:

```js
// src/hooks/useTinhList.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { tinhService } from '../services/san/tinhService';

export function useTinhList(initialPageSize = 20) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: initialPageSize, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const seq = useRef(0);

  const load = useCallback(async (page = meta.page, pageSize = meta.pageSize) => {
    const ticket = ++seq.current;
    setLoading(true);
    setError('');
    try {
      const res = await tinhService.getPage({ page, pageSize });
      if (ticket !== seq.current) return; // response cũ đến muộn → bỏ
      setItems(res.data);
      setMeta(res.meta);
    } catch (err) {
      if (ticket === seq.current) setError(err.message || 'Không tải được dữ liệu');
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, [meta.page, meta.pageSize]);

  useEffect(() => { load(); }, [load]);

  return { items, meta, loading, error, setPage: (p) => load(p, meta.pageSize), reload: () => load() };
}
```

#### 8.15.2. Lazy-load (FE-LZY)

| Mã | Quy tắc |
|---|---|
| FE-LZY-01 | Mọi route (trừ login) MUST `React.lazy` + `<Suspense>`; cấm import tĩnh toàn bộ page. |
| FE-LZY-02 | `fallback` của `Suspense` phải là skeleton **giữ đúng kích thước**, tránh nhảy layout. |
| FE-LZY-03 | Ảnh: `loading="lazy"` + `width`/`height` hoặc `aspect-ratio`. |
| FE-LZY-04 | Thư viện nặng (chart, editor, map, PDF, date-picker lớn) chỉ `import()` khi người dùng mở. |
| FE-LZY-05 | Modal/Drawer nội dung nặng: chỉ mount khi `open`, cấm render sẵn rồi ẩn bằng CSS. |
| FE-LZY-06 | Cấm lazy-load từng item trong danh sách (gây waterfall request); lazy ở mức route/khối. |
| FE-LZY-07 | Icon/chart import theo tên (`import { X } from 'lib'`), cấm `import * as`. |
| FE-LZY-08 | Route ít dùng (báo cáo, cấu hình) bắt buộc tách chunk riêng. |

Mẫu route lazy:

```jsx
// src/routes/AdminRoutes.jsx
import { lazy, Suspense } from 'react';
import { Route } from 'react-router-dom';
import PageSkeleton from '../components/common/PageSkeleton';

const TinhXaCRUD = lazy(() => import('../pages/admin/TinhXaCRUD'));

export default function AdminRoutes() {
  return (
    <Route path="/admin/tinh-xa" element={
      <Suspense fallback={<PageSkeleton rows={8} />}>
        <TinhXaCRUD />
      </Suspense>
    } />
  );
}
```

#### 8.15.3. Liên kết bắt buộc

| Việc | Phải có ở cả 2 phía |
|---|---|
| Phân trang | BE: `LIMIT/OFFSET` + `meta` (§6.5, PERF-07) · FE: `FE-PAG-01..14` |
| Lazy-load | FE: `FE-LZY-01..08` · Không ảnh hưởng BE |

---

## 9. Quy tắc dễ đọc

### 9.1. Giới hạn kích thước

| Đối tượng | Giới hạn | Khi vượt |
|---|---|---|
| File backend | 200 dòng | Tách theo trách nhiệm |
| File frontend (component) | 150 dòng | Tách component con |
| Page | 300 dòng | Tách section |
| Hàm | 40 dòng | Tách hàm phụ có tên |
| Tham số hàm | 4 | Dùng object |
| Độ sâu lồng | 3 | Early return / guard clause |
| Dòng | 100 ký tự | Xuống dòng |

### 9.2. Cấu trúc hàm

**MUST** dùng guard clause thay vì lồng `if`:

```js
// Sai
function xuLy(data) {
  if (data) {
    if (data.items) {
      if (data.items.length > 0) {
        return data.items.map((x) => x.id);
      }
    }
  }
  return [];
}

// Đúng
function layDanhSachId(data) {
  if (!data?.items?.length) return [];
  return data.items.map((item) => item.id);
}
```

| Mã | Quy tắc |
|---|---|
| RD-01 | Trả sớm khi điều kiện không hợp lệ. |
| RD-02 | Một hàm một việc; tên hàm mô tả việc đó. |
| RD-03 | Không ternary lồng nhau; quá 1 cấp ⇒ dùng `if` hoặc hàm phụ. |
| RD-04 | Không magic number/string: đặt hằng có tên. |
| RD-05 | Không biến một chữ cái (`a`, `b`, `x`) trừ chỉ số vòng lặp. |
| RD-06 | Không viết tắt tự chế: `dsTinh`, `ttDon` → cấm. |
| RD-07 | Boolean đặt tên `is/has/can`: `isLoading`, `hasError`. |
| RD-08 | Hàm trả boolean đặt tên `is/has/can`. |
| RD-09 | Không so sánh `==`; luôn `===`. |
| RD-10 | Không `var`; dùng `const`, `let` khi cần gán lại. |
| RD-11 | Không mutate tham số. |
| RD-12 | Không `try/catch` rỗng. |
| RD-13 | Không comment kiểu `// gán tên`; chỉ comment "vì sao". |
| RD-14 | Không để code chết, import thừa, biến không dùng. |
| RD-15 | Không dùng `eval`, `new Function`. |

### 9.3. Đặt tên dễ đọc

| Sai | Đúng |
|---|---|
| `data`, `res`, `obj` (biến toàn hàm) | `tinhList`, `phongDetail` |
| `handleClick2` | `handleOpenCreateDrawer` |
| `check()` | `isValidGps()` |
| `tmp`, `temp1` | `normalizedPayload` |
| `flag` | `isEditing` |

### 9.4. Cấu trúc file

Thứ tự trong file:

```
1. imports / requires
2. hằng số
3. kiểu dữ liệu (JSDoc typedef) nếu cần
4. hàm phụ (private)
5. hàm chính (export)
6. export
```

| Mã | Quy tắc |
|---|---|
| RD-16 | Không định nghĩa hàm trong hàm trừ callback ngắn. |
| RD-17 | Không export mặc định + named cùng lúc. |
| RD-18 | Nhóm import: thư viện → nội bộ → tương đối, cách 1 dòng. |
| RD-19 | Không để khoảng trắng thừa cuối dòng; file kết thúc bằng 1 newline. |
| RD-20 | Dùng nháy đơn cho JS, nháy kép cho JSX attribute. |

### 9.5. JSDoc tối thiểu

Bắt buộc cho hàm public của `service` và `model` backend:

```js
/**
 * Lấy danh sách tỉnh.
 * @returns {Promise<Array<{th_ma:string, th_ten:string, th_gps:string|null}>>}
 */
```

---

## 10. Quy tắc dễ mở rộng

### 10.1. Thêm một module mới — checklist bắt buộc

Ví dụ thêm entity `loaiTour` (loại tour) thuộc actor `san`.

**Bảng chuẩn — nguồn sự thật duy nhất về số file của một module** (mọi chương khác trỏ về đây):

| # | Lớp | File | Bắt buộc? |
|---|---|---|---|
| **Backend** | | | |
| B1 | Migration | `db/migrations/00X_create_loai_tour.sql` | Chỉ khi tạo bảng mới |
| B2 | Model | `src/models/san/loaiTourModel.js` | Có |
| B3 | Service | `src/services/san/loaiTourService.js` | Có |
| B4 | Validator | `src/validators/san/loaiTourValidator.js` | Có, nếu có input ghi |
| B5 | Controller | `src/controllers/san/loaiTourController.js` | Có |
| B6 | Route | `src/routes/san/loaiTourRoutes.js` | Có |
| B7 | Mount | 1 dòng trong `server.js` | Có |
| **Frontend** | | | |
| F1 | Service | `src/services/san/loaiTourService.js` | Có |
| F2 | Hook | `src/hooks/useLoaiTourList.js` | Có, nếu có tải dữ liệu |
| F3 | Page | `src/pages/admin/LoaiTourCRUD.jsx` | Có |
| F4 | Route + menu | `src/routes/AdminRoutes.jsx` + cấu hình menu | Có |

Đếm theo bảng này: **6 file backend + 1 dòng mount = 7 mục**; **3 file frontend + route/menu = 4 mục**. Con số 7 và 4 dùng ở `EXT-06` là đếm theo đúng bảng trên — không có định nghĩa thứ hai.

**Kiểm tra (3 bước):**

```
1. Gọi thử API bằng curl/Postman: GET, POST, PUT, DELETE
2. Chạy UI: thêm → sửa → xóa → tải lại
3. Kiểm tra quyền: token sai → 401; role sai → 403
```

### 10.2. Quy tắc mở rộng (MUST)

| Mã | Quy tắc |
|---|---|
| EXT-01 | Module mới **không** sửa file của module khác (trừ `server.js`, route tổng, menu). |
| EXT-02 | Tái sử dụng `CrudToolbar/CrudDataTable/CrudDrawer/ToastNotification` trước khi viết mới. |
| EXT-03 | Tái sử dụng `respond()`, `AppError`, `codeGenerator` — không copy-paste. |
| EXT-04 | Thêm route phải thêm vào menu sidebar tương ứng. |
| EXT-05 | Thêm cột DB phải cập nhật model + validator + form + bảng hiển thị. |
| EXT-06 | Xóa một module phải xóa đủ **7 mục backend** (B1–B7) và **4 mục frontend** (F1–F4) theo bảng chuẩn §10.1, cộng route + menu. |
| EXT-07 | Không tạo abstraction mới khi chỉ có 1 nơi dùng. |
| EXT-08 | Không fork component dùng chung để sửa 1 chỗ; thêm prop thay vì copy. |
| EXT-09 | Thay đổi hành vi API phải cập nhật **tất cả** nơi gọi (grep trước khi sửa). |
| EXT-10 | Mỗi lần mở rộng phải giữ tương thích ngược nếu client cũ còn dùng. |

### 10.3. Thứ tự triển khai khi thêm tính năng xuyên tầng

```mermaid
flowchart LR
  DB[Migration] --> M[Model]
  M --> SV[Service]
  SV --> V[Validator]
  V --> C[Controller]
  C --> R[Route]
  R --> S[FE Service]
  S --> H[Hook]
  H --> P[Page]
  P --> RT[Route FE + Menu]
  RT --> T[Kiểm thử tay/E2E]
  T --> RPT[Báo cáo bàn giao]
```

Không làm ngược: **không** bắt đầu từ UI rồi mới thiết kế DB. Không dừng ở `Route`/`FE Service`: tính năng có màn hình MUST đi tới `Page` + route FE + menu rồi mới báo xong (§10.5).

### 10.4. Quy tắc đặt tên khi mở rộng

| Thành phần | Quy ước |
|---|---|
| Bảng | `snake_case`, số nhiều: `loai_tour` |
| Cột | `snake_case`: `loai_tour_ma`, `loai_tour_ten` |
| API path | kebab-case: `/api/loai-tour` |
| Service FE | camelCase: `loaiTourService.js` |
| Page | PascalCase: `LoaiTourCRUD.jsx` |
| Menu | tiếng Việt có dấu, không viết tắt |

### 10.5. Bàn giao trọn gói backend + frontend (MUST)

> Mỗi lần viết chức năng là viết **một mạch từ DB/API tới giao diện** rồi bàn giao, không dừng ở nửa đường.

| Mã | Quy tắc (MUST) |
|---|---|
| E2E-01 | Chức năng có màn hình MUST triển khai đủ chuỗi: `Model → Service → Validator → Controller → Route → FE Service → Hook → Page/Component → Route FE + Menu` (bảng B1–B7/F1–F4 §10.1). |
| E2E-02 | Page/Component MUST đủ 3 trạng thái loading / rỗng / lỗi; danh sách MUST phân trang phía server + lazy route + responsive theo §8.14/§8.15. |
| E2E-03 | Chức năng thuần backend (job, webhook, endpoint nội bộ) được phép không có UI, nhưng MUST ghi rõ **"không có UI"** + lý do ở UC §1/§9 và trong báo cáo; cấm tạo trang giả để "cho đủ". |
| E2E-04 | Đổi hợp đồng API (trường, mã lỗi, hình dạng response) MUST sửa đồng thời FE service/hook/page trong cùng lần; cấm để FE gọi endpoint cũ hoặc đọc sai key. |
| E2E-05 | Trước khi báo xong MUST chạy test backend + build frontend (và lint file đã sửa nếu có); chỉ ghi "đã kiểm" khi có output thật (`NOFAB-02`). Không chạy được thì nói rõ lý do. |
| E2E-06 | Báo cáo bàn giao MUST có: file BE + FE đã đổi, cách chạy thử (lệnh/URL/tài khoản nếu có), output kiểm thật, phần chưa kiểm. Cấm tự commit — chỉ đề xuất (`GIT-07..12`). |
| E2E-07 | Cấm bàn giao kiểu "backend xong, frontend tự làm", trừ khi người dùng yêu cầu rõ ràng bằng văn bản; khi đó ghi rõ phần FE còn thiếu trong báo cáo. |

---

## 11. Tách biệt vai trò (SoC)

### 11.1. Bảng cấm tuyệt đối

| Hành vi | Vì sao sai |
|---|---|
| Controller gọi `db.query` | Bỏ qua service, trùng lặp nghiệp vụ |
| Model gọi `res.json` | Model không được biết HTTP |
| Service dùng `req.body` | Service phải dùng lại được ngoài HTTP |
| Route chứa `if/else` nghiệp vụ | Route chỉ định tuyến |
| Component gọi `axiosClient` | Khó test, khó đổi API |
| Service FE dùng `useState` | Trộn tầng UI và tầng mạng |
| Page tự parse `err.response.data` | Trùng lặp xử lý lỗi |
| Hook trả JSX | Hook phải thuần logic |
| Layout gọi API | Layout phải tái sử dụng được |
| Model ném lỗi tiếng Việt cho người dùng | Sai tầng ngôn ngữ nghiệp vụ |

### 11.2. Dấu hiệu "trộn tầng" cần dừng lại

1. Một file import cả `express` và `pg`.
2. Một hàm vừa có `req` vừa có `SELECT`.
3. Một component vừa có `useEffect` gọi API vừa render bảng 200 dòng.
4. Một service FE có `if (status === 200)`.
5. Một page dài > 500 dòng.
6. Cùng một logic validate xuất hiện ở 2 nơi.
7. Sửa 1 cột DB phải sửa > 5 file không liên quan.

### 11.3. Ranh giới dữ liệu

| Dữ liệu | Nơi giữ |
|---|---|
| Token, user | `localStorage` + `AuthContext` |
| Danh sách CRUD | state của page/hook |
| Form đang nhập | state của page/drawer |
| Toast | state page hoặc context thông báo |
| Kết nối DB | `config/db.js` (singleton pool) |
| Câu SQL | `models/` |
| Quy tắc nghiệp vụ | `services/` (BE), `hooks/` (FE) |

## 12. Yêu cầu kỹ thuật bắt buộc

### 12.1. Hợp đồng API

| Mã | Yêu cầu |
|---|---|
| API-01 | Base path `/api`; nhóm theo danh từ kebab-case. |
| API-02 | `GET` không thay đổi dữ liệu; `PUT` thay thế toàn bộ; `PATCH` cập nhật một phần. |
| API-03 | `POST` tạo mới trả `201`; `DELETE` trả `200` + `{message}` hoặc `204`. |
| API-04 | `404` cho bản ghi không tồn tại; `409` cho xung đột; `422` cho dữ liệu sai. |
| API-05 | Không trả `200` kèm `{success:false}`. Lỗi phải có HTTP status đúng. |
| API-06 | Query param chỉ nhận trường trong allowlist; không truyền tên cột SQL. |
| API-07 | `pageSize` tối đa 100. |
| API-08 | Endpoint ghi phải idempotent với cùng payload (tránh tạo trùng khi double-click). |
| API-09 | Response `Content-Type: application/json; charset=utf-8`. |
| API-10 | Có `GET /api/health` trả `{status:'ok'}`. |

### 12.2. Bảo mật (OWASP rút gọn)

| Rủi ro | Kiểm soát bắt buộc trong repo |
|---|---|
| Broken Access Control | Middleware `verifyToken` + `requireRole`; kiểm tra `ks_ma` thuộc token |
| Cryptographic Failures | bcrypt cost ≥ 10; HTTPS khi deploy; secret trong `.env` |
| Injection | Parameterized SQL; validate input; không nối chuỗi |
| Insecure Design | Không tin client; luôn validate lại ở backend |
| Security Misconfiguration | CORS allowlist; tắt `x-powered-by`; không public swagger |
| Vulnerable Components | `npm audit` trước khi release |
| Auth Failures | Giới hạn đăng nhập sai; TTL token ≤ 1 ngày |
| Data Integrity | Kiểm tra FK trước khi xóa; transaction khi ghi nhiều bảng |
| Logging Failures | Không log mật khẩu/token; log lỗi 5xx |
| SSRF | Không fetch URL do người dùng nhập |

Chi tiết bắt buộc:

| Mã | Quy tắc |
|---|---|
| SEC-01 | `cors({ origin: process.env.CORS_ORIGIN?.split(',') })`, không `cors()` trần khi deploy. |
| SEC-02 | `app.disable('x-powered-by')`. |
| SEC-03 | `.env` nằm trong `.gitignore`; có `.env.example` đầy đủ key. |
| SEC-04 | Không commit `node_modules`, `dist`, file backup DB. |
| SEC-05 | Upload giới hạn loại file + kích thước. |
| SEC-06 | Không trả stack trace/`error.message` của DB. |
| SEC-07 | Token không xuất hiện trong URL (chỉ header). |
| SEC-08 | Endpoint đổi mật khẩu yêu cầu mật khẩu cũ + độ mạnh mới. |
| SEC-09 | Đăng nhập sai 5 lần liên tiếp → khóa tạm 15 phút. |
| SEC-10 | Kiểm tra quyền sở hữu dữ liệu (IDOR): user A không sửa được dữ liệu của B. |

### 12.3. Hiệu năng

Tách rõ hai loại — **không còn quy tắc "lửng lơ"**:

- **Bắt buộc**: vi phạm là lỗi kỹ thuật, phải sửa trước khi merge.
- **Mục tiêu (SLO)**: phải đo, nếu không đạt thì ghi lý do + tạo issue; **cấm bỏ qua im lặng**.

#### 12.3.1. Bắt buộc

| Mã | Quy tắc bắt buộc |
|---|---|
| PERF-02 | Mọi danh sách có `LIMIT` + index cho cột lọc/sắp xếp. |
| PERF-03 | Không N+1; batch bằng `ANY($1)`. |
| PERF-06 | Không query toàn bảng trong request đồng bộ. |
| PERF-07 | Mọi endpoint trả danh sách **phải** hỗ trợ `page`/`pageSize` (§6.5) — cấm endpoint trả toàn bộ bảng. |
| PERF-08 | Mọi route React (trừ login) phải lazy-load (§8.15). |

#### 12.3.2. Mục tiêu (SLO) — đo được, không đạt phải giải trình

| Mã | Mục tiêu (SLO) | Cách đo |
|---|---|---|
| PERF-01 | API đọc p95 ≤ 500ms với dữ liệu ≤ 10k dòng. | Log thời gian xử lý hoặc `EXPLAIN (ANALYZE)`. |
| PERF-04 | Trang danh sách tải ≤ 2s trên mạng 4G. | DevTools → Network, throttling 4G. |
| PERF-05 | Bundle JS ban đầu ≤ 500KB gzip (dự án nội bộ). | `vite build` + kích thước file `dist/assets/*.js` đã gzip. |

> PERF-01/04/05 là **mục tiêu**, không phải điều kiện merge. Nhưng nếu vượt ngưỡng, PR phải ghi rõ nguyên nhân và kế hoạch xử lý.

### 12.4. Khả năng tiếp cận (mức tối thiểu)

| Mã | Quy tắc |
|---|---|
| A11Y-01 | Mọi input có `<label htmlFor>` hoặc `aria-label`. |
| A11Y-02 | Ảnh có `alt` (rỗng nếu trang trí). |
| A11Y-03 | Nút chỉ có icon phải có `aria-label`. |
| A11Y-04 | Modal/drawer đóng được bằng `Esc` và có focus trap. |
| A11Y-05 | Không truyền tải trạng thái chỉ bằng màu. |
| A11Y-06 | Tương phản chữ ≥ 4.5:1. |

### 12.5. Cấu hình & môi trường

```bash
# backend/.env
PORT=8080
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nienluan
DB_USER=postgres
DB_PASS=...
JWT_SECRET=...
CORS_ORIGIN=http://localhost:5173

# frontend/.env
VITE_API_URL=http://localhost:8080/api
```

| Mã | Quy tắc |
|---|---|
| CFG-01 | Backend đọc env qua `dotenv`; không hard-code. |
| CFG-02 | Frontend chỉ dùng biến tiền tố `VITE_`. |
| CFG-03 | Không đưa secret vào biến `VITE_` (bị nhúng vào bundle). |
| CFG-04 | Có `.env.example` cập nhật khi thêm biến mới. |
| CFG-05 | `config/env.js` kiểm tra biến bắt buộc khi khởi động, thiếu thì báo rõ. |
| CFG-06 | Không log giá trị secret khi khởi động (kể cả tên DB user). |

### 12.6. Git & commit

| Mã | Quy tắc |
|---|---|
| GIT-01 | Conventional Commits: `feat(scope):`, `fix(scope):`, `refactor(scope):`, `docs:`, `chore:`. |
| GIT-02 | Commit theo module: `feat(tinh): thêm validate GPS`. |
| GIT-03 | Không commit file `.env`, `dist`, `node_modules`, dump DB. |
| GIT-04 | Không gộp refactor + feature trong 1 commit. |
| GIT-05 | Message tiếng Việt không dấu hoặc tiếng Anh, thống nhất một kiểu. |
| GIT-06 | Trước khi commit: chạy app, không còn `console.log` debug. |

#### 12.6.1. Không tự commit / push (bất biến)

> **Mặc định: AI tuyệt đối không tự đụng vào Git.** Việc đưa code lên GitHub là quyết định và hành động của con người.

| Mã | Quy tắc (MUST NOT, trừ khi người dùng yêu cầu rõ bằng lời) |
|---|---|
| GIT-07 | Cấm tự chạy `git add`, `git commit`, `git push`, `git tag`, `git stash`, `git merge`, `git rebase`. |
| GIT-08 | Cấm tạo/xoá/đổi tên branch, cấm `gh pr create` / `gh pr merge`. |
| GIT-09 | Cấm cấu hình danh tính, credential, token, remote (`git config`, `gh auth`, `git remote add`). |
| GIT-10 | Cấm thao tác phá huỷ: `git push --force`, `git reset --hard`, `git clean -fd`, `git checkout -- .`, `git rebase -i`, sửa history. |
| GIT-11 | Cấm `git commit --amend` và cấm sửa commit của người khác. |
| GIT-12 | Không tự tạo file `.gitignore`, `.gitattributes`, workflow CI trừ khi được yêu cầu. |

**Được phép làm (không cần hỏi):**

- Đọc trạng thái: `git status`, `git diff`, `git log`, `git show` — chỉ để hiểu bối cảnh.
- Đề xuất lệnh và commit message trong báo cáo để người dùng tự chạy.

**Khi người dùng yêu cầu rõ ràng** ("commit giúp tôi", "push lên nhánh X") thì vẫn phải theo trình tự:

```
1. Chạy git status + git diff --stat → liệt kê chính xác file sẽ vào commit
2. Đề xuất message theo GIT-01/02
3. Chờ người dùng xác nhận "đồng ý"
4. Chỉ chạy đúng lệnh đã được xác nhận
5. Push là hành động riêng: phải được yêu cầu riêng, không gộp vào bước commit
```

**Cấm:** tự commit rồi báo "đã commit xong"; gộp commit + push trong một lần khi chỉ được yêu cầu commit; commit khi thấy "tiện tay".

Mẫu báo cáo thay cho việc tự commit:

```md
## Đề xuất commit (chưa chạy)
File:
- backend/src/validators/san/tinhValidator.js (mới)
- backend/src/routes/san/tinhRoutes.js

Message:
feat(tinh): thêm validate GPS và gắn middleware xác thực

Lệnh (bạn tự chạy):
git add backend/src/validators/san/tinhValidator.js backend/src/routes/san/tinhRoutes.js
git commit -m "feat(tinh): thêm validate GPS và gắn middleware xác thực"
```

### 12.7. Kiểm thử

| Mã | Quy tắc |
|---|---|
| TEST-01 | Service/model backend MUST có test bằng `node:test` (có sẵn trong Node, không thêm dependency). |
| TEST-02 | Test đặt cạnh file: `tinhService.test.js`. |
| TEST-03 | Mỗi bug fix phải có test tái hiện. |
| TEST-04 | Test không phụ thuộc thứ tự; tự tạo dữ liệu, tự dọn. |
| TEST-05 | Không gọi DB production trong test. |
| TEST-06 | Frontend: kiểm thử tay theo checklist §10.1; thêm Vitest khi được duyệt. |
| TEST-07 | CẤM xóa/skip test để "cho xanh". |

Mẫu test backend:

```js
// src/services/san/tinhService.test.js
const test = require('node:test');
const assert = require('node:assert/strict');

test('getById ném NOT_FOUND khi không có bản ghi', async () => {
  // mock model, không cần DB thật
  assert.ok(true);
});
```

### 12.8. Thư viện

| Trạng thái | Thư viện |
|---|---|
| Đang dùng, được phép | `express`, `pg`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, `multer`, `body-parser` |
| Frontend được phép | `react`, `react-dom`, `react-router-dom`, `axios`, `tailwindcss` |
| Cần duyệt trước khi thêm | bất kỳ thư viện nào khác (validator, helmet, morgan, zod, react-query...) |
| Cấm | thư viện bỏ rơi, không license, hoặc thay thế được bằng < 50 dòng code |

Điều kiện duyệt: nêu lý do, license, kích thước, bảo trì, phương án bỏ ra.

### 12.9. Review & Definition of Done

Task chỉ được coi là xong khi:

- [ ] Đúng lớp, đúng file, đúng tên.
- [ ] **Đã đọc đúng UC của task**; không có UC thì đã hỏi (`UC-02`).
- [ ] **Mọi nhánh `E#` của UC trả đúng HTTP + `code`** (`UC-05`).
- [ ] **§10 (nghiệm thu) của UC đã tick hết**; §11 của UC không còn dòng chưa xử lý (`UC-07`).
- [ ] Không bịa endpoint/bảng/cột/hàm/thư viện; đã grep xác nhận.
- [ ] Chỗ nào mơ hồ đã hỏi lại, không tự suy diễn.
- [ ] Input đã validate; lỗi trả đúng `code` + status.
- [ ] Không log mật khẩu/token/PII.
- [ ] Không `console.log` debug còn sót.
- [ ] `npm run dev` cả hai phía chạy không lỗi.
- [ ] Đã thử: tạo → sửa → xóa → tải lại.
- [ ] Đã thử: token sai → 401; role sai → 403.
- [ ] Danh sách có loading/rỗng/lỗi.
- [ ] **Danh sách phân trang phía server** (`FE-PAG-01..14`), không `slice()` mảng lớn.
- [ ] **Route mới lazy-load** (`FE-LZY-01`), có skeleton fallback.
- [ ] **Responsive: đã kiểm 320 / 768 / 1366 / 1920 / 2560px, không tràn ngang.**
- [ ] **Đã kiểm OS scaling 100% / 125% / 150%.**
- [ ] Không hard-code URL/port/secret.
- [ ] Có test (backend) hoặc checklist tay đã tick (frontend).
- [ ] Commit message đúng chuẩn.
- [ ] **Không có `git add/commit/push` nào do AI tự chạy** — chỉ đề xuất lệnh.
- [ ] Không sửa file ngoài phạm vi task.

---

## 13. Nợ kỹ thuật hiện có & thứ tự xử lý

> Danh sách dưới đây là **phát hiện từ code hiện tại**, không phải giả định. Sửa theo đúng thứ tự ưu tiên.

### P0 — Sửa ngay (bảo mật)

| # | Vị trí | Vấn đề | Cách sửa | Nghiệm thu |
|---|---|---|---|---|
| 1 | `backend/src/services/san/authService.js` | `console.log` in **mật khẩu thô** và hash | Xóa toàn bộ `console.log` trong luồng đăng nhập | Không còn log mật khẩu/hash |
| 2 | `backend/src/config/db.js` | Log `DB_USER` khi khởi động | Xóa log hoặc chỉ log "DB connected" | Không lộ cấu hình |
| 3 | Toàn bộ `routes/*` | Không có middleware xác thực | Thêm `verifyToken` + `requireRole` cho route ghi | Gọi API không token → 401 |
| 4 | `authService.js` | `role: 'admin'` hard-code cho mọi tài khoản sàn | Lưu role trong DB, đọc khi đăng nhập | 2 tài khoản khác role nhận token khác nhau |

### P1 — Sửa sớm (đúng đắn chức năng)

| # | Vị trí | Vấn đề | Cách sửa |
|---|---|---|---|
| 5 | `frontend/src/config/axiosClient.js` | Hard-code URL API, không có `frontend/.env` | Đọc `VITE_API_URL`, fallback `http://localhost:8080/api`; thêm `frontend/.env.example` |
| 6 | Controllers | Không validate `req.body` | Thêm `validators/` + gọi trong controller |
| 7 | Controllers | Mỗi nơi một kiểu response | Dùng `respond()` thống nhất |
| 8 | `services/san/tinhService.js` | Đọc cả `TH_Ma` và `th_ma` | Chốt lowercase, map tại biên |
| 9 | `tinhService.create` | Sinh mã bằng `max+1` (race condition) | Dùng `codeGenerator` + transaction/lock |

### P2 — Cải thiện cấu trúc

| # | Vấn đề | Cách sửa |
|---|---|---|
| 10 | Tên file lệch: `DiaChiModel.js`, `trangLichTrinhController.js`, `nganhangCRUD.jsx` | Đổi khi có task chạm file; cập nhật import |
| 11 | Service FE lúc named, lúc default export | Chuẩn hóa named export khi sửa file |
| 12 | `server.js` require 30 route thủ công | Gom theo nhóm + comment; cân nhắc `routes/index.js` |
| 13 | `AppRoutes` gọi `{AdminRoutes()}` | Chuyển sang `<AdminRoutes />` |
| 14 | Thiếu `middlewares/`, `shared/`, `validators/` | Tạo theo §2.1 |
| 15 | `window.confirm`/`alert` rải rác | Dùng `ConfirmDialog` + `ToastNotification` |

### P3 — Hoàn thiện

| # | Vấn đề | Cách sửa |
|---|---|---|
| 16 | Không có test | Đã có `npm test` (`node --test`) cho `shared/utils` (paging, dateOnly, search); còn thiếu test service/model — thêm khi sửa file (TEST-01..04) |
| 17 | Không có index rõ ràng | Rà FK + cột lọc, thêm index — **chưa làm**: đổi schema DB cần được duyệt riêng (EXT-05) |
| 18 | Không có ESLint backend | Thêm cấu hình ESLint (cần duyệt dependency) |
| 19 | Không có `.env.example` frontend | Đã tạo `frontend/.env.example` |
| 20 | Không có `GET /api/health` | Đã có `GET /api/health` |
| 21 | `DashboardLayout` dùng `max-w-7xl` (1280px) | Đã bỏ trần cố định: `max-w-content` = 100% + mốc `3xl`/`4xl` |

---

## 14. Checklist cho AI code

```text
TRƯỚC KHI VIẾT
[ ] Xác định đúng lớp cần sửa (route/controller/service/model/validator)
[ ] Grep tên hàm/biến cần dùng để chắc chắn tồn tại
[ ] Kiểm tra package.json trước khi dùng thư viện
[ ] Xác định file nào sẽ tạo, file nào sẽ sửa
[ ] Mơ hồ → HỎI lại (CLARIFY-01..09); người dùng ghi "chỉ bàn phương án" → CHỈ chốt phương án, không ghi file (CLARIFY-09)
[ ] Không bịa endpoint/bảng/cột/hàm/thư viện/kết quả test (NOFAB-01..07)
[ ] Không tự git add/commit/push — chỉ đề xuất lệnh (GIT-07..12)
[ ] CSDL: được INSERT/UPDATE/DELETE dữ liệu nghiệp vụ để kiểm thử (phải dọn sạch); cấm DDL + cấm đổi .env; đổi cấu trúc thì đưa lệnh cho người dùng (DB-RO-01..07)

KHI VIẾT BACKEND
[ ] Đã đọc UC tương ứng — không có UC thì đã dừng và hỏi (UC-02)
[ ] Route chỉ khai báo + middleware
[ ] Controller: try/catch + next(error), dùng respond()
[ ] Service: nghiệp vụ + AppError, không req/res
[ ] Model: SQL parameterized, có LIMIT, tên hàm chuẩn
[ ] Validator: trả dữ liệu đã chuẩn hóa
[ ] Mọi nhánh E# trong UC trả đúng HTTP + code (UC-05)
[ ] Không nối chuỗi SQL
[ ] Không log mật khẩu/token
[ ] Transaction nếu ghi nhiều bảng

KHI VIẾT FRONTEND
[ ] Service chỉ gọi axios + unwrap
[ ] Hook trả loading/error/reload
[ ] Component không gọi API
[ ] Page có loading/rỗng/lỗi
[ ] Form có label + disable khi submit
[ ] Toast thay alert
[ ] Không hard-code URL
[ ] Mobile-first: base → sm → md → lg → xl → 2xl → 3xl → 4xl
[ ] Nội dung co giãn 100% (không trần px), không khoảng trắng chết ở 27"/34"; max-w-reading cho đoạn văn
[ ] Bảng có overflow-x-auto, không tràn ngang
[ ] Bảng chỉ có một cột "Thao tác" (cột phụ chỉ khi có onEdit/onDelete)
[ ] Ô chọn số dòng đủ rộng (min-w-[4.5rem] pl-2 pr-8), caret không đè số
[ ] Lưới lọc = số cấp (2→2, 3→3 cột); gợi ý chỉ hiện khi danh mục rỗng
[ ] Ô lọc chiếm trọn cột, co giãn theo màn hình — không đặt trần px (kể cả 448px)
[ ] Ô tìm kiếm co giãn theo hàng (w-full / flex-1 min-w-0), không max-w-md
[ ] Danh sách phân trang server-side (?page&pageSize), không slice() mảng
[ ] Route mới bọc React.lazy + Suspense + skeleton

SAU KHI VIẾT
[ ] Đọc lại file vừa sửa
[ ] Không còn console.log debug
[ ] Đã tick hết §10 (nghiệm thu) của UC
[ ] Chức năng có màn hình đã đi tới Page + route FE + menu, không dừng ở API (E2E-01..07)
[ ] Chạy test backend + build frontend, ghi output thật (E2E-05)
[ ] Chạy npm run dev cả hai phía
[ ] Thử luồng tạo/sửa/xóa
[ ] Thử 401 và 403
[ ] Kiểm responsive: 320 / 375 / 768 / 1366 / 1920 / 2560 / 3440px
[ ] Kiểm OS scaling 100% / 125% / 150%, không có scroll ngang
[ ] Báo cáo: đã làm, file, cách kiểm, phần chưa làm
```

### 14.1. Mẫu báo cáo kết quả

```md
## Đã làm
- Thêm validate cho module tỉnh

## File thay đổi
- `backend/src/validators/san/tinhValidator.js` (mới)
- `backend/src/controllers/san/tinhController.js`
- `backend/src/routes/san/tinhRoutes.js`

## Cách kiểm
- POST thiếu tên → 422 VALIDATION_ERROR
- POST hợp lệ → 201
- UI: thêm tỉnh mới hiển thị trong bảng

## Chưa làm
- Chưa thêm test tự động (chưa có test runner)
```

### 14.2. Khi nào phải dừng và hỏi

| Tình huống | Ví dụ |
|---|---|
| Thiếu quy tắc nghiệp vụ | "Xóa tỉnh có xã thì chặn hay xóa cascade?" |
| Thay đổi phá hủy | Đổi khóa chính, xóa cột |
| Cần thêm thư viện | Muốn dùng `zod`, `helmet` |
| Đổi hợp đồng API | Đổi response format của endpoint đang dùng |
| Thiếu quyền truy cập | Không đọc được file/DB |
| Xung đột tên | 2 module cùng tên hàm khác nghĩa |
| Muốn commit/push | Người dùng phải yêu cầu rõ + xác nhận danh sách file (GIT-07..12) |

---

## 15. Phụ lục: mẫu code chuẩn

### 15.1. `shared/errors/AppError.js`

```js
class AppError extends Error {
  /**
   * @param {string} code
   * @param {number} status
   * @param {string} message
   * @param {Array<{field:string,message:string}>} [errors]
   */
  constructor(code, status, message, errors = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.errors = errors;
  }
}

module.exports = { AppError };
```

### 15.2. `shared/http/respond.js`

```js
const ok = (res, data, message) => res.status(200).json({ data, ...(message && { message }) });
const created = (res, data, message) => res.status(201).json({ data, ...(message && { message }) });
const noContent = (res) => res.status(204).end();

module.exports = { ok, created, noContent };
```

### 15.3. `middlewares/errorHandler.js`

```js
const { AppError } = require('../shared/errors/AppError');

function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      code: err.code,
      message: err.message,
      ...(err.errors.length && { errors: err.errors }),
    });
  }
  console.error('[UNHANDLED]', req.method, req.originalUrl, err.message);
  return res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: 'Đã có lỗi xảy ra, vui lòng thử lại',
  });
}

module.exports = { errorHandler };
```

### 15.4. `shared/utils/codeGenerator.js`

```js
const db = require('../../config/db');

/**
 * Sinh mã tuần tự an toàn trong transaction.
 * @param {string} prefix
 * @param {string} table
 * @param {string} column
 * @param {number} pad
 */
async function nextCode(prefix, table, column, pad = 2) {
  const { rows } = await db.query(
    `SELECT COALESCE(MAX(SUBSTRING(${column} FROM '\\d+$')::int), 0) AS max
     FROM ${table}`
  );
  const next = Number(rows[0].max) + 1;
  return `${prefix}${String(next).padStart(pad, '0')}`;
}

module.exports = { nextCode };
```

> Lưu ý: `table`/`column` chỉ nhận hằng số nội bộ, **không** nhận input người dùng.

### 15.5. `middlewares/validate.js`

Bọc hàm validator thuần (không dùng thư viện schema):

```js
// src/middlewares/validate.js
/**
 * @param {(body:any)=>any} fn hàm validator đã chuẩn hoá dữ liệu
 * @returns {import('express').RequestHandler}
 */
function validate(fn) {
  return (req, res, next) => {
    try {
      req.body = fn(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { validate };
```

Cách dùng trong route — **một kiểu duy nhất**, không trộn schema với hàm:

```js
const { validate } = require('../../middlewares/validate');
const { validateTinhCreate, validateTinhUpdate } = require('../../validators/san/tinhValidator');

router.post('/', verifyToken, requireRole('admin'), validate(validateTinhCreate), TinhController.create);
router.put('/:id', verifyToken, requireRole('admin'), validate(validateTinhUpdate), TinhController.update);
```

| Mã | Quy tắc |
|---|---|
| BE-VL-06 | `validate()` nhận **hàm validator**, không nhận tên schema; validator trả dữ liệu đã chuẩn hoá (`BE-VL-02`). |
| BE-VL-07 | `validate()` chỉ gán lại `req.body`; **không** sửa `req.params`/`req.query`. |
| BE-VL-08 | Validator ném `AppError('VALIDATION_ERROR', 422, ...)`; middleware chỉ `next(error)`, không tự `res.json`. |

### 15.6. Page CRUD tối thiểu

```jsx
// src/pages/admin/LoaiTourCRUD.jsx
import { useState } from 'react';
import CrudToolbar from '../../components/common/Crud/CrudToolbar';
import CrudDataTable from '../../components/common/Crud/CrudDataTable';
import CrudDrawer from '../../components/common/Crud/CrudDrawer';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { useLoaiTourList } from '../../hooks/useLoaiTourList';

export default function LoaiTourCRUD() {
  const { items, loading, error, reload } = useLoaiTourList();
  const [drawer, setDrawer] = useState({ open: false, editing: null });
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  return (
    <div>
      <CrudToolbar title="Loại tour" totalItems={items.length} onAdd={() => setDrawer({ open: true, editing: null })} />
      <CrudDataTable
        columns={columns}
        data={items}
        loading={loading}
        emptyText="Chưa có loại tour"
        error={error}
        keyField="loai_tour_ma"
        onEdit={(item) => setDrawer({ open: true, editing: item })}
      />
      <CrudDrawer open={drawer.open} onClose={() => setDrawer({ open: false, editing: null })}>
        {/* form */}
      </CrudDrawer>
      <ToastNotification toast={toast} />
    </div>
  );
}
```

### 15.7. Biến thể `ProtectedRoute` chuẩn

```jsx
export default function ProtectedRoute({ allowedRoles = [] }) {
  const user = useAuthUser(); // đọc từ context, không parse lại localStorage mỗi render
  if (!user) return <Navigate to="/admin/login" replace />;
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
```

---

## 16. Tra cứu nhanh

| Muốn làm gì | Sửa file nào |
|---|---|
| Thêm bảng | `db/migrations/` + model |
| Thêm cột | migration + model + validator + form + bảng |
| Thêm API | route → controller → service → model + `server.js` |
| Thêm validate | `validators/<actor>/<domain>Validator.js` |
| Đổi format lỗi | `shared/http/respond.js` + `middlewares/errorHandler.js` |
| Thêm quyền | `middlewares/auth.js` + route |
| Đổi URL API | `frontend/.env` (không sửa code) |
| Thêm màn hình | `pages/` + `routes/` + menu layout |
| Thêm phân trang | BE: `LIMIT/OFFSET` + `meta` (§6.5) · FE: hook `FE-PAG-08` + thanh phân trang |
| Thêm lazy-load | `routes/<Actor>Routes.jsx` → `lazy(() => import(...))` + `Suspense` |
| Thêm gọi API | `services/` |
| Thêm logic tải dữ liệu | `hooks/` |
| Đổi giao diện chung | `components/common/` |
| Đổi màu/font | `tailwind.config.js` |
| Đổi menu | file layout của actor (`AdminRoutes`/`HotelRoutes`) |
| Commit / push code | **Không tự làm** — AI đề xuất file + message + lệnh; người dùng tự chạy (§12.6.1) |
| Sửa responsive | `tailwind.config.js` (screens 3xl/4xl) + layout (`w-full`, không trần px) |
| Thêm breakpoint | `tailwind.config.js` → mục `screens` |
| Giới hạn bề rộng nội dung | `w-full` + padding ngang; chỉ đoạn văn dùng `max-w-reading` |
| Code một chức năng | UC tương ứng trong `docs/use-cases/` (§17) |
| Thêm chức năng chưa có UC | Tạo UC từ `docs/use-cases/_TEMPLATE.md` → chốt → mới code |
| Đọc khóa chính / đối chiếu sơ đồ CDM | §18 + bản đánh dấu `TaiLieu/nienluannghanh_danh_dau.cdm` |

### 16.1. Bảng tra lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Xử lý |
|---|---|---|
| `401` ngay sau đăng nhập | Token không được gắn header | Kiểm tra interceptor |
| `404` dù route có | Chưa mount trong `server.js` | Mount lại |
| Dữ liệu trả về `undefined` | Bóc vỏ sai (`res.data.data`) | Dùng `unwrap` |
| Không xóa được bản ghi | Vi phạm FK | Bắt `23503`, trả `409` |
| Trùng mã khi thêm nhanh | Sinh mã `max+1` | Dùng transaction/lock |
| UI không cập nhật | Không gọi `reload()` sau lưu | Gọi lại sau mutation |
| `CORS` error | Thiếu origin trong allowlist | Thêm vào `CORS_ORIGIN` |
| Ảnh không hiển thị | Sai đường dẫn `/uploads` | Kiểm tra static + tên file |
| Scroll ngang trên mobile | Phần tử có width cố định | `w-full`, `overflow-x-auto`, bỏ `w-[...px]` |
| Nội dung dồn góc trên 27"/29" | Thiếu grid + padding | Grid 12 cột + `w-full` + padding ngang |
| Hai cột "Thao tác" trong bảng | Trang khai báo cột actions + bảng tự thêm cột | Chỉ dùng một: bỏ prop thừa hoặc để `CrudDataTable` tự vẽ (§FE-CP-09) |
| Caret đè số ở ô "Số dòng" | `px-2` đè `padding-right` của plugin forms | `min-w-[4.5rem] pl-2 pr-8` (§FE-PAG-15) |
| Chữ quá nhỏ trên màn lớn | Font dùng `px` cứng | Dùng `rem`, không scale theo `vw` |
| Layout vỡ khi zoom 150% | Kích thước tuyệt đối | Dùng `rem`/`%`/`flex`, test lại |

---

## 17. Use case — hợp đồng task

Tài liệu này là **luật chung**. Mỗi chức năng cụ thể có một **hợp đồng riêng** trong `docs/use-cases/`. AI đọc luật chung một lần, và đọc hợp đồng của đúng task trước khi code.

### 17.1. Cấu trúc

```
docs/use-cases/
├── README.md                  # quy ước ID + từ điển ENTITY + bảng truy vết
├── _TEMPLATE.md               # bản trống
└── UC-ADM-TINH-01.md          # Thêm tỉnh   (mẫu đầy đủ)
    UC-ADM-TINH-02.md          # Sửa tỉnh    (mẫu đầy đủ)
    UC-ADM-TINH-03.md          # Xoá tỉnh    (mẫu đầy đủ)
```

Mỗi file UC có 13 mục cố định:

| Mục | Nội dung | Dùng để |
|---|---|---|
| §0 | Thông tin (ID, actor, API, màn hình, quy tắc, trạng thái) | Định tuyến, tra cứu |
| §1 | Mục tiêu | Chặn hiểu sai phạm vi |
| §2 | Tiền điều kiện | Sinh middleware + `ProtectedRoute` |
| §3 | Hậu điều kiện | Sinh assertion/test |
| §4 | Dữ liệu vào | Sinh validator |
| §5 | Dữ liệu ra | Sinh response |
| §6 | Luồng chính | Sinh controller/service |
| §7 | Luồng thay thế | Sinh nhánh `if` hợp lệ |
| §8 | Luồng lỗi | Sinh `AppError` + bảng mã lỗi |
| §9 | Ánh xạ code | Biết sửa file nào, không đoán |
| §10 | Tiêu chí nghiệm thu | Sinh test Given/When/Then |
| §11 | Chênh lệch với code hiện tại | Biết phần nào còn thiếu so với đích |
| §12 | Câu hỏi mở | Biết chỗ phải dừng và hỏi |

### 17.2. Quy tắc

| Mã | Quy tắc |
|---|---|
| UC-01 | Mỗi chức năng MUST có 1 file UC: `UC-<ACTOR>-<ENTITY>-<NN>.md`; 1 UC = 1 hành động của 1 actor trên 1 entity. |
| UC-02 | Trước khi code, MUST grep `docs/use-cases/` để tìm UC; không có → **dừng và hỏi** (`CLARIFY-01`), không tự suy ra hợp đồng. |
| UC-03 | UC MUST có đủ 13 mục §0–§12 theo `_TEMPLATE.md`; mục không áp dụng ghi **"Không có"**, cấm bỏ trống. |
| UC-04 | Mỗi bước luồng MUST là hành động kiểm chứng được. Cấm "xử lý phù hợp", "v.v.", "tuỳ trường hợp". |
| UC-05 | Mọi nhánh lỗi MUST có mã `E<n>` + HTTP + `code` chuẩn (§6.3) + message hiển thị; thiếu `code` là lỗi. |
| UC-06 | §9 MUST trỏ đúng file/hàm đang tồn tại, hoặc ghi rõ **"chưa tồn tại"** kèm quy tắc tạo. Cấm bịa đường dẫn. |
| UC-07 | §11 MUST phản ánh code thật tại thời điểm viết. Cấm ghi "đã implement" khi còn dòng chưa xử lý. |
| UC-08 | UC `draft` còn câu hỏi ở §12 → chỉ code phần đã chốt; phần mở MUST hỏi trước. |
| UC-09 | Đổi hợp đồng API (trường, mã lỗi, hình dạng response) MUST sửa UC **và** code BE + FE trong cùng một lần; cấm để UC lệch code. |
| UC-10 | Bảng truy vết `docs/use-cases/README.md` §5 MUST cập nhật khi thêm/xoá UC. |
| UC-11 | UC `implemented` MUST chỉ chuyển sang `deprecated` khi có UC thay thế; cấm xoá file UC. |

### 17.3. Thứ tự đọc khi nhận task

```
1. AGENTS.md                      → luật bất biến, quy trình
2. docs/use-cases/<UC>.md         → hợp đồng của đúng task này
3. Tài liệu này, đúng chương      → theo bảng định tuyến §0.5
4. Code hiện tại                  → đối chiếu §11 của UC
```

UC **không thay thế** tài liệu này; UC chỉ gắn luật chung vào một chức năng cụ thể.

---

## 18. Đọc sơ đồ CDM

Sơ đồ khái niệm (PowerDesigner 16): `TaiLieu/NienLuanNghanh.cdm` — **nguồn, cấm sửa**. Bản đánh dấu đối chiếu: `TaiLieu/nienluannghanh_danh_dau.cdm` — **chỉ sửa bản này**; `TaiLieu/nienluannghanh_danh_dau.cdb` chỉ là bản sao lưu do PowerDesigner tự ghi, **không sửa tay** (mở `.cdm` bằng PowerDesigner rồi lưu là `.cdb` tự cập nhật).

### 18.1. Khóa chính của entity

| Mã | Quy tắc |
|---|---|
| CDM-01 | `PK(entity) = PK riêng ∪ PK của các cha`, **chỉ qua quan hệ có dấu phụ thuộc**; quan hệ thường (kể cả 1-1) không cộng PK. |
| CDM-02 | Xác định con theo `DependentRole`: `B` → `Object1` là con, `A` → `Object2` là con. Cấm đoán theo tên quan hệ hay kiểu mũi tên. |
| CDM-03 | PK riêng = `PrimaryIdentifier` → identifier được trỏ tới → các `Identifier.Attributes`. Entity không có `PrimaryIdentifier` thì PK riêng rỗng. |
| CDM-04 | Cộng PK đệ quy nhiều cấp (cha của cha), chặn vòng lặp; mỗi cột chỉ lấy một lần. |
| CDM-05 | So với DB: đổi mã CDM sang cột SQL qua dòng `• Khác tên` của bản đánh dấu, so ở dạng lowercase; PK thật đọc từ `ALTER TABLE … ADD CONSTRAINT … PRIMARY KEY (…)` trong `TaiLieu/backup_cautruc_cacbang.sql`. |
| CDM-06 | Không sửa `TaiLieu/NienLuanNghanh.cdm` và DB. Bản đánh dấu được đồng bộ **cột và kiểu dữ liệu** theo SQL (thêm/xóa/đổi tên cột, đổi kiểu, độ dài, độ chính xác); **không** tự đổi bảng, quan hệ hay khóa chính — chỉ đổi khi có quyết định của người dùng (CDM-10). |
| CDM-07 | Cột khóa ngoại do quan hệ sinh ra (kể cả quan hệ thường, không có `DependentRole`) được tính là thuộc tính hiệu dụng của entity con: không báo thiếu cột, không cần khai báo lại thành `EntityAttribute` (ví dụ `MAGIAMGIAKHACHSAN.ks_ma` qua quan hệ `1,1` tới `KHACHSAN`). |
| CDM-08 | Entity không có `PrimaryIdentifier` và không có PK kế thừa: nếu **mọi cột PK của SQL** đều có trong tập thuộc tính hiệu dụng thì ghi `KHỚP` kèm chú thích "CDM chưa đánh dấu identifier — PK suy theo cột"; nếu thiếu cột PK thì ghi `LỆCH — CDM chưa khai báo PK`. Cấm tự thêm identifier hay đổi PK; chỉ làm khi người dùng chốt (CDM-10). |
| CDM-09 | Trong bản đánh dấu, thuộc tính khóa ngoại **khai tay** trùng cột mà quan hệ đã cấp (CDM-07) được xóa để chỉ còn một nguồn duy nhất. Chỉ xóa `EntityAttribute`, không xóa `DataItem`, không xóa/đổi quan hệ. Nếu bảng cha chưa có identifier (hoặc chưa có quan hệ) thì quan hệ không sinh lại cột: entity đó phải được ghi `LỆCH` kèm cột thiếu (chỉ trừ cột FK **ngoài PK** do quan hệ thường cấp — xem ghi chú dưới bảng), **không** được thêm identifier hay thêm quan hệ để "chữa" nhãn (chỉ làm khi người dùng chốt mô hình — CDM-10). |
| CDM-10 | Quyết định chốt mô hình ngày 12/12/2026 (người dùng đồng ý, **không** đổi DB): `GIA_PHONG` dùng identifier `GP_ID` (PK thay thế, khớp `gia_phong_pkey`) và `TRANGTHAIDUYETPHONG` được bổ sung identifier `TTDP_MA`; bốn quan hệ `GIA_PHONG–PHONG`, `PHONG_KHUNG_GIO–GIA_PHONG`, `CHITIETTRANGTHAIDUYETPHONG–PHONG`, `CHITIETTRANGTHAIDUYETPHONG–TRANGTHAIDUYETPHONG` bỏ `DependentRole` (thành quan hệ thường) để khóa ngoại không bị cộng vào PK. Lý do: `gia_phong.gp_thoidiem` là **ngày ghi nhận** (backend luôn ghi `CURRENT_DATE`), không phải khóa nghiệp vụ; PK tổng hợp `gp_thoidiem + phong_ma + kg_ma` sẽ chặn nhầm các thao tác đang hợp lệ bằng lỗi `23505`. Ngoại lệ này chỉ áp cho đúng 4 quan hệ và 2 identifier nêu trên. |

**Ghi chú — nét vẽ quan hệ chính là khóa ngoại** (không thay CDM-01..09). Với quan hệ **thường** (không có `DependentRole`), cột FK không hiện thành `EntityAttribute` trong ô entity nhưng đã tồn tại theo nét vẽ: nếu có quan hệ nối con với cha và bảng cha có PK trong SQL thì cột FK **không tính là thiếu**. Vì vậy `HOADONKHACHSAN` được ghi `KHỚP`: `LT_MA` do quan hệ “Hóa đơn khách sạn của chi tiết lịch trình” → `LICHTRINH`, `MGG_KS_MA` do quan hệ “Hóa đơn khách sạn có mã giảm giá” → `MAGIAMGIAKHACHSAN` cấp, đúng như cách `MAGIAMGIAKHACHSAN.KS_MA` được quan hệ tới `KHACHSAN` cấp. Tương tự, `PHONG` được ghi `KHỚP` nhờ quan hệ tới `LOAIPHONG` cấp `LP_MA`, và `PHONG_KHUNG_GIO` nhờ quan hệ tới `KHACHSAN` cấp `KS_MA`. Ghi chú này **không** áp cho cột FK nằm **trong PK**: PK vẫn tính theo identifier CDM (CDM-01..04), nên quan hệ **phụ thuộc** mà bảng cha chưa khai identifier thì PK con vẫn thiếu cột và entity đó vẫn phải ghi `LỆCH` kèm cột thiếu. Muốn hết lệch thì **bổ sung identifier cho bảng cha** (như `TRANGTHAIDON.TTD_MA`, `TRANGTHAIDUYETPHONG.TTDP_MA` đã bổ sung ngày 12/12/2026), không khai lại thuộc tính FK bằng tay.

### 18.2. Đọc file `.cdm`

- Sơ đồ nằm ở `Model/c:ConceptualDiagrams/o:ConceptualDiagram`, **không** đọc `DefaultDiagram`.
- Entity: `c:Entities/o:Entity`, mã ở `a:Code`; thuộc tính `c:Attributes/o:EntityAttribute` → `c:DataItem/o:DataItem Ref` → `c:DataItems/o:DataItem/a:Code`.
- Khóa: `c:PrimaryIdentifier/o:Identifier Ref` → `c:Identifiers/o:Identifier` → `c:Identifier.Attributes/o:EntityAttribute Ref`.
- Quan hệ: `c:Relationships/o:Relationship` → `c:Object1/o:Entity Ref`, `c:Object2/o:Entity Ref`, `a:DependentRole`.
- Trên hình, đầu ghi `1,n` / `0,n` thường là con — chỉ dùng làm gợi ý; `DependentRole` mới quyết định.

### 18.3. Quy ước bản đánh dấu

- Chỉ entity LỆCH (hoặc KHÔNG CÓ BẢNG) và entity **MỚI THÊM** mới có Comment + TextSymbol và tô màu; entity KHỚP giữ nguyên màu gốc, không gắn nhãn, không chú thích.
- Tiêu đề: `⚠ … LỆCH`, `✖ … KHÔNG CÓ BẢNG`.
- Màu: đỏ đậm `9211135` (#FF8C8C) = LỆCH hoặc KHÔNG CÓ BẢNG. Nền xanh lá nhạt `13434828` (#CCFFCC) = bảng **MỚI THÊM** (đã có trong DB, mới bổ sung vào CDM); entity mới kèm `a:Comment` mở đầu `➕ BẢNG MỚI <ngày>` và một `TextSymbol` `➕ <MÃ> — BẢNG MỚI <ngày>` đặt ngay trên entity, **không** mang nhãn LỆCH. Không còn dùng đỏ nhạt cho KHỚP.
- Entity KHỚP được trả về đúng kiểu gốc: `LineColor` 11184640, `FillColor` 16777136, `GradientEndColor` 16777215; đã xóa hậu tố `✓ KHỚP` trong `a:Name`, toàn bộ `a:Comment` và `TextSymbol` của entity đó.
- Khung chú giải là một `TextSymbol` độc lập (17 dòng, không gắn `c:Object`) đặt phía trên `KHACHSAN`, ghi số bảng LỆCH/khớp, các lưu ý n-n, bảng thiếu, việc xóa thuộc tính FK khai tay và danh sách bảng mới thêm (nền xanh).
- Mỗi entity LỆCH ghi rõ **hướng lệch** trong Comment: `• SQL có mà CDM không có (trong PK): …` và `• CDM có mà SQL không có (trong PK): …`; danh sách rỗng ghi `không`. Luôn nêu cột đó có tồn tại ở bên kia hay không, không chỉ liệt kê hai danh sách PK.
- Cột và kiểu dữ liệu của cụm khách sạn trong bản đánh dấu đã đồng bộ theo `TaiLieu/backup_cautruc_cacbang.sql` ngày 12/12/2026 (kể cả `DIA_CHI.DC_MA` A50→A10 vì là cha của `KHACHSAN`). Sau đó xóa 5 thuộc tính FK khai tay theo CDM-09; `PHONG.NHOM_PHONG_MA` không phải FK (SQL không có ràng buộc) nên vẫn là thuộc tính thường. Ngày 12/12/2026 chốt lại khóa: identifier `GIA_PHONG` chuyển từ `GP_THOIDIEM` sang `GP_ID`, bổ sung identifier `TTDP_MA` cho `TRANGTHAIDUYETPHONG`, và 4 quan hệ `GIA_PHONG–PHONG`, `PHONG_KHUNG_GIO–GIA_PHONG`, `CHITIETTRANGTHAIDUYETPHONG–PHONG`, `CHITIETTRANGTHAIDUYETPHONG–TRANGTHAIDUYETPHONG` chuyển thành **quan hệ thường** (bỏ `DependentRole`) để khóa ngoại không bị cộng vào PK. Kết quả: **47/47 entity KHỚP** (xem §18.4).
- Không sửa tên hiển thị trực tiếp trong PD: `SynchroCode` có thể đồng bộ ngược vào `Code`; nhờ AI sửa nhãn.

### 18.4. Căn cứ kiểm chứng

- Sơ đồ có 185 quan hệ, 81 quan hệ có `DependentRole` (58 `B`, 23 `A`), 104 quan hệ thường.
- Đối chiếu 133 bảng trong `TaiLieu/backup_cautruc_cacbang.sql`: 81/81 quan hệ **phụ thuộc** có cả hai phía là bảng SQL đều có bảng cha có PK; 77/81 quan hệ có PK cha nằm trong PK con; 4 quan hệ còn lại thuộc 2 bảng dùng PK thay thế (`giathamquan.gtq_ma`, `thongtinnhantien_kdl` với PK `bf_ma + du_ma`) nên không tính là sai. Trong 104 quan hệ **thường**, 94 cặp có FK thật trong SQL và toàn bộ cột FK nằm **ngoài** PK con; 10 cặp còn lại là quan hệ logic/n-n hoặc nối entity chưa có bảng (`ENTITY_118`, `ENTITY_119`, `ENTITY_120`, `ENTITY_122`). Bốn quan hệ chuyển từ phụ thuộc sang thường ngày 12/12/2026 (`GIA_PHONG–PHONG`, `PHONG_KHUNG_GIO–GIA_PHONG`, `CHITIETTRANGTHAIDUYETPHONG–PHONG`, `CHITIETTRANGTHAIDUYETPHONG–TRANGTHAIDUYETPHONG`) và hai quan hệ thường mới vẽ (`LOAIPHONG–PHONG`, `PHONG_KHUNG_GIO–KHACHSAN`) đều có FK tương ứng trong SQL; 5 quan hệ thường thêm ngày 13/12/2026 (`SAN_GUI_THONG_BAO`, `THONG_BAO_GUI_KHACH_SAN`, `THONG_BAO_CO_HINH_ANH`, `THONG_BAO_CO_TEP_DINH_KEM`, `KHACH_SAN_NHAN_THONG_BAO`) cũng có FK ngoài PK trong 4 bảng `thongbao_admin*`.
- Cụm khách sạn trong bản đánh dấu: 47 entity — **47 KHỚP, 0 LỆCH**, 0 KHÔNG CÓ BẢNG (`TIENNGHI_HINHANH` trước đây nay là `TIENNGHI_PHONG`, khớp bảng `tiennghi_phong`: 6 cột riêng cộng `tn_ma`, `phong_ma` do hai quan hệ phụ thuộc cấp; 4 entity `THONGBAO_ADMIN*` thêm ngày 13/12/2026 khớp 4 bảng mới).
- Ngày 12/12/2026 bản đánh dấu xóa **5 thuộc tính khóa ngoại khai tay** theo CDM-09: `HOADONKHACHSAN.LT_MA`, `HOADONKHACHSAN.MGG_KS_MA`, `CHITIETTRANGTHAIDUYETPHONG.TTDP_MA`, `PHONG.LP_MA`, `PHONG_KHUNG_GIO.KS_MA`. `PHONG.NHOM_PHONG_MA` **không phải FK** (SQL không có ràng buộc) nên vẫn là thuộc tính thường. Các cột FK này được tính theo ghi chú §18.1 nhờ quan hệ đã vẽ, nên `HOADONKHACHSAN`, `PHONG`, `PHONG_KHUNG_GIO` `KHỚP` mà không cần khai lại.
- Khóa chính của 47 entity đã trùng SQL, gồm 3 chỗ từng lệch: `GIA_PHONG` (identifier `GP_ID`, khớp `gia_phong_pkey`), `CHITIETTRANGTHAIDUYETPHONG` (identifier `ID`, khớp `chi_tiet_tt_duyet_phong_pkey`), `TRANGTHAIDUYETPHONG` (bổ sung identifier `TTDP_MA`, khớp `trang_thai_duyet_phong_pkey`); `CHITIETTRANGTHAI_HDKS` khớp sau khi `TRANGTHAIDON` có identifier `TTD_MA`.
- Vì sao `GIA_PHONG` giữ **PK thay thế `gp_id`** (không đổi DB theo PK tổng hợp): cột `gp_thoidiem` là **ngày ghi nhận**, backend luôn ghi `CURRENT_DATE` (`backend/src/models/khachsan/giaPhongModel.js`), nên một phòng + một khung giờ có thể có nhiều dòng trong cùng ngày (giá mặc định và nhiều đợt giá). PK `gp_thoidiem + phong_ma + kg_ma` sẽ chặn các thao tác đang hợp lệ (lưu lại giá mặc định trong ngày, tạo đợt giá cùng ngày) bằng lỗi `23505`. `gp_id` đã có sẵn trong CDM nên chỉ cần chuyển identifier, không đổi DB.
- 47 entity KHỚP khớp cả **cột và kiểu dữ liệu** với SQL (`0` cột thiếu, `0` cột thừa, `0` kiểu lệch).
- Lệch theo hướng bảng/quan hệ: **DB có mà CDM không có** 3 bảng `loaidichvuks`, `hinhanhkhachsan`, `chitietkhomgg_khachsan`; **CDM có mà DB không có**: không còn — bảng nối cho quan hệ n-n `KHU–DICHVUKS` (`DICH_VU_THUOC_KHU`, không có `DependentRole`) đã được tạo bằng migration `backend/db/migrations/001_create_dichvuks_khu.sql` ngày 12/12/2026 (UC-KS-DICHVUKS-01); trong 47 entity của cụm không còn entity nào chỉ có trong CDM. Ngoài cụm còn 7 entity tạm `ENTITY_116..ENTITY_122` chưa đặt mã, chưa có thuộc tính nên **chưa đối chiếu được** (không tính vào 47 entity ở trên).
- Bản đánh dấu hiện có 126 entity, 185 quan hệ, 5 `TextSymbol` (1 khung chú giải + 4 nhãn `➕ … BẢNG MỚI`); không còn entity nào mang nhãn LỆCH hay bị tô đỏ; 4 bảng mới thêm tô nền xanh `13434828`.
- Ngày 13/12/2026 thêm vào bản đánh dấu 4 entity mới theo migration `backend/db/migrations/002_create_thongbao_admin.sql`: `THONGBAO_ADMIN` (PK `TBA_MA`), `THONGBAO_ADMIN_KS` (PK `TBAKS_MA`, UNIQUE `(TBA_MA, KS_MA)` ghi ở Comment), `THONGBAO_ADMIN_HINHANH` (PK `TBAH_MA`), `THONGBAO_ADMIN_TEPDINHKEM` (PK `TBAT_MA`). Cột FK `STMDTL_MA`, `TBA_MA`, `KS_MA` do 5 quan hệ **thường** cấp (không cộng PK), đúng CDM-07/CDM-09.
- Ngày 14/12/2026 migration `backend/db/migrations/003_create_kien_nghi.sql` thêm 5 bảng nghiệp vụ kiến nghị: `trang_thai_kien_nghi` (PK `ttkn_ma`), `kiennghi` (PK `kn_ma`), `kiennghi_traodoi` (PK `kntd_ma`), `kiennghi_hinhanh` (PK `knh_ma`), `kiennghi_tepdinhkem` (PK `knt_ma`) cùng 7 index nghiệp vụ. Các bảng này **chưa được vẽ** trong `TaiLieu/nienluannghanh_danh_dau.cdm`, nên số liệu 126 entity / 185 quan hệ ở trên giữ nguyên; khi vẽ cần 7 quan hệ **thường** (toàn bộ cột FK nằm ngoài PK con): `KIENNGHI–TRANG_THAI_KIEN_NGHI`, `KIENNGHI–KHACH_SAN`, `KIENNGHI_TRAODOI–KIENNGHI`, `KIENNGHI_TRAODOI–KHACH_SAN`, `KIENNGHI_TRAODOI–SAN_THUONG_MAI_DIEN_TU_DU_LICH`, `KIENNGHI_HINHANH–KIENNGHI_TRAODOI`, `KIENNGHI_TEPDINHKEM–KIENNGHI_TRAODOI`.
- Ngày 16/12/2026 migration `backend/db/migrations/029_phong_da_dat.sql` thêm bảng gán phòng vật lý cho đơn `phong_da_dat`: PK `(phong_ma, kg_ma, pdd_ngay)`, UNIQUE `(hdks_ma, pdd_donvi, kg_ma, pdd_ngay)`, 3 FK (`phong_ma` → `phong`, `kg_ma` → `phong_khung_gio`, `hdks_ma` → `hoadonkhachsan`) và 1 index phụ `idx_phong_da_dat_kg_ma`. Bảng **chưa được vẽ** trong `TaiLieu/nienluannghanh_danh_dau.cdm`, nên số liệu 126 entity / 185 quan hệ giữ nguyên; khi vẽ cần 2 quan hệ **phụ thuộc** (`PHONG_DA_DAT–PHONG` cấp `phong_ma`, `PHONG_DA_DAT–PHONG_KHUNG_GIO` cấp `kg_ma`) và 1 quan hệ **thường** (`PHONG_DA_DAT–HOADONKHACHSAN`, cột `hdks_ma` nằm ngoài PK).

---

*Hết tài liệu — phiên bản 1.0.0. Không còn nội dung AI.*



