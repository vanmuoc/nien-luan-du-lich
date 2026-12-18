# UC-KS-CHECKINDV-01 — Khách sạn nhận lượt dùng dịch vụ thực tế của khách

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-CHECKINDV-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/le-tan/dich-vu`, `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin`, `DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi`; `GET /api/dat-phong-ks/:hdksMa` trả thêm `so_luot`, `da_dung`, `con_lai` |
| Màn hình | `/hotel/le-tan` — tab **Nhận dịch vụ**; `/hotel/tra-cuu-phong` — chế độ **Nhận dịch vụ** (`?xem=dich-vu`, cùng component); `/hotel/dat-phong/:hdksMa` — cột **Đã dùng** của khối dịch vụ |
| Quy tắc liên quan | `DVCI-01..DVCI-10` (§7.19.1), `CI-01..CI-30` (§7.19), `DP-01..DP-06`, `BE-AUTH-10`, `BE-MD-01`, `BE-SV-01`, `BE-SQL-04`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07`, `DB-RO-03..05` |
| Trạng thái | `implemented` (đã code + test; migration `046` do người dùng chạy trên DB dev 18/12/2026) |

## §1. Mục tiêu

Lễ tân mở **một tab** và trả lời được ngay: **hôm nay dịch vụ nào đã bán cho đơn nào, khách đã dùng mấy lượt / còn mấy lượt, dòng nào đang trong giờ phục vụ, dòng nào quá giờ chưa tới** — rồi bấm **Nhận dịch vụ** cho đúng lượt, đúng ngày, đúng khung giờ, và **huỷ** được lượt nhận nhầm trong cùng ngày.

Đơn vị nghiệp vụ là **lượt**: một dòng `checkin_dvks` = một lần khách dùng dịch vụ của dòng `chitiethd_dvks` (một đầu đơn có thể mua nhiều lượt của cùng một dịch vụ trong cùng ngày).

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` chỉ lấy từ token (`getHotelId`), **không** nhận từ query/body (`BE-AUTH-10`).
- Đã chạy `backend/db/migrations/046_checkin_dvks.sql` trên DB dev (người dùng tự chạy 18/12/2026; AI không chạy DDL — `DB-RO-03..05`). Môi trường khác phải chạy migration này trước khi dùng.
- Dòng dịch vụ tồn tại trong `chitiethd_dvks` với `cthd_dvks_soluong >= 1`.
- Đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`, trạng thái mới nhất trong `chitiettrangthai_hdks` khác `TTD02`, chưa hoàn tiền (`DVCI-03`).
- **Không** đòi hỏi đơn đã nhận phòng: khách dùng spa/giặt ủi trước khi nhận phòng vẫn nhận được dịch vụ.

## §3. Hậu điều kiện

- **Nhận** (`POST`): mỗi lượt được chọn có một dòng `checkin_dvks (hdks_ma, dvks_ma, cdv_ngay, cdv_donvi)` với `cdv_luc = now()`, `cdv_ghi_chu`, `cdv_ks_ma`; ghi trong **một transaction** theo đơn — một dòng lỗi thì **không** dòng nào được ghi (`DVCI-07`).
- **Huỷ** (`DELETE`): xoá cứng đúng dòng `checkin_dvks` của lượt (`DVCI-09`); dòng dịch vụ trở lại còn lượt.
- **Không** đổi `chitiethd_dvks`, `dichvutonngay`, `hoadonkhachsan`, `chitiettrangthai_hdks`, `checkin_hdks`, tiền, phí sàn hay trạng thái đơn (`DVCI-04`).
- Trạng thái dòng (`DA_DUNG`, `DANG_DUNG`, `CHUA_DUNG`, `QUA_GIO`) là **suy ra**, tính lại mỗi lần đọc bằng giờ server (`DVCI-05`).
- Màn khách chỉ thấy `đã dùng / tổng` của dòng dịch vụ; **không** thấy ghi chú, giờ nhận từng lượt hay mã khách sạn ghi nhận (`DVCI-10`).
- Đơn của khách sạn khác trả `404` như không tồn tại.

## §4. Dữ liệu vào

