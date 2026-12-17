# QUY TẮC LÀM VIỆC TRONG REPO NÀY

> File này OpenCode **tự nạp mỗi phiên**. Đọc hết trước khi sửa bất kỳ file nào.
> Nguồn chi tiết: **`docs/YEU_CAU_KY_THUAT.md`** (bản `.xlsx` chỉ để đọc, không sửa).

---

## 0. Ghi file: gom nháp rồi apply một lượt

> Người dùng cần test app trong lúc AI code. Mỗi lần lưu file làm Vite/nodemon
> restart, nên **không sửa lắt nhắt trong repo**. Áp dụng cho mọi task: code,
> docs, cấu hình.

1. **Không ghi vào repo khi đang code.** Soạn đầy đủ nội dung — kể cả file mới —
   trong `%TEMP%\opencode\stage\<task>\`, rà cú pháp/lint trên **bản nháp**.
   Trong thời gian này repo không đổi để người dùng test.
2. **Apply một lượt** khi đã xong: một lệnh copy/xoá duy nhất đưa toàn bộ file
   vào repo. Trước khi ghi, báo rõ: **"Chuẩn bị ghi N file trong một lượt"**.
3. **Kiểm ngay sau apply**: `npm test`, eslint file đã sửa, `vite build`, rồi
   kiểm API/UI; báo cáo phải có output thật.
4. **Dọn thư mục stage** sau khi apply và kiểm xong.
5. Không chạy formatter tự động, không sửa lặt vặt khi người dùng đang test.
6. Ngoại lệ duy nhất: người dùng yêu cầu rõ "sửa trực tiếp file X" → chỉ ghi
   đúng file đó, không kèm thay đổi khác.
7. **Chế độ "chỉ bàn phương án"** (`CLARIFY-09`, §4.2): người dùng ghi "chỉ bàn
   phương án" → **không ghi bất kỳ file nào** (kể cả stage), chỉ chốt phương án + kế
   hoạch và chờ câu cho phép "làm đi".

---

## 1. Bốn việc bắt buộc trước khi code

1. **Tìm UC** trong `docs/use-cases/` cho đúng task (grep theo API, màn hình, entity).
   - Người dùng đưa phiếu `docs/YEU_CAU_CHUC_NANG.xlsx` → chạy `python tools\doc_yeu_cau.py` trước, rồi mới tạo UC.
   - Không có UC → **dừng, hỏi**: "Task này thuộc UC nào? Có cần tạo UC mới không?"
   - UC `draft` còn câu hỏi ở §12 → chỉ code phần đã chốt, phần mở phải hỏi.
2. **Đọc đúng chương** của `docs/YEU_CAU_KY_THUAT.md` theo bảng định tuyến §2 dưới đây.
3. **Grep xác nhận** mọi định danh sẽ dùng (file, hàm, biến, cột, route, env) — không đoán.
4. **Mơ hồ → hỏi** trước khi viết (mẫu câu hỏi ở §4).

Không làm đủ 4 việc trên thì không được tạo/sửa file.

---

## 2. Bảng định tuyến: làm gì → đọc chương nào

| Tác vụ | Chương bắt buộc đọc |
|---|---|
| Code một chức năng | **UC tương ứng** trong `docs/use-cases/` (§17) |
| Thêm/sửa API backend | §2, §5.1, §6.2–6.6, §7 |
| Thêm/sửa giao diện | §5.2, §8 (nhất là **§8.14 responsive**, **§8.15 phân trang/lazy-load**), §9 |
| Giá khách phải trả / phí sàn | **§7.13** (`GIA-01..08`) + `docs/use-cases/UC-KH-GIA-01.md` |
| Thêm module/entity mới | §10.1 (bảng chuẩn B1–B7 + F1–F4), §10.2, §17.2 |
| Đổi schema / thêm bảng, cột | §7.5, §7.6, §10.2 (EXT-05) |
| Việc liên quan đăng nhập, quyền | §7.8, §12.2 |
| Không biết đặt file ở đâu | §4 |
| Không biết việc này thuộc lớp nào | §5, §11 |
| Review / nghiệm thu | §12.9, §14, và §10 của UC |
| Đang sửa nợ kỹ thuật | §13 (đúng thứ tự P0 → P3) |
| Cần mẫu code chuẩn | §15 |
| Viết/sửa use case | §17 + `docs/use-cases/_TEMPLATE.md` |
| Đọc/đối chiếu sơ đồ CDM (khóa chính, entity ↔ bảng) | §18 + `TaiLieu/nienluannghanh_danh_dau.cdm` |

Đọc bằng `read` với `offset` tìm qua `grep -n "^## 7\."` — không cần đọc cả 2.000 dòng.

---

## 3. Luật bất biến (không ngoại lệ)

### 3.1. Không bịa — `NOFAB-01..07`

- Cấm bịa endpoint, route, bảng, cột, hàm, biến, file, thư viện **không tồn tại**.
- Cấm bịa kết quả test/lint/build. Chỉ nói "đã chạy" khi có output thật.
- Cấm tạo file giả, mock tạm, dữ liệu hard-code để "cho đủ cấu trúc" trong code giao.
- Không chắc → ghi **"chưa xác minh"**, không trình bày phỏng đoán như sự thật.
- Cấm nói "đã sửa xong" khi chưa đọc lại file sau khi sửa.

### 3.2. Hỏi khi mơ hồ — `CLARIFY-01..09`

Dừng và hỏi khi gặp:

| Tình huống | Ví dụ |
|---|---|
| Thiếu quy tắc nghiệp vụ | "Xóa tỉnh đang có xã: chặn hay cascade?" |
| Hai tài liệu mâu thuẫn | Doc nói xóa mềm, code đang xóa cứng |
| Thay đổi phá hủy | Đổi khóa chính, xóa cột, đổi kiểu tiền |
| Cần thêm thư viện | `zod`, `helmet`, `react-query` |
| Đổi hợp đồng API | Đổi format response của endpoint đang chạy |
| Thiếu quyền truy cập | Không đọc được file/DB |
| Ảnh hưởng dữ liệu thật | Chạy migration, xóa bản ghi — AI **chỉ đưa lệnh**, người dùng tự chạy (§3.7) |
| Người dùng ghi **"chỉ bàn phương án"** | Chỉ chốt phương án, **không** ghi file, không code (§4.2, `CLARIFY-09`) |

Cấm tự chọn ngầm rồi báo "đã hiểu theo hướng...". Nếu bị yêu cầu "cứ làm đi" → ghi rõ giả định trong báo cáo và đánh dấu chỗ cần xác nhận.

### 3.3. Responsive — mọi kích thước màn hình

Giao diện phải dùng được từ **320px đến 3440px**, gồm 27" (2560×1440) và 29"/34" ultrawide.

- Mobile-first: `base → sm → md → lg → xl → 2xl → 3xl(1920) → 4xl(2560)`.
- Không có cuộn ngang ở mọi bề rộng ≥ 320px.
- Nội dung dùng `w-full` + padding ngang, **co giãn 100%** tới 3440px (không trần px); đoạn văn `max-w-reading` (72ch).
- Ultrawide: **tăng số cột**, không tăng cỡ chữ; ≥ 2560px dùng master–detail 2 panel.
- Bảng: `overflow-x-auto` + sticky cột đầu.
- Chỉ **một** cột "Thao tác" mỗi bảng; bảng dùng chung chỉ vẽ khi có `onEdit/onDelete`.
- Ô chọn số dòng đủ rộng (`min-w-[4.5rem] pl-2 pr-8`) để caret không đè số.
- Bộ lọc nhiều cấp: lưới = số cấp (2→2, 3→3 cột); gợi ý chỉ hiện khi danh mục rỗng.
- Ô lọc luôn chiếm trọn cột và co giãn theo màn hình; **không** đặt trần px cho ô lọc (kể cả 448px).
- Ô tìm kiếm co giãn theo hàng (`w-full`, `flex-1 min-w-0`); **không** đặt `max-w-md`/trần px cho ô tìm kiếm.
- Dùng `min-h-dvh`, không `h-screen`/`100vh` cho layout chính.
- Modal/Drawer: **nổi giữa vùng nội dung** ở mọi bề rộng (cấm drawer trượt ngang, cấm dính đáy),
  **cao theo nội dung**, chỉ đặt **trần 80%** vùng nội dung (`max-h-[80dvh]`,
  `max-w-[min(80%, bậc)]`); mobile `92vw × 88dvh`; cấm `h-dvh`/`h-full`/`h-4/5` cho hộp thoại
  (`FE-RSP-12`, `FE-RSP-23`).
- Test ở **100% / 125% / 150% OS scaling**, không chỉ zoom trình duyệt.

Chi tiết đầy đủ: §8.14 (`FE-RSP-01..18`).

### 3.4. Danh sách luôn phân trang, route luôn lazy-load

Không phải tối ưu tuỳ chọn — thiếu là lỗi.

- Mọi danh sách MUST phân trang **phía server**: `?page=1&pageSize=20`; mặc định 20, tối đa 100.
- **Cấm** tải hết dữ liệu rồi `slice()` để chia trang.
- Hook danh sách trả `meta` + `setPage`; đổi filter/tìm kiếm → về trang 1; xoá dòng cuối của trang cuối → lùi 1 trang.
- Mọi route (trừ login) MUST `React.lazy` + `<Suspense>` + skeleton giữ chỗ.
- Ảnh `loading="lazy"`; thư viện nặng (chart/editor/map) `import()` khi mở.
- Đổi trang nhanh: huỷ hoặc bỏ qua response cũ (AbortController hoặc cờ `ignore`).

Chi tiết: §8.15 (`FE-PAG-01..14`, `FE-LZY-01..08`) · backend `PERF-07`.

### 3.5. Không tự Git — `GIT-07..12`

**Mặc định: không đụng vào Git.** Commit/push là việc của con người.

- **Cấm** tự chạy `git add`, `git commit`, `git push`, `git tag`, `git stash`, `git merge`, `git rebase`.
- **Cấm** tạo/xoá branch, `gh pr create`, `gh pr merge`, `git config`, `gh auth`, `git remote add`.
- **Cấm** lệnh phá huỷ: `push --force`, `reset --hard`, `clean -fd`, `checkout -- .`, `commit --amend`.
- **Được** đọc: `git status`, `git diff`, `git log`.
- Muốn commit thì **đề xuất** trong báo cáo: danh sách file + message + lệnh, để người dùng tự chạy.
- Nếu người dùng yêu cầu rõ: liệt kê file → đề xuất message → **chờ xác nhận** → chạy đúng lệnh đó. Push phải được yêu cầu riêng.
- **Cấm** tự commit rồi báo "đã commit xong".

Chi tiết: §12.6.1 (`GIT-07..12`).

### 3.6. Chức năng phải đi tới frontend — `E2E-01..07`

Mỗi task chức năng là **một mạch từ API tới giao diện**, không bàn giao nửa đường.

- Chức năng có màn hình MUST code đủ `Model → Service → Validator → Controller → Route → FE Service → Hook → Page/Component → Route FE + Menu` rồi mới báo xong.
- Page MUST đủ loading/rỗng/lỗi; danh sách phân trang server, route lazy, responsive.
- Đổi hợp đồng API MUST sửa FE service/hook/page trong cùng lần.
- Chức năng thuần backend (job/webhook/endpoint nội bộ): ghi rõ **"không có UI"** + lý do trong UC và báo cáo; cấm tạo trang giả.
- Trước khi báo xong MUST chạy test backend + build frontend (lint file đã sửa nếu có) và ghi output thật.
- Báo cáo bàn giao MUST liệt kê file BE + FE, cách chạy thử, output kiểm thật, phần chưa kiểm; **không tự commit** (chỉ đề xuất).
- **Cấm** nói "backend xong, frontend tự làm", trừ khi người dùng yêu cầu rõ bằng văn bản.

Chi tiết: §10.5 (`E2E-01..07`).

### 3.7. CSDL: được ghi dữ liệu, cấm đổi cấu trúc — `DB-RO-01..07`

> Chốt 16/12/2026: người dùng cấp quyền cho AI ghi **dữ liệu** (DML), vẫn cấm **DDL**.

- **Được đọc**: `SELECT`, xem schema/`\d`, đếm dòng, `EXPLAIN`, đọc log lỗi.
- **Được ghi dữ liệu nghiệp vụ**: `INSERT`, `UPDATE`, `DELETE` — để tạo dữ liệu kiểm thử
  và dọn sạch sau khi kiểm, kể cả trên DB dev.
- **Cấm DDL**: `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `GRANT`, `REVOKE`; cấm thêm/xoá
  bảng - cột - index, đổi kiểu cột, đổi khoá chính. Cấm đổi `.env`.
