# UC-KH-DANHGIA-01 — Khách đánh giá phòng + dịch vụ của đơn đã thanh toán

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DANHGIA-01` |
| Actor | `khachhang` (chủ đơn) |
| API | `GET/POST /api/auth/customer/orders/:hdksMa/danh-gia`; ảnh: `POST …/danh-gia/phong/:phongMa/hinh-anh`, `…/danh-gia/dichvu/:dvksMa/hinh-anh`; công khai: `GET /api/cong-khai/phong/:phongMa/danh-gia`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` |
| Màn hình | `/tai-khoan/don-hang/:hdksMa` (gửi nhận xét + ảnh), `/phong/:phongMa`, `/khachsan/:ksMa` (xem nhận xét công khai kèm ảnh) |
| Quy tắc liên quan | `DG-01..DG-18`, `BE-SV-01..07`, `BE-VAL-01..06`, `BE-UP-02..06`, `FE-PAG-01..14`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `draft` (phần ảnh chờ migration `028`) |

## §1. Mục tiêu

Khách đã trả phòng (và đã thanh toán) gửi được nhận xét 1–5 sao kèm lời nhắn cho **từng phòng bán được** (phòng đại diện nhóm hoặc phòng độc lập) và **từng dịch vụ** đã dùng trong đơn, **kèm tối đa 5 ảnh mỗi nhận xét**; nhận xét hiện công khai ngay và được tổng hợp thành điểm sao. Hai tiêu chí **vệ sinh** và **phục vụ** của khách sạn nằm ở `UC-KH-DANHGIA-02` nhưng dùng chung khối giao diện 4 mục.

## §2. Tiền điều kiện

- Đã đăng nhập role `customer`; đơn thuộc đúng `kh_ma` trong token (`404` nếu đơn của khách khác).
- `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`.
- Ngày dùng đã qua hẳn so với hôm nay **hoặc** phòng/dịch vụ đã trả phòng (`DG-01`): phòng dùng `MAX(chitiethd_phong.cthd_phong_ngay) < CURRENT_DATE` hoặc suất chứa phòng đó đã có `checkin_hdks.cko_luc`; dịch vụ dùng `MAX(chitiethd_dvks.cthd_dvks_ngay) < CURRENT_DATE` hoặc **mọi** suất của đơn đã trả phòng. `phong_da_dat` lưu phòng **vật lý**, còn `chitiethd_phong` lưu phòng **bán được**, nên phải quy phòng vật lý về phòng đại diện cùng `nhom_phong_ma` trước khi so (phòng độc lập giữ nguyên mã). Trả phòng sớm trong ngày thì đánh giá được **ngay hôm đó**.
- Mỗi phòng/dịch vụ của đơn chưa có nhận xét nào.

## §3. Hậu điều kiện

- Thêm dòng `danhgiaphong` (mỗi phòng bán được của đơn 1 dòng) và/hoặc `danhgiadichvuks` (mỗi dịch vụ 1 dòng) với `NOW()` làm thời điểm.
- Ảnh khách gửi kèm được ghi vào `hinhanhdanhgiaphong` / `hinhanhdanhgiadichvuks` (tối đa 5/nhận xét), trỏ đúng dòng nhận xét bằng FK tổng hợp; không sửa/xoá ảnh sau khi gửi.
- `khachsan.ks_danhgia` được tính lại = `ROUND(AVG(danhgiaphong.dgp_sao), 2)` của **toàn bộ đánh giá phòng thuộc khách sạn** (đi qua `phong.dmp_ma → danhmucphong.ks_ma`) trong **cùng transaction**.
- Điểm danh mục phòng (`dmp_danhgia`) tự đổi ở lần đọc kế tiếp vì tính bằng `RATING_SQL`, không ghi cột.
- Nhận xét công khai ngay trên trang phòng/khách sạn; khách sạn phản hồi sau (`UC-KS-DANHGIA-02`).

## §4. Dữ liệu vào