### 4.1. `GET /api/le-tan/dich-vu` — danh sách dòng dịch vụ của một ngày

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ngay` | chuỗi | Không | `YYYY-MM-DD`, trong cửa sổ **hôm qua .. hôm nay + 30**; bỏ trống ⇒ hôm nay (giờ server); ngoài cửa sổ/sai định dạng ⇒ `422` |
| `trang_thai` | chuỗi | Không | một trong `DA_DUNG`, `DANG_DUNG`, `CHUA_DUNG`, `QUA_GIO` (không phân biệt hoa/thường); giá trị lạ ⇒ `422` |
| `q` | chuỗi | Không | ≤ 50 ký tự; tìm theo mã đơn, tên khách, SĐT, tên dịch vụ (`ILIKE`, escape `%`/`_`) |
| `page` | số | Không | mặc định 1 |
| `pageSize` | số | Không | mặc định 20, tối đa 100 (`FE-PAG-01..04`) |

### 4.2. `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin` — nhận nhiều lượt của **một** đơn

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `dong` | mảng | Có | 1..20 phần tử (`DVCI_SO_DONG_TOI_DA`); mỗi phần tử `{ dvksMa, ngay, soLuong }` |
| `dong[].dvksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$`, phải là dòng của **chính đơn** |
| `dong[].ngay` | chuỗi | Có | `YYYY-MM-DD`, phải **trùng** `cthd_dvks_ngay` của dòng và **bằng hôm nay** (giờ server) |
| `dong[].soLuong` | số | Có | số nguyên `1..1000`; thực tế ≤ `cthd_dvks_soluong - đã dùng` |
| `ghiChu` | chuỗi | Không | ≤ 500 ký tự sau trim; áp cho mọi dòng của lượt nhận |
| `hdksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` (URL) |

Cặp `(dvksMa, ngay)` trùng nhau trong cùng request ⇒ `422`. **Không** nhận `luc`, `ksMa` hay số thứ tự lượt từ client.

### 4.3. `DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hdksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` |
| `dvksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` |
| `ngay` | chuỗi | Có | `YYYY-MM-DD`; phải bằng **hôm nay** (giờ server) |
| `donVi` | số | Có | số nguyên ≥ 1; phải là lượt đã nhận của đúng dòng |

## §5. Dữ liệu ra

### 5.1. `GET /api/le-tan/dich-vu`

```json
{
  "data": [
    {
      "hdks_ma": "HD00000001",
      "dvks_ma": "DVS0000004",
      "dvks_ten": "Spa",
      "ngay": "2026-12-18",
      "gio_bat_dau": "08:30",
      "gio_ket_thuc": "23:00",
      "khung_gio": "08:30–23:00",
      "hdks_tenkhach": "Nguyễn Văn A",
      "hdks_sdt": "0912345678",
      "so_luot": 2,
      "da_dung": 1,
      "con_lai": 1,
      "trang_thai": "DANG_DUNG",
      "nhan_duoc": true,
      "ly_do_khoa": null,
      "huy_duoc": true,
      "checkin": [{ "don_vi": 1, "luc": "2026-12-18T09:12:00", "ghi_chu": null }]
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1,
    "ngay": "2026-12-18",
    "gio_server": "2026-12-18T09:20:00.000Z",
    "tong_quan": {
      "tong_dong": 1,
      "dang_dung": 1,
      "chua_dung": 0,
      "da_dung": 0,
      "qua_gio": 0,
      "tong_luot": 2,
      "luot_da_dung": 1
    }
  }
}
```

`ly_do_khoa` ∈ `KHAC_NGAY`, `CHUA_TOI`, `QUA_GIO`, `DA_DUNG`, `null` (nhận được). `nhan_duoc` / `huy_duoc` là cờ tiện dụng cho FE; server vẫn kiểm lại toàn bộ.

### 5.2. `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin`

```json
{
  "data": {
    "hdks_ma": "HD00000001",
    "checkin": [
      {
        "dvks_ma": "DVS0000004",
        "dvks_ten": "Spa",
        "ngay": "2026-12-18",
        "so_luong": 2,
        "don_vi": [1, 2],
        "luc": "2026-12-18T09:20:00.000Z",
        "ghi_chu": null,
        "da_dung": 2,
        "con_lai": 0
      }
    ]
  },
  "message": "Đã nhận 2 lượt dịch vụ"
}
```

### 5.3. `DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi`

```json
{
  "data": {
    "hdks_ma": "HD00000001",
    "dvks_ma": "DVS0000004",
    "ngay": "2026-12-18",
    "don_vi": 2,
    "so_luot": 2,
    "da_dung": 1,
    "con_lai": 1
  },
  "message": "Đã huỷ lượt nhận dịch vụ"
}
```

### 5.4. `GET /api/dat-phong-ks/:hdksMa` — dòng dịch vụ của chi tiết đơn

Mỗi phần tử `dichVu[]` giữ `so_luong` cũ (tương thích) và thêm:

| Trường | Kiểu | Nghĩa |
|---|---|---|
| `so_luot` | số | số lượt đã bán (`cthd_dvks_soluong`) |
| `da_dung` | số | số dòng `checkin_dvks` của đúng dòng/ngày |
| `con_lai` | số | `so_luot - da_dung`, không âm |

Màn khách nhận cùng `da_dung`/`so_luot` nhưng **không** có ghi chú/giờ nhận từng lượt (`DVCI-10`).

## §6. Luồng chính

1. Lễ tân mở `/hotel/le-tan`, chọn tab **Nhận dịch vụ** (hoặc mở `/hotel/tra-cuu-phong` rồi chọn chế độ **Nhận dịch vụ** — `?xem=dich-vu`, cùng `KhuDichVu` và cùng API). Route đã lazy + `Suspense`; tab hiện ngày hôm nay (giờ server), bảng skeleton khi tải lần đầu (`FE-LZY-01..08`, `FE-PAG-01`).
2. FE gọi `GET /api/le-tan/dich-vu?ngay=&trang_thai=&q=&page=1&pageSize=20`. BE: quét đơn quá hạn (`quetDonQuaHan`, lỗi chỉ `console.warn`) → dựng các dòng dịch vụ của ngày → đếm lượt đã dùng từ `checkin_dvks` → suy trạng thái bằng giờ server → lọc → đếm + tổng quan → phân trang.
3. FE vẽ 5 thẻ tổng quan (dòng dịch vụ, trong giờ, chưa tới giờ, quá giờ, đã dùng đủ), bộ lọc ngày (hôm qua / hôm nay / ngày mai + chọn ngày trong cửa sổ), trạng thái, ô tìm kiếm và bảng: đơn, khách + SĐT, dịch vụ, khung giờ, **Đã dùng `x/y`**, trạng thái kèm lý do khoá, cột **Thao tác** duy nhất.
4. Dòng **trong giờ phục vụ, đúng ngày và còn lượt** mới tick được; dòng khác bị khoá kèm lý do. Tick nhiều dòng (có thể nhiều đơn) → thanh chọn hiện **Nhận dịch vụ (N)**.
5. Mở hộp thoại: mỗi dòng một ô **Số lượt** (mặc định 1, tối đa số còn lại), một ô ghi chú dùng chung; nhóm theo đơn và mỗi đơn gửi **một** `POST .../dich-vu/checkin` (transaction theo đơn).
6. BE kiểm lại toàn bộ (`DVCI-03`, `DVCI-06`, `DVCI-07`, `DVCI-08`): đơn hiệu lực, dòng thuộc đơn, đúng ngày, trong khung giờ, đủ lượt → ghi các số thứ tự lượt trống nhỏ nhất. Thành công: toast + tải lại danh sách; đơn lỗi hiện câu lỗi riêng, không chặn đơn khác.
7. Bấm **Nhận 1** trên dòng: gửi `POST` với đúng một lượt. Bấm **Huỷ**: hỏi xác nhận qua `useConfirm` rồi `DELETE` lượt **cuối** của dòng (cùng ngày) → tải lại.
8. Mở chi tiết đơn (`/hotel/dat-phong/:hdksMa`): khối dịch vụ hiện thêm cột **Đã dùng** (`da_dung/so_luot`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ngày đang xem không có dòng dịch vụ | Bảng hiện khối rỗng “Ngày này chưa có dòng dịch vụ nào cần phục vụ”, vẫn giữ bộ lọc + phân trang |
| A2 | Dòng đã dùng đủ lượt | Trạng thái `DA_DUNG`; không tick được; vẫn hiện trong danh sách và trong tổng quan |
| A3 | Dòng ngoài khung giờ / khác ngày | Nút tick bị khoá, nêu lý do `CHUA_TOI`/`QUA_GIO`/`KHAC_NGAY`; server vẫn trả `409` nếu client cố gửi |
| A4 | Chọn dòng của nhiều đơn | Hộp thoại nhóm theo đơn, mỗi đơn một `POST`; một đơn lỗi không chặn đơn khác |
| A5 | Tự làm mới 20 giây khi tab hiện | Làm mới **im lặng** (không nháy skeleton); mất mạng thì giữ dữ liệu cũ + dải “Mất kết nối” (`FE-PAG-11`) |
| A6 | Đổi trang/bộ lọc nhanh | Bỏ response cũ bằng số thứ tự request (`FE-PAG-11`); đổi lọc ⇒ về trang 1 (`FE-PAG-05`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `ngay` sai định dạng/ngoài cửa sổ, `trang_thai` lạ, `q` > 50, phân trang sai | `Dữ liệu không hợp lệ` + `errors[]` |
| E2 | 422 | `VALIDATION_ERROR` | `dong` rỗng/quá 20, thiếu `dvksMa`/`ngay`/`soLuong`, `soLuong` ngoài `1..1000`, cặp `(dvksMa, ngay)` lặp, ghi chú > 500 | câu lỗi theo `dong[i].field` |
| E3 | 422 | `VALIDATION_ERROR` | Dòng không thuộc đơn, hoặc `ngay` gửi lên khác `cthd_dvks_ngay` của dòng | `Dòng dịch vụ <mã> ngày <DD/MM/YYYY> không thuộc đơn này` |
| E4 | 404 | `NOT_FOUND` | Đơn không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy đơn` |
| E5 | 404 | `NOT_FOUND` | Huỷ: dòng dịch vụ/lượt không tồn tại | `Không tìm thấy dòng dịch vụ của đơn` / `Không tìm thấy lượt đã nhận` |
| E6 | 409 | `CONFLICT` | Đơn đã huỷ / hoàn tiền / chưa thanh toán | `Đơn đã huỷ…` / `Đơn đã hoàn tiền…` / `Đơn chưa thanh toán…` |
| E7 | 409 | `CONFLICT` | Sai ngày, trước giờ, bằng/quá giờ kết thúc, không đủ lượt | `… chỉ nhận đúng ngày`, `… chưa tới giờ phục vụ (từ HH:MM)`, `… đã quá giờ phục vụ (đến HH:MM)`, `… chỉ còn N lượt chưa dùng` |
| E8 | 409 | `CONFLICT` | Huỷ lượt của ngày khác hôm nay | `Chỉ huỷ được lượt nhận trong cùng ngày` |
| E9 | 409 | `CONFLICT` | Hai lễ tân cùng nhận một lượt (PK `23505`) | `Lượt dịch vụ vừa được người khác nhận, tải lại danh sách rồi thử lại` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/046_checkin_dvks.sql` (+ `.down.sql`) — bảng `checkin_dvks`, index `idx_checkin_dvks_ks_ma`, `idx_cthd_dvks_ngay` |
| Route | `backend/src/routes/khachsan/leTanRoutes.js` → `GET /dich-vu`; `backend/src/routes/khachsan/datPhongKSRoutes.js` → `POST /:hdksMa/dich-vu/checkin`, `DELETE /:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi` |
| Controller | `backend/src/controllers/khachsan/checkinDvksController.js` → `getPage`, `checkin`, `huyCheckin` |
| Service | `backend/src/services/khachsan/checkinDvksService.js` → `getPage`, `checkin`, `huyCheckin`, `toDongItem`, `kiemTraDon` |
| Model | `backend/src/models/khachsan/checkinDvksModel.js` → `getDongPage`, `countDong`, `getTongQuan`, `getDongCuaDon`, `getDonViDaDung`, `insertLuot`, `demLuot`, `getSoLuot`, `xoaLuot`; `backend/src/models/khachhang/datPhongModel.js` → `getChiTietDichVu` (thêm `so_luot`, `da_dung`) |
| Validator | `backend/src/validators/khachsan/checkinDvksValidator.js` → `validateDichVuQuery`, `validateCheckinBody`, `validateDvksMaParam`, `validateNgayParam` |
| Hằng số / hàm thuần | `backend/src/shared/constants/checkinDvks.js`; `backend/src/shared/utils/checkinDvks.js`; mapper `backend/src/shared/utils/donDatPhong.js` (`toDonChiTiet`) |
| Frontend | `frontend/src/services/khachsan/checkinDvksService.js`; `frontend/src/hooks/useLeTanDichVu.js`; `frontend/src/utils/dichVuLeTan.js`; `frontend/src/components/letan/KhuDichVu.jsx`, `BangDichVu.jsx`, `HopThoaiNhanDichVu.jsx`; tab trong `frontend/src/pages/hotel/LeTan.jsx`; chế độ **Nhận dịch vụ** (`?xem=dich-vu`) trong `frontend/src/pages/hotel/TraCuuPhong.jsx`; cột **Đã dùng** trong `frontend/src/components/datphong/ChiTietDon.jsx` |
| Test | `backend/src/shared/utils/checkinDvks.test.js`, `backend/src/validators/khachsan/checkinDvksValidator.test.js` |

## §10. Tiêu chí nghiệm thu

- [ ] `GET /api/le-tan/dich-vu` chỉ trả dòng của khách sạn trong token; mặc định hôm nay; `page/pageSize` phân trang **phía server**; `meta` có `ngay`, `gio_server`, `tong_quan`.
- [ ] Bốn trạng thái suy ra đúng theo giờ server; dòng đã dùng đủ hiện `DA_DUNG` dù còn trong giờ.
- [ ] Nhận đúng ngày + trong khung giờ + còn lượt ⇒ `200`, `da_dung` tăng, `con_lai` giảm, `checkin[]` có `don_vi` + `luc`.
- [ ] Gửi lại cùng lượt (sai ngày / ngoài giờ / quá số lượt / lặp dòng) bị chặn: `409` hoặc `422`, **không** ghi thêm.
- [ ] Một dòng lỗi trong `dong[]` ⇒ **không** dòng nào của đơn được ghi (transaction).
- [ ] Huỷ đúng lượt hôm nay ⇒ `da_dung` giảm, dòng nhận được lại; huỷ lượt ngày khác/không tồn tại ⇒ `409`/`404`.
- [ ] Không đổi tiền, `dichvutonngay`, `hoadonkhachsan`, `chitiettrangthai_hdks`, `checkin_hdks` sau mọi thao tác.
- [ ] Chi tiết đơn hiện `da_dung/so_luot`; màn khách **không** thấy ghi chú/giờ nhận từng lượt.
- [ ] Tab chạy được 320px → 3440px, không cuộn ngang trang, bảng cuộn trong khung với cột tick dính trái; hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần 80dvh (`FE-RSP-01..18`).
- [ ] `/hotel/tra-cuu-phong?xem=dich-vu` hiện đúng tab dịch vụ (cùng dữ liệu, cùng thao tác nhận/huỷ); chuyển về `luoi`/`danh-sach` vẫn giữ bộ lọc và trang của chế độ phòng.

## §11. Chênh lệch với code hiện tại

- Trước task này `chitiethd_dvks` chỉ có dòng tiền; **không** có bảng/dữ liệu ghi lượt đã dùng. Task bổ sung bảng `checkin_dvks` (migration `046`) — **chờ người dùng chạy ở môi trường khác**.
- Danh sách lễ tân trước đây chỉ có phòng (`GET /api/le-tan`); dịch vụ tách endpoint riêng `GET /api/le-tan/dich-vu`, **không** mở rộng payload phòng.
- Không backfill lượt đã dùng cho dữ liệu cũ: mọi dòng bắt đầu từ `da_dung = 0`.
- `GET /api/le-tan/dich-vu` **không** lọc theo khung giờ như màn phòng — chỉ theo ngày, trạng thái, từ khoá.

## §12. Câu hỏi mở

- Không có. (Đã chốt: không cần nhận phòng trước; huỷ được mọi lượt của dòng có ngày = hôm nay, kể cả sau giờ đóng cửa; khách chỉ thấy `đã dùng / tổng`.)