- Cần đổi **cấu trúc** CSDL (bảng, cột, index, migration) → **đưa cho người dùng**:
  1. File SQL/migration đầy đủ trong `backend/db/migrations/` (kèm `.down.sql` nếu schema).
  2. Đúng lệnh cần chạy + lệnh kiểm tra kết quả.
  3. **Dừng, chờ** người dùng báo "đã chạy" (kèm output) rồi mới code/kiểm tiếp.
- **Cấm** giả định migration cấu trúc đã chạy, cấm báo "đã tạo bảng/đã thêm cột" khi
  người dùng chưa chạy.
- **Cấm** đổi `.env`, xin mật khẩu, mượn tài khoản khác để lấy quyền DDL — kể cả DB dev.
- Đọc/ghi tối thiểu: chỉ bảng/cột cần cho task; không dump dữ liệu cá nhân, không log
  mật khẩu/hash/token.
- Mỗi lần ghi để kiểm thử MUST: trong phạm vi UC đã duyệt, có file SQL trong
  `backend/db/migrations/` (đánh số, ghi rõ mục đích kiểm thử + file dọn), **dọn sạch
  sau khi kiểm**.
- Phát hiện dữ liệu sai → báo cáo + đề xuất câu SQL sửa; sửa/xoá **hàng loạt dữ liệu
  thật** (seed lại, xoá > ~20 dòng) → đưa SQL cho người dùng chạy.

