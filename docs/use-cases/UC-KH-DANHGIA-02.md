# UC-KH-DANHGIA-02 — Khách đánh giá vệ sinh + phục vụ của khách sạn (kèm ảnh)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DANHGIA-02` |
| Actor | `khachhang` (chủ đơn) |
| API | `POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi`; ảnh: `POST …/danh-gia/tieu-chi/:loai/hinh-anh`; trạng thái: `GET /api/auth/customer/orders/:hdksMa/danh-gia`; công khai: `GET /api/cong-khai/khachsan/:ksMa/danh-gia` |
| Màn hình | `/tai-khoan/don-hang/:hdksMa` (gửi nhận xét + ảnh), `/khachsan/:ksMa` (xem công khai) |
| Quy tắc liên quan | `DG-01`, `DG-07`, `DG-08`, `DG-10..DG-18`, `BE-SV-01..07`, `BE-VAL-01..06`, `BE-UP-02..06`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `draft` (chờ chạy migration `028`) |

## §1. Mục tiêu

Khách đã trả phòng gửi được **hai nhận xét độc lập** về khách sạn — **vệ sinh** và **phục vụ** — mỗi nhận xét có 1–5 sao, lời nhắn, tối đa **5 ảnh** và một phản hồi công khai của khách sạn; hai điểm trung bình hiện riêng, không trộn vào `khachsan.ks_danhgia`.

## §2. Tiền điều kiện

- Đã đăng nhập role `customer`; đơn thuộc đúng `kh_ma` trong token (`404` nếu đơn của khách khác).
- `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`.
- Mọi suất của đơn đã trả phòng **hoặc** mọi ngày dùng đã qua hẳn: `MAX(cthd_phong_ngay, ctdh_dvks_ngay) < CURRENT_DATE` (`DG-16`). Trả hết phòng trong ngày thì đánh giá được ngay hôm đó.
- Tiêu chí đó của đơn chưa có nhận xét (`danhgiakhachsan` chưa có dòng `(hdks_ma, loai)`).

## §3. Hậu điều kiện

- Thêm **một** dòng `danhgiakhachsan` với `dgks_loai` = `VESINH` hoặc `PHUCVU`, `dgks_sao`, `dgks_noidung`, `dgks_thoidiem = now()`.
- Ảnh ghi vào `hinhanhdanhgiakhachsan` (tối đa 5/nhận xét), FK tổng hợp `(hdks_ma, dgks_loai)`, xoá theo nhận xét nhờ `ON DELETE CASCADE`.
- Nhận xét + ảnh công khai ngay ở `/khachsan/:ksMa` và trong `GET /api/cong-khai/khachsan/:ksMa/danh-gia`; khách sạn phản hồi **một lần** (`UC-KS-DANHGIA-02`) kèm `dgks_phanhoi_thoidiem`.
- `khachsan.ks_danhgia` **không đổi**; `diem_vesinh`/`diem_phucvu` chỉ đổi ở lần đọc kế tiếp (`DG-15`).

## §4. Dữ liệu vào

`POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi` (JSON)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `loai` | chuỗi | Có | `VESINH` hoặc `PHUCVU` (không phân biệt hoa/thường khi nhận, chuẩn hoá về chữ hoa) |
| `sao` | số nguyên | Có | 1..5 (`CHECK dgks_sao`), không nhận số thập phân |
| `noi_dung` | chuỗi | Không | ≤ 1000 ký tự sau trim |

`POST …/danh-gia/tieu-chi/:loai/hinh-anh` (multipart/form-data)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `loai` | chuỗi URL | Có | `vesinh` / `phucvu` |
| `images` | tệp | Có | 1..5 tệp/lần, mỗi tệp ≤ 5MB, `jpeg/png/webp`; tổng ảnh của nhận xét ≤ 5 |
| `mota[]` | chuỗi | Không | mô tả từng ảnh, ≤ 200 ký tự, ghép theo thứ tự tệp |

## §5. Dữ liệu ra

`GET /api/auth/customer/orders/:hdksMa/danh-gia` trả thêm khối `tieuChi` (giữ nguyên `phong`, `dichVu`):

```json
{
  "data": {
    "hdks_ma": "HD00000003",
    "ks_ma": "KS0000001",
    "co_the_danh_gia": true,
    "ly_do": null,
    "tieuChi": [
      {
        "loai": "VESINH",
        "ten": "Vệ sinh",
        "co_the_danh_gia": true,
        "da_danh_gia": false,
        "sao": null,
        "noi_dung": null,
        "phan_hoi": null,
        "phan_hoi_thoidiem": null,
        "hinh_anh": [],
        "thoi_diem": null
      },
      {
        "loai": "PHUCVU",
        "ten": "Phục vụ",
        "co_the_danh_gia": true,
        "da_danh_gia": false,
        "sao": null,
        "noi_dung": null,
        "phan_hoi": null,
        "phan_hoi_thoidiem": null,
        "hinh_anh": [],
        "thoi_diem": null
      }
    ]
  }
}
```