`POST /api/auth/customer/orders/:hdksMa/danh-gia`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong[]` | mảng | Không* | mỗi phần tử `{ phong_ma, sao, noi_dung? }` |
| `phong[].phong_ma` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$`, phải thuộc đơn |
| `phong[].sao` | số nguyên | Có | 1..5 (`CHECK dgp_sao`) |
| `phong[].noi_dung` | chuỗi | Không | ≤ 1000 ký tự sau trim |
| `dichVu[]` | mảng | Không* | mỗi phần tử `{ dvks_ma, sao, noi_dung? }` |
| `dichVu[].dvks_ma` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$`, phải thuộc đơn |
| `dichVu[].sao` | số nguyên | Có | 1..5 (`CHECK dgdv_ks_sao`) |
| `dichVu[].noi_dung` | chuỗi | Không | ≤ 1000 ký tự sau trim |

\* Phải có ít nhất một mục trong hai mảng; tối đa 30 mục mỗi lần gửi; trùng mã trong cùng lần gửi ⇒ 422.

`POST …/danh-gia/phong/:phongMa/hinh-anh` và `…/danh-gia/dichvu/:dvksMa/hinh-anh` (multipart/form-data)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `images` | tệp | Có | 1..5 tệp/lần, mỗi tệp ≤ 5MB, `jpeg/png/webp`; tổng ảnh của một nhận xét ≤ 5 (`DG-12`, `DG-13`) |
| `mota[]` | chuỗi | Không | mô tả ảnh, ≤ 200 ký tự, ghép theo thứ tự tệp |

`GET` query: `page`, `pageSize` (mặc định 20, tối đa 100) cho hai endpoint công khai. Riêng
`GET /api/cong-khai/khachsan/:ksMa/danh-gia` nhận thêm `loai` (`phong`/`dichvu`/`vesinh`/`phucvu`,
không phân biệt hoa/thường) để lọc **một tiêu chí** phía server; bỏ trống hoặc `all` = cả 4 loại
(trang chi tiết phòng bấm thẻ tiêu chí — `UC-KH-PHONG-01`). Giá trị khác ⇒ `422`.

## §5. Dữ liệu ra

`GET /api/auth/customer/orders/:hdksMa/danh-gia`:

```json
{
  "data": {
    "hdks_ma": "HD00000002",
    "ks_ma": "KS0000001",
    "ks_ten": "Khách sạn châu âu",
    "trang_thai_tt": "DA_THANH_TOAN",
    "ngay_tra": "2026-12-19",
    "co_the_danh_gia": true,
    "ly_do": null,
    "phong": [
      {
        "phong_ma": "P0000140",
        "dmp_ten": "Phòng Standard",
        "ngay_tra": "2026-12-19",
        "co_the_danh_gia": true,
        "da_danh_gia": false,
        "sao": null,
        "noi_dung": null,
        "phan_hoi": null,
        "phan_hoi_thoidiem": null,
        "hinh_anh": [],
        "thoi_diem": null
      }
    ],
    "dichVu": [
      {
        "dvks_ma": "DVS0000001",
        "dvks_ten": "Ăn sáng",
        "ngay": "2026-12-17",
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

`GET` không kèm `message` (chỉ `data`). Khối `tieuChi` (vệ sinh/phục vụ) trả chung trong `data` — chi tiết ở `UC-KH-DANHGIA-02`. `POST` trả lại đúng cấu trúc trên sau khi ghi, status 201, `message: "Cảm ơn bạn đã đánh giá"`. Sau đó FE gọi endpoint ảnh riêng cho từng mục đã gửi (`POST …/hinh-anh`, multipart) — 201, trả lại mục đó kèm `hinh_anh[]`. Công khai:

```json
{
  "data": [
    {
      "loai": "phong",
      "doi_tuong": "Phòng Standard",
      "sao": 5,
      "noi_dung": "Sạch sẽ, nhân viên thân thiện.",
      "phan_hoi": "Cảm ơn bạn đã lưu trú!",
      "phan_hoi_thoidiem": "2026-12-21T08:00:00.000Z",
      "thoi_diem": "2026-12-20T09:12:00.000Z",
      "ten_khach": "Nguyễn Văn An",
      "hinh_anh": [
        { "link": "/uploads/danh-gia/dg-1f2e.jpg", "mo_ta": "Phòng sau khi dọn" }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1,
    "diem_trung_binh": 5,
    "diem_dichvu": 4,
    "diem_vesinh": 4.5,
    "diem_phucvu": 4,
    "so_danh_gia": 1,
    "so_danh_gia_phong": 1,
    "so_danh_gia_dichvu": 0,
    "so_danh_gia_vesinh": 0,
    "so_danh_gia_phucvu": 0
  }
}
```

## §6. Luồng chính

1. Khách mở `/tai-khoan/don-hang/:hdksMa`; FE gọi `GET …/danh-gia` để biết mục nào đánh giá được.
2. BE kiểm chủ đơn → đơn đã thanh toán → phòng/dịch vụ đã trả phòng **hoặc** ngày dùng đã qua → trả danh sách phòng/dịch vụ kèm cờ `co_the_danh_gia`, nhận xét đã có (nếu có) và `ly_do` khi không còn gì để đánh giá.
3. Khách chọn sao + nhập lời nhắn + chọn tối đa 5 ảnh cho từng mục (ảnh không bắt buộc) rồi bấm **Gửi đánh giá**.
4. FE gửi `POST` JSON; BE validate → `SELECT … FOR UPDATE` khoá đơn → kiểm trùng → insert từng dòng → tính lại `khachsan.ks_danhgia` → commit.
5. FE gửi tiếp `POST …/hinh-anh` (multipart) cho từng mục vừa gửi nếu khách có chọn ảnh; BE khoá dòng nhận xét, đếm ảnh hiện có, ghi thêm nếu tổng ≤ 5.
6. FE hiện lại khối "Nhận xét đã gửi" kèm thumbnail; trang phòng/khách sạn công khai hiện nhận xét + ảnh mới ở lần tải sau.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Đơn đã thanh toán nhưng chưa trả phòng và chưa qua ngày trả/dùng | Các mục để `co_the_danh_gia: false`, `ly_do = "Chỉ đánh giá được sau khi trả phòng hoặc sau ngày trả phòng / ngày dùng dịch vụ."` |
| A1b | Suất của phòng đã trả phòng, đơn còn phòng khác chưa trả | Phòng đó `co_the_danh_gia: true` ngay trong ngày; dịch vụ / vệ sinh / phục vụ còn `false` (`DG-01`, `DG-16`) |
| A2 | Đơn chưa thanh toán | `ly_do = "Đơn chưa thanh toán nên chưa thể đánh giá."`; `POST` trả `409 CONFLICT` |
| A3 | Đã đánh giá hết phòng + dịch vụ | `ly_do = "Bạn đã đánh giá đủ phòng và dịch vụ của đơn này."`, khối "Nhận xét đã gửi" hiện đủ |
| A4 | Đơn không có phòng/dịch vụ nào | `co_the_danh_gia: false`, danh sách rỗng, không lỗi |
| A5 | Khách chỉ chấm điểm, không nhập lời nhắn | Lưu `noi_dung = NULL`, công khai hiện "Khách chỉ chấm điểm…" |
| A6 | Khách đổi trang/cỡ trang danh sách công khai | Phân trang phía server, đổi cỡ trang ⇒ về trang 1 |
| A7 | Khách gửi ảnh thứ 6 cho một nhận xét | `422 VALIDATION_ERROR` "Mỗi nhận xét tối đa 5 ảnh"; không ghi thêm dòng, file vừa upload bị xoá |
| A8 | Ảnh sai định dạng/quá 5MB | `422 INVALID_FILE`; không tạo dòng ảnh, không để rác trong `public/uploads` |
| A9 | Khách chưa gửi nhận xét mà gọi endpoint ảnh | `404 NOT_FOUND` "Không tìm thấy nhận xét" |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Không có/sai token | `Chưa đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Không phải role `customer` | `Bạn không có quyền thực hiện` |
| E3 | 404 | `NOT_FOUND` | Mã đơn sai hoặc đơn của khách khác | `Không tìm thấy đơn` |
| E4 | 422 | `VALIDATION_ERROR` | Thiếu sao, sao ngoài 1..5, mã sai định dạng, lời nhắn > 1000 ký tự, > 30 mục, trùng mã | `Dữ liệu không hợp lệ` + `errors[]` |
| E5 | 409 | `DUPLICATE_RESOURCE` | Phòng/dịch vụ đã có nhận xét | `Bạn đã đánh giá phòng này rồi` / `… dịch vụ này rồi` |
| E6 | 409 | `CONFLICT` | Đơn chưa thanh toán | `Đơn chưa thanh toán nên chưa thể đánh giá.` |
| E7 | 422 | `VALIDATION_ERROR` | Mã phòng/dịch vụ không thuộc đơn, hoặc chưa trả phòng và chưa qua ngày trả/dùng | `Phòng không thuộc đơn này` / `Dịch vụ không thuộc đơn này` / `Phòng chưa trả và chưa qua ngày trả phòng nên chưa đánh giá được` |
| E8 | 404 | `NOT_FOUND` | `GET /api/cong-khai/khachsan/:ksMa/danh-gia` với mã khách sạn không tồn tại | `Không tìm thấy khách sạn` |
| E9 | 422 | `VALIDATION_ERROR` | Ảnh thứ 6 của một nhận xét, hoặc nhận xét không thuộc đơn | `Mỗi nhận xét tối đa 5 ảnh` / `Nhận xét không thuộc đơn này` |
| E10 | 422 | `INVALID_FILE` | Ảnh sai MIME/đuôi hoặc > 5MB | `Chỉ cho phép ảnh jpeg, png hoặc webp` / `Mỗi ảnh tối đa 5MB` |
| E11 | 422 | `VALIDATION_ERROR` | `loai` của danh sách khách sạn công khai không thuộc `phong`/`dichvu`/`vesinh`/`phucvu` | `Tiêu chí đánh giá không hợp lệ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route khách | `backend/src/routes/khachhang/authRoutes.js` (`GET/POST /customer/orders/:hdksMa/danh-gia`, `POST …/danh-gia/phong/:phongMa/hinh-anh`, `…/danh-gia/dichvu/:dvksMa/hinh-anh`) |
| Route công khai | `backend/src/routes/khachhang/congKhaiRoutes.js` (`GET /phong/:phongMa/danh-gia`, `GET /khachsan/:ksMa/danh-gia`) |
| Controller | `backend/src/controllers/khachhang/danhGiaController.js` |
| Service | `backend/src/services/khachhang/danhGiaService.js` (`getCuaDon`, `taoDanhGia`, `getPhongCongKhai`, `getKhachSanCongKhai`); ảnh: `hinhAnhDanhGiaService.js` (dự kiến) |
| Model | `backend/src/models/khachhang/danhGiaModel.js`; ảnh: `hinhAnhDanhGiaModel.js` (dự kiến) |
| Validator | `backend/src/validators/khachhang/danhGiaValidator.js` (`validateDanhGiaBody`, `validateDanhGiaCongKhaiQuery`); ảnh: `hinhAnhDanhGiaValidator.js` (dự kiến) |
| Upload | `backend/src/middlewares/upload.js` → `createImageUpload('danh-gia', 'dg').array('images', 5)` (dùng lại, không thư viện mới) |
| Quy tắc thuần | `backend/src/shared/utils/danhGia.js` (`coTheDanhGiaPhong/DichVu`, `tenKhachCongKhai`) |
| FE service | `frontend/src/services/khachhang/danhGiaService.js` |
| FE hook | `frontend/src/hooks/useDanhGiaDon.js`, `frontend/src/hooks/useDanhGiaCongKhai.js` |
| FE component | `frontend/src/components/danhgia/KhoiDanhGiaDon.jsx`, `DanhSachDanhGia.jsx`, `SaoDanhGia.jsx`; chọn ảnh: `ChonAnhDanhGia.jsx` (dự kiến) |
| FE trang | `frontend/src/pages/khachhang/ChiTietDonHang.jsx`, `ChiTietPhong.jsx`, `ChiTietKhachSan.jsx` |
| Test | `backend/src/shared/utils/danhGia.test.js`, `backend/src/validators/khachhang/danhGiaValidator.test.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given đơn `DA_THANH_TOAN` có phòng với ngày lớn nhất **trước hôm nay**, Then `co_the_danh_gia: true` và gửi được.
- [ ] Given ngày lớn nhất **bằng hôm nay**, Then `co_the_danh_gia: false`, `POST` trả 422 `VALIDATION_ERROR`.
- [ ] Given đơn chưa thanh toán, Then `POST` trả 409 `CONFLICT`, không ghi dòng nào.
- [ ] Given gửi `sao = 6` hoặc `4.5`, Then 422 `VALIDATION_ERROR`.
- [ ] Given gửi lần hai cho cùng phòng, Then 409 `DUPLICATE_RESOURCE`, không tạo dòng thứ hai.
- [ ] Given gửi 2 phòng cùng lúc, Then có 2 dòng `danhgiaphong`, `khachsan.ks_danhgia` = trung bình đúng 2 chữ số.
- [ ] Given nhận xét công khai, Then `ten_khach` là **họ tên đầy đủ** khách tự nhập khi đặt phòng
  (`"Nguyễn Văn An"`, chốt 20/12/2026 — `DG-08`), không trả `kh_ma`/email/sđt/mã đơn.
- [ ] Given màn khách, Then không thấy `phong_ten`/`phong_so`/`giathue`/`phi_san`; chỉ thấy nhãn danh mục phòng.
- [ ] Given danh sách công khai, Then phân trang phía server (mặc định 20/trang), đổi trang không cuộn ngang.
- [ ] Given gửi kèm 5 ảnh hợp lệ, Then 201, đúng 5 dòng ảnh, trang công khai hiện 5 thumbnail.
- [ ] Given đã có 5 ảnh rồi gửi thêm, Then 422 `VALIDATION_ERROR`, không ghi dòng ảnh thứ 6.
- [ ] Given ảnh > 5MB hoặc `.gif`, Then 422 `INVALID_FILE`, không còn file rác trong `public/uploads/danh-gia`.
- [ ] Given xoá đơn/nhận xét khi dọn dữ liệu test, Then ảnh xoá theo nhờ `ON DELETE CASCADE`.
- [ ] Given 320 / 768 / 1024 / 1920 / 2560px, Then form và danh sách không tràn ngang.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây 8 bảng đánh giá tồn tại nhưng **0 dòng** và không có API/màn hình nào; nay khép kín BE → FE cho phạm vi đánh giá **phòng** + **dịch vụ khách sạn**.
- Hai endpoint công khai phải nằm dưới `/api/cong-khai/...` (không dùng `/api/phong/...`) để tránh trùng route khách sạn.
- **Đợt 2 (16/12/2026)**: bổ sung **ảnh tối đa 5/nhận xét** cho phòng và dịch vụ (`DG-12`, `DG-13`). Cần migration `028_tao_bang_danh_gia_khach_san_va_hinhanh.sql` tạo 3 bảng ảnh + 2 cột `…phanhoi_thoidiem`; **chưa chạy** nên code ảnh chưa có, trạng thái UC để `draft`.
- Sảnh/món/buffet/đồ uống/khu du lịch/điểm tham quan **chưa làm** (ngoài phạm vi đợt này).
- Chốt 20/12/2026: tên khách trên endpoint công khai hiện **họ tên đầy đủ** (`tenKhachCongKhai`); trang
  chi tiết phòng thêm khối 4 tiêu chí + 2 tab “Phòng này / Toàn khách sạn” (`UC-KH-PHONG-01`).

## §12. Câu hỏi mở

- Có cần gửi thông báo cho khách sạn khi có nhận xét mới không (chuông/thông báo trong app)? Hiện chỉ hiện ở `/hotel/danh-gia`.
- Ảnh đánh giá: đã chốt thiết kế (`DG-12`, `DG-13`), chờ chạy migration `028` rồi code.