Chi tiết: §7.5 (`BE-SQL-*`, `DB-RO-01..07`).

---

## 4. Mẫu câu hỏi

```text
Mình cần chốt: <câu hỏi ngắn>
A. <phương án 1>  ← mặc định mình đề xuất
B. <phương án 2>
C. <phương án 3>
Nếu bạn không có ý kiến, mình làm A.
```

Được hỏi nhiều lần. Hỏi rẻ hơn sửa sai. Nhưng **không hỏi điều đã có trong code/tài liệu** — phải tự tra trước.

### 4.1. Hỏi phải là trắc nghiệm — `CLARIFY-08`

Mọi câu hỏi/cần xác nhận **MUST** trình bày dạng trắc nghiệm để người dùng chọn, không hỏi mở:

- Tối đa **4 phương án**, mỗi phương án 1–5 từ, kèm mô tả ngắn.
- Phương án đầu tiên là phương án mình đề xuất, ghi rõ "(đề xuất)".
- Dùng công cụ hỏi của môi trường (`question`) khi có; chỉ hỏi bằng văn bản khi công cụ không chạy được (kèm lý do).
- Câu hỏi phải nêu đúng 1 quyết định; nếu có nhiều quyết định thì tách nhiều câu hỏi (mỗi câu 1 bảng chọn).