`POST …/danh-gia/tieu-chi` trả đúng một mục trong `tieuChi` vừa ghi, status `201`, `message: "Cảm ơn bạn đã đánh giá"`.
`POST …/hinh-anh` trả mục đó kèm `hinh_anh[]` đầy đủ, status `201`, `message: "Đã thêm ảnh"`.

Công khai `GET /api/cong-khai/khachsan/:ksMa/danh-gia` trả lẫn 4 loại; mục tiêu chí:

```json
{
  "loai": "vesinh",
  "doi_tuong": "Vệ sinh khách sạn",
  "sao": 4,
  "noi_dung": "Sạch sẽ, khăn trải giường thơm.",
  "phan_hoi": "Cảm ơn bạn đã góp ý!",
  "phan_hoi_thoidiem": "2026-12-21T08:00:00.000Z",
  "thoi_diem": "2026-12-20T09:12:00.000Z",
  "ten_khach": "Nguyễn Văn An",
  "hinh_anh": [{ "link": "/uploads/danh-gia/dg-1f2e.jpg", "mo_ta": "Sảnh tầng 1" }]
}
```

`meta` có thêm `diem_vesinh`, `diem_phucvu`, `so_danh_gia_vesinh`, `so_danh_gia_phucvu`.

## §6. Luồng chính