### 4.2. "Chỉ bàn phương án" — `CLARIFY-09`

Khi mình ghi **"chỉ bàn phương án"** (hoặc "chỉ bàn", "chỉ chốt phương án", "chưa code", "đừng code") thì **chỉ chốt phương án, không thực hiện**:

- **Được**: đọc code/tài liệu, nêu hiện trạng, các lựa chọn A/B/C kèm ưu/nhược, phương án đề xuất, phạm vi ảnh hưởng (file sẽ đụng, API/CSDL sẽ đổi), hỏi trắc nghiệm để chốt (§4.1).
- **Cấm**: tạo/sửa/xoá file — kể cả nháp trong `%TEMP%\opencode\stage\` rồi apply; chạy migration/seed; build/test làm đổi repo; "tiện tay làm luôn".
- Mình trả lời lựa chọn xong **vẫn chưa phải lệnh cho phép làm**: lượt đó chỉ ghi lại **phương án đã chốt + kế hoạch ngắn + file dự kiến**, rồi dừng.
- Chỉ bắt đầu sửa file khi mình nói rõ **"làm đi" / "code đi" / "triển khai"**. Báo cáo dùng câu **"đã chốt phương án, chưa thực hiện"**, cấm nói "đã làm/đã sửa".

---

## 5. Bất biến về kiến trúc

### Backend — CommonJS, 4 lớp, `pg` + SQL thô

```
routes → controllers → services → models
            ↑ middlewares (auth, validate, upload, errorHandler)
            ↑ validators   ↑ shared (AppError, respond, codeGenerator)