1. Khách mở `/tai-khoan/don-hang/:hdksMa`; khối đánh giá hiện **4 mục**: Phòng, Dịch vụ, Vệ sinh, Phục vụ.
2. Khách chấm sao + nhập lời nhắn + chọn tối đa 5 ảnh cho mục **Vệ sinh** (hoặc **Phục vụ**) rồi bấm **Gửi**.
3. FE gửi `POST …/danh-gia/tieu-chi` (JSON) → BE kiểm chủ đơn, trạng thái thanh toán, ngày dùng, chưa trùng → insert `danhgiakhachsan` → commit.
4. FE gửi `POST …/tieu-chi/:loai/hinh-anh` (multipart) nếu có ảnh; BE khoá dòng nhận xét `FOR UPDATE`, đếm ảnh hiện có, ghi thêm nếu tổng ≤ 5.
5. FE hiện lại mục đã đánh giá kèm thumbnail; `/khachsan/:ksMa` và `GET /cong-khai/...` hiện ngay ở lần tải sau.
6. Khách sạn phản hồi ở `/hotel/danh-gia` (`UC-KS-DANHGIA-02`), một lần cho mỗi mục.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Đơn chưa thanh toán | `co_the_danh_gia: false`, `ly_do = "Đơn chưa thanh toán nên chưa thể đánh giá."`; `POST` 409 `CONFLICT` |
| A2 | Chưa trả hết phòng và chưa qua ngày dùng | `co_the_danh_gia: false`, `ly_do = "Chỉ đánh giá được sau khi trả phòng hoặc sau ngày trả phòng / ngày dùng dịch vụ."`; `POST` 422 |
| A3 | Đã đánh giá tiêu chí đó | `da_danh_gia: true`, hiện nhận xét + phản hồi; `POST` lại ⇒ 409 `DUPLICATE_RESOURCE` |
| A4 | Đã đánh giá đủ 4 mục | `ly_do = "Bạn đã đánh giá đủ phòng, dịch vụ, vệ sinh và phục vụ của đơn này."` |
| A5 | Chỉ chấm sao, không nhập lời nhắn | Lưu `dgks_noidung = NULL`; công khai hiện "Khách chỉ chấm điểm…" |
| A6 | Gửi cả vệ sinh và phục vụ | Hai request độc lập; mỗi tiêu chí một dòng, ảnh riêng |
| A7 | Gửi ảnh thứ 6 | 422 `VALIDATION_ERROR` "Mỗi nhận xét tối đa 5 ảnh"; file vừa upload bị xoá |
| A8 | Ảnh sai định dạng/quá 5MB | 422 `INVALID_FILE`; không ghi dòng ảnh, không để rác |
| A9 | Chưa có nhận xét mà gọi endpoint ảnh | 404 `NOT_FOUND` "Không tìm thấy nhận xét" |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Không có/sai token | `Chưa đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Không phải role `customer` | `Bạn không có quyền thực hiện` |
| E3 | 404 | `NOT_FOUND` | Mã đơn sai hoặc đơn của khách khác | `Không tìm thấy đơn` |
| E4 | 422 | `VALIDATION_ERROR` | `loai` ngoài 2 giá trị, thiếu `sao`, sao ngoài 1..5, lời nhắn > 1000 ký tự, ảnh thứ 6 | `Dữ liệu không hợp lệ` + `errors[]` |
| E5 | 409 | `DUPLICATE_RESOURCE` | Tiêu chí đó đã có nhận xét | `Bạn đã đánh giá mục này rồi` |
| E6 | 409 | `CONFLICT` | Đơn chưa thanh toán | `Đơn chưa thanh toán nên chưa thể đánh giá.` |
| E7 | 422 | `VALIDATION_ERROR` | Chưa qua ngày dùng | `Chưa qua ngày trả phòng / ngày dùng dịch vụ.` |
| E8 | 422 | `INVALID_FILE` | Ảnh sai MIME/đuôi hoặc > 5MB | `Chỉ cho phép ảnh jpeg, png hoặc webp` / `Mỗi ảnh tối đa 5MB` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route khách | `backend/src/routes/khachhang/authRoutes.js` (`POST /customer/orders/:hdksMa/danh-gia/tieu-chi`, `POST …/tieu-chi/:loai/hinh-anh`) |
| Controller | `backend/src/controllers/khachhang/danhGiaController.js` (dự kiến thêm `taoTieuChi`, `themAnhTieuChi`) |
| Service | `backend/src/services/khachhang/danhGiaService.js` (`getCuaDon`, `taoTieuChi`); ảnh: `hinhAnhDanhGiaService.js` (dự kiến) |
| Model | `backend/src/models/khachhang/danhGiaModel.js` (`findTieuChi`, `insertTieuChi`, `listTieuChiCongKhai`, `updatePhanHoiTieuChi`); ảnh: `hinhAnhDanhGiaModel.js` (dự kiến) |
| Validator | `backend/src/validators/khachhang/danhGiaValidator.js` (`validateTieuChiBody`, `validateTieuChiParam`); ảnh: `hinhAnhDanhGiaValidator.js` (dự kiến) |
| Upload | `backend/src/middlewares/upload.js` → `createImageUpload('danh-gia', 'dg').array('images', 5)` |
| FE service | `frontend/src/services/khachhang/danhGiaService.js` (`guiTieuChi`, `guiAnhTieuChi`) |
| FE hook | `frontend/src/hooks/useDanhGiaDon.js`, `frontend/src/hooks/useDanhGiaCongKhai.js` |
| FE component | `frontend/src/components/danhgia/KhoiDanhGiaDon.jsx`, `ChonAnhDanhGia.jsx` (dự kiến), `DanhSachDanhGia.jsx` |
| FE trang | `frontend/src/pages/khachhang/ChiTietDonHang.jsx`, `ChiTietKhachSan.jsx` |
| Test | `backend/src/shared/utils/danhGia.test.js`, `backend/src/validators/khachhang/danhGiaValidator.test.js` (bổ sung ca tiêu chí) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đơn đã thanh toán, mọi ngày dùng < hôm nay, Then cả hai mục Vệ sinh/Phục vụ có `co_the_danh_gia: true`.
- [ ] Given ngày dùng lớn nhất = hôm nay, Then `co_the_danh_gia: false`, `POST` 422.
- [ ] Given chấm 4 sao vệ sinh, Then 201, `danhgiakhachsan` có dòng `('HD…','VESINH',4)`; `diem_vesinh` trên trang công khai = 4.
- [ ] Given gửi lại vệ sinh cùng đơn, Then 409 `DUPLICATE_RESOURCE`, không tạo dòng thứ hai.
- [ ] Given gửi cả vệ sinh và phục vụ, Then 2 dòng riêng, mỗi dòng có phản hồi và ảnh riêng.
- [ ] Given 5 ảnh hợp lệ, Then 5 dòng `hinhanhdanhgiakhachsan`, công khai hiện 5 thumbnail.
- [ ] Given ảnh thứ 6, Then 422, không ghi thêm, file vừa upload bị xoá.
- [ ] Given khách sạn phản hồi, Then `dgks_phanhoi` + `dgks_phanhoi_thoidiem` có giá trị; phản hồi lần 2 ⇒ 409.
- [ ] Given phản hồi cũ trước migration, Then `phan_hoi_thoidiem = null` và UI chỉ hiện "Đã phản hồi".
- [ ] `khachsan.ks_danhgia` **không đổi** sau khi thêm đánh giá vệ sinh/phục vụ.
- [ ] Given 320 / 768 / 1024 / 1920 / 2560px, Then 4 khối đánh giá + lưới ảnh không tràn ngang.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Hiện chỉ có 2 bảng đánh giá phòng/dịch vụ; **chưa có** bảng tiêu chí khách sạn, chưa có ảnh, chưa có thời điểm phản hồi.
- Cần migration `028_tao_bang_danh_gia_khach_san_va_hinhanh.sql`: tạo `danhgiakhachsan`, 3 bảng ảnh, thêm `dgp_phanhoi_thoidiem` + `dgdv_ks_phanhoi_thoidiem`. **Chưa chạy** — trạng thái `draft`, code chưa có.
- `khachsan.ks_danhgia` giữ nguyên nghĩa (trung bình sao phòng); 2 điểm mới tính lúc đọc, không thêm cột.

## §12. Câu hỏi mở

- Có cần thông báo cho khách sạn khi có nhận xét/ảnh mới không? Hiện chỉ hiện ở `/hotel/danh-gia`.
- Có cần tách "vệ sinh" theo từng phòng (thay vì toàn khách sạn) không? Hiện chốt ở mức khách sạn.