```

- Route **chỉ** khai báo + nối middleware. Controller **chỉ** đọc input → gọi service → trả response. Service **chỉ** nghiệp vụ, không `req/res`. Model **chỉ** SQL + map row.
- Cấm: controller gọi `db.query`; model gọi `res.json`; service dùng `req.body`; nối chuỗi SQL.
- Mọi input phải qua `validators/` trước khi vào service.
- Route ghi dữ liệu phải có `verifyToken` + `requireRole`.
- Cấm log mật khẩu, hash, token.

### Frontend — ESM, 5 tầng

```
pages → hooks → services → axiosClient
components: chỉ nhận props, không gọi API
contexts: chỉ state toàn cục (auth, theme, toast)
```

- Service trả **payload đã bóc vỏ** (`unwrap`), không trả `AxiosResponse`.
- Hook trả `{ data, loading, error, reload }`.
- Component **cấm** gọi axios / đọc localStorage / chứa business rule.
- Page có đủ 3 trạng thái: loading / rỗng / lỗi.

### Hợp đồng dữ liệu

```json
{ "data": {...}, "message": "..." }
```

Lỗi: `{ "code": "VALIDATION_ERROR", "message": "...", "errors": [...] }` — kèm HTTP status đúng. Không trả `error.message` thô của PostgreSQL.

PostgreSQL trả key **lowercase** (`th_ma`). Một module chỉ dùng **một kiểu tên**; map tường minh ở biên, không đọc cả `TH_Ma` lẫn `th_ma` trong cùng file.

---

## 6. Sự thật cố định của repo (không tự đổi)

| Hạng mục | Giá trị |
|---|---|
| Backend | Node + Express 5, **CommonJS** (`"type": "commonjs"`) |
| DB | PostgreSQL, `pg` Pool, **SQL thô, không ORM** |
| Frontend | React 19 + Vite, **ESM** (`"type": "module"`), Tailwind, axios |
| Cổng backend | **8080** → `http://localhost:8080/api` |
| Auth | JWT + `bcryptjs` |
| Upload | `multer` |
| Test | `node:test` (không cài thêm runner) |
| Khóa chính | Mã nghiệp vụ dạng chuỗi (`TH_Ma`, `PHONG_Ma`, `KS_Ma`) — **không** đổi sang UUID |
| Actor | `san` (quản trị sàn) và `khachsan` (khách sạn) — actor mới tạo folder song song ở cả 4 lớp |
| Cấm sửa | `TaiLieu/NienLuanNghanh.cdm` |

**Không thêm thư viện** khi chưa được duyệt (§12.8).

### 6.1. Tài khoản đăng nhập dev

Hai tài khoản khách sạn dùng thường xuyên (đã xác minh bằng login thật ngày 14/12/2026):

```text
# Khách sạn KS0000001 — /login
muocb230376@student.ctu.edu.vn
1QAZ2wsx?

# Khách sạn KS00000002 — “Khách Sạn Châu Á” (dữ liệu seed Vinpearl) — /login
muocb23037@student.ctu.edu.vn
1QAZ2wsx?
```

- Email `KS00000002` **thiếu một số 6** so với email `KS0000001`; chép đúng từng ký tự.
  Email seed cũ `seed.vinpearl@example.local` đã **không còn** trong DB (đăng nhập trả
  `401`); nếu chạy lại `node db/seed/seedVinpearl.js` thì email quay về seed — cập nhật
  lại mục này khi đó.

- Bảng đầy đủ (thêm 2 quản trị sàn `ST00000001`, `ST00000002`) nằm ở
  **`docs/TAI_KHOAN_DEV.md`** — file cục bộ đã gitignore.
- Cần đăng nhập để kiểm UI/API thì dùng đúng thông tin trên, không đoán mật khẩu.
- Chỉ chứa tài khoản ứng dụng; mật khẩu PostgreSQL và `JWT_SECRET` vẫn chỉ nằm
  trong `backend/.env`, không chép ra ngoài (`DB-RO-01..07`).
- ⚠️ Mục này nằm trong file được Git theo dõi: nếu đẩy repo lên nơi công khai
  hoặc nộp bài kèm thư mục `.git`, mật khẩu dev sẽ lộ. Không dùng mật khẩu này
  cho môi trường thật.


---

## 7. Khi sửa tài liệu

1. Sửa `docs/YEU_CAU_KY_THUAT.md` (luật chung) hoặc `docs/use-cases/UC-*.md` (hợp đồng task) trước.
2. Xuất lại Excel — workbook gộp **cả 3 nguồn** (`AGENTS.md` + tài liệu chi tiết + mọi UC):

```powershell
python tools\md_to_xlsx.py docs\YEU_CAU_KY_THUAT.md AGENTS.md -o docs\BO_QUY_TAC_AI.xlsx
```

3. Không sửa trực tiếp `.xlsx` — lần xuất sau sẽ ghi đè.

Script tự đọc `docs/use-cases/*.md` (bỏ `README.md` và `_TEMPLATE.md`) và sinh 4 sheet: `Danh mục UC`, `Luồng`, `Hợp đồng dữ liệu`, `Truy vết`.

---

## 8. Kết thúc task — phải báo cáo

```md
## Đã làm
- ... (ghi rõ UC nào: UC-ADM-TINH-01)

## Quy tắc đã áp dụng
- BE-SV-04, FE-RSP-02, UC-05, ...   (mã trong tài liệu)

## File thay đổi
- `path` (mới/sửa)

## Cách kiểm
- Lệnh đã chạy + kết quả thật

## Chưa làm / cần xác nhận
- ... (kèm câu hỏi Q# trong §12 của UC nếu còn)
```

Thiếu mục "Cách kiểm" có output thật = task chưa xong.

**Nếu task cần đổi CẤU TRÚC CSDL (DDL):** báo cáo phải có file SQL/migration + đúng lệnh chạy + lệnh kiểm, và ghi rõ **"chờ người dùng chạy"**; không tự chạy, không báo "đã tạo bảng/đã thêm cột" trước khi người dùng xác nhận (`DB-RO-03..05`). Dữ liệu nghiệp vụ thì AI được tự `INSERT`/`UPDATE`/`DELETE` để kiểm thử, nhưng phải dọn sạch (`DB-RO-02`, `DB-RO-07`).
