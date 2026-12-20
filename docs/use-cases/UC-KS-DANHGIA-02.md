# UC-KS-DANHGIA-02 — Khách sạn xem nhận xét của khách và phản hồi

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DANHGIA-02` |
| Actor | `khachsan` |
| API | `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi`, `PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi` |
| Màn hình | `/hotel/danh-gia` |
| Quy tắc liên quan | `DG-01..DG-18`, `TK-16` (§7.20), `BE-AUTH-10`, `SEC-10`, `FE-PAG-01..14`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `draft` (phần 2 tiêu chí + ảnh chờ migration `028`) |

## §1. Mục tiêu

Khách sạn đọc được mọi nhận xét khách để lại cho **phòng**, **dịch vụ**, **vệ sinh** và **phục vụ** của mình (kèm ảnh), lọc theo loại/số sao/chưa phản hồi, và gửi **một** phản hồi công khai cho mỗi nhận xét.

## §2. Tiền điều kiện

- Đã đăng nhập role `hotel`; `ks_ma` luôn lấy từ token (`getHotelId`), không nhận từ query/body.
- Nhận xét thuộc đơn `hoadonkhachsan` của chính khách sạn đó (`h.ks_ma = ks_ma`).
- Mỗi nhận xét chỉ phản hồi **một lần**: cột `dgp_phanhoi`/`dgdv_ks_phanhoi`/`dgks_phanhoi` còn `NULL`.

## §3. Hậu điều kiện

- Danh sách trả đủ tên khách (khách sạn đã thấy tên trên đơn), loại, đối tượng, số sao, lời nhắn, phản hồi, **thời điểm phản hồi**, ảnh.
- Phản hồi ghi vào đúng cột của nhận xét **kèm `…phanhoi_thoidiem = now()`**, hiện công khai ngay ở trang phòng/khách sạn.
- Cột phản hồi **không** sửa lại được (lần hai ⇒ `409`); không có endpoint xoá nhận xét/ảnh.

## §4. Dữ liệu vào

`GET /api/danh-gia-ks`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số | Không | mặc định 1 |
| `pageSize` | số | Không | mặc định 20, tối đa 100 |
| `loai` | chuỗi | Không | `phong` / `dichvu` / `vesinh` / `phucvu` / `all` (mặc định) |
| `sao` | số | Không | `1..5` hoặc `all` |
| `chua_phan_hoi` | chuỗi | Không | `1`/`true` ⇒ chỉ nhận xét chưa phản hồi |
| `trang_thai_phan_hoi` | chuỗi | Không | `chua` / `da` / `tat_ca`/`all`; alias `trangThai`. Mới thắng `chua_phan_hoi` khi có |
| `tuNgay`, `denNgay` | `YYYY-MM-DD` | Không | Khoảng ngày nhận xét; rỗng = không lọc |
| `khuMa`, `phongMa`, `dvksMa`, `dmdvksMa` | chuỗi | Không | Mã khu/phòng/dịch vụ/danh mục `^[A-Za-z0-9_]{1,20}$` |
| `hdksMa` | chuỗi | Không | mã đơn `^[A-Za-z0-9_]{1,20}$` — chỉ nhận xét **của một đơn**; dùng cho khối nhận xét ở trang chi tiết đơn (`UC-KS-DONHANG-01`). Bỏ trống = toàn khách sạn |

**Bộ lọc trên URL trang** (`TK-16`): `/hotel/danh-gia?tuNgay=&denNgay=&loai=&sao=&tt=&khuMa=&phongMa=&dvksMa=&dmdvksMa=`
(`tt` = `tat_ca|chua|da`). Trang đọc các tham số này để dựng bộ lọc và gọi API; mọi thay đổi
ghi lại lên URL (`replace`), xoá `page` để về trang 1. Nhờ vậy liên kết từ trang thống kê
(`UC-KS-THONGKE-02` §6 bước 7) mở đúng danh sách, và F5/chia sẻ giữ nguyên bộ lọc. Có bộ lọc
nào (ngoài mặc định) thì hiện dải chip “Đang lọc theo” + nút “Xoá bộ lọc”.

`hdksMa` chỉ **thu hẹp** danh sách: `ks_ma` vẫn lấy từ token (`SEC-10`) nên đơn của khách sạn
khác trả danh sách rỗng, không lộ dữ liệu. Trang `/hotel/danh-gia` không truyền tham số này nên
hành vi không đổi.

`PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `loai` | chuỗi URL | Có | `phong` / `dichvu` |
| `hdksMa` | chuỗi URL | Có | mã đơn `HD########` |
| `maDoiTuong` | chuỗi URL | Có | `phong_ma` hoặc `dvks_ma`, `^[A-Za-z0-9_]{1,10}$` |
| `phan_hoi` | chuỗi | Có | 1..1000 ký tự sau trim |

`PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hdksMa` | chuỗi URL | Có | mã đơn `HD########` |
| `loai` | chuỗi URL | Có | `vesinh` / `phucvu` |
| `phan_hoi` | chuỗi | Có | 1..1000 ký tự sau trim |

## §5. Dữ liệu ra

`GET /api/danh-gia-ks`:

```json
{
  "data": [
    {
      "loai": "phong",
      "hdks_ma": "HD00000002",
      "ma_doi_tuong": "P0000140",
      "doi_tuong": "Phòng Standard",
      "sao": 5,
      "noi_dung": "Sạch sẽ, nhân viên thân thiện.",
      "phan_hoi": null,
      "phan_hoi_thoidiem": null,
      "thoi_diem": "2026-12-20T09:12:00.000Z",
      "ten_khach": "Nguyễn Văn An",
      "da_phan_hoi": false,
      "hinh_anh": [{ "link": "/uploads/danh-gia/dg-1f2e.jpg", "mo_ta": "Phòng sau khi dọn" }]
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

Mục tiêu chí (`loai = "vesinh"`/`"phucvu"`) có cùng cấu trúc, `ma_doi_tuong` = `VESINH`/`PHUCVU`, `doi_tuong` = "Vệ sinh khách sạn"/"Phục vụ khách sạn".

`GET /api/danh-gia-ks/tong-quan`:

```json
{
  "data": {
    "diem_phong": 4.5,
    "diem_dichvu": 4,
    "diem_vesinh": 4.5,
    "diem_phucvu": 4,
    "so_nhan_xet": 5,
    "so_chua_phan_hoi": 3
  }
}
```

`PUT …/phan-hoi` trả đúng một dòng nhận xét đã cập nhật (`da_phan_hoi: true`) + `message: "Đã gửi phản hồi"`.

## §6. Luồng chính

1. Khách sạn mở `/hotel/danh-gia`.
2. FE gọi song song `GET /api/danh-gia-ks/tong-quan` và `GET /api/danh-gia-ks` (phân trang, mặc định lọc tất cả).
3. Khách sạn đổi bộ lọc loại (Tất cả / Phòng / Dịch vụ / Vệ sinh / Phục vụ), số sao, chưa phản hồi ⇒ ghi lên URL, về trang 1, danh sách tải lại từ server. Mở bằng liên kết từ trang thống kê (`TK-16`) thì bộ lọc ngày/khu/phòng/dịch vụ/danh mục có sẵn; bấm × trên chip hoặc “Xoá bộ lọc” để bỏ.
4. Bấm **Phản hồi** trên một nhận xét chưa có phản hồi, nhập nội dung, bấm **Gửi phản hồi** (ảnh của khách hiện thumbnail, bấm xem lớn).
5. BE xác định nhận xét thuộc khách sạn → kiểm `phanhoi IS NULL` → `UPDATE` nội dung + `now()` → trả dòng mới.
6. FE đóng ô nhập, hiện phản hồi kèm giờ, tải lại danh sách + thẻ tổng quan.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Nhận xét đã có phản hồi | Nút **Phản hồi** đổi thành nhãn "Đã phản hồi", không mở ô nhập |
| A2 | Khách chỉ chấm điểm, không có lời nhắn | Hiện "Khách chỉ chấm điểm, không để lại lời nhắn." vẫn phản hồi được |
| A3 | Lọc không có kết quả | Hiện khối rỗng "Chưa có nhận xét nào khớp bộ lọc." |
| A4 | Chưa có nhận xét nào | Thẻ tổng quan hiện `—` / `0`, danh sách rỗng |
| A5 | Lọc loại `vesinh`/`phucvu` | Chỉ trả mục tiêu chí tương ứng; phản hồi dùng route `…/tieu-chi/:hdksMa/:loai/phan-hoi` |
| A6 | Nhận xét có ảnh | Hiện tối đa 5 thumbnail; nhận xét không ảnh không có khối ảnh |
| A7 | Phản hồi cũ trước migration `028` | `phan_hoi_thoidiem = null`, hiện nhãn "Đã phản hồi" không kèm giờ |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Không có/sai token | `Chưa đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Không phải role `hotel` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `loai`/`sao` sai, phản hồi rỗng hoặc > 1000 ký tự, mã sai định dạng | `Dữ liệu không hợp lệ` + `errors[]` |
| E4 | 404 | `NOT_FOUND` | Nhận xét không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy nhận xét` |
| E5 | 409 | `CONFLICT` | Nhận xét đã có phản hồi (kể cả hai tab gửi cùng lúc) | `Nhận xét này đã được phản hồi` |
| E6 | 404 | `NOT_FOUND` | `loai` tiêu chí hợp lệ nhưng đơn chưa có nhận xét vệ sinh/phục vụ đó | `Không tìm thấy nhận xét` |
| E7 | 422 | `VALIDATION_ERROR` | `loai` URL ngoài `vesinh/phucvu` ở route tiêu chí | `Dữ liệu không hợp lệ` + `errors[]` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/danhGiaKSRoutes.js` (mount `/api/danh-gia-ks` trong `backend/server.js`; thêm `PUT /tieu-chi/:hdksMa/:loai/phan-hoi`) |
| Controller | `backend/src/controllers/khachsan/danhGiaKSController.js` (`phanHoiTieuChi` dự kiến) |
| Service | `backend/src/services/khachsan/danhGiaKSService.js` (`getTongQuan`, `getPage`, `phanHoi`; thêm `phanHoiTieuChi`) |
| Model | `backend/src/models/khachhang/danhGiaModel.js` (`listChoKhachSan`, `findPhongCuaKhachSan`, `findDichVuCuaKhachSan`, `findTieuChiCuaKhachSan`, `updatePhanHoiPhong`, `updatePhanHoiDichVu`, `updatePhanHoiTieuChi`) |
| Validator | `backend/src/validators/khachsan/danhGiaKSValidator.js` |
| FE service | `frontend/src/services/khachsan/danhGiaKSService.js` |
| FE hook | `frontend/src/hooks/useTongQuanDanhGia.js`, `frontend/src/hooks/usePagedList.js` |
| FE trang | `frontend/src/pages/hotel/DanhGiaKhachSan.jsx` (route lazy `danh-gia` trong `frontend/src/routes/HotelRoutes.jsx`, menu `frontend/src/pages/hotel/Dashboard.jsx`) |
| Test | `backend/src/validators/khachsan/danhGiaKSValidator.test.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn A có 2 nhận xét phòng + 1 nhận xét dịch vụ, Then `so_nhan_xet = 3`, `diem_phong`/`diem_dichvu` đúng.
- [ ] Given khách sạn B gọi phản hồi nhận xét của A, Then 404 `NOT_FOUND`.
- [ ] Given phản hồi lần đầu, Then cột `dgp_phanhoi`/`dgdv_ks_phanhoi` có nội dung, `da_phan_hoi: true`.
- [ ] Given phản hồi lần hai, Then 409 `CONFLICT`, dữ liệu cũ giữ nguyên.
- [ ] Given lọc `loai=dichvu`, Then chỉ trả nhận xét dịch vụ; `sao=5` chỉ trả 5 sao.
- [ ] Given lọc `loai=vesinh` / `loai=phucvu`, Then chỉ trả đúng tiêu chí đó, phản hồi được qua route tiêu chí.
- [ ] Given nhận xét có ảnh, Then danh sách trả `hinh_anh[]` và hiện tối đa 5 thumbnail.
- [ ] Given phản hồi thành công, Then `phan_hoi_thoidiem` có giờ; phản hồi lần hai ⇒ 409.
- [ ] Given phản hồi cũ trước migration, Then `phan_hoi_thoidiem = null`, UI không hiện giờ.
- [ ] Given `chua_phan_hoi=1`, Then chỉ trả nhận xét `phanhoi IS NULL`.
- [ ] Given mở `/hotel/danh-gia?tuNgay=…&denNgay=…&loai=phong&khuMa=…`, Then danh sách lọc đúng, có chip “Đang lọc theo”, bỏ chip thì tải lại và về trang 1.
- [ ] Given F5 hoặc back sau khi đổi bộ lọc, Then bộ lọc và trang giữ nguyên (URL là nguồn sự thật).
- [ ] Given 320 / 768 / 1024 / 1920 / 2560px, Then 4 thẻ tổng quan + danh sách không tràn ngang; bảng lọc co giãn.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây khách sạn không có màn hình nào đọc nhận xét; nay có `/hotel/danh-gia` + menu "Nhận xét của khách".
- `UC-KS-DANHGIA-01` chỉ nói **điểm** `ks_danhgia` là chỉ đọc; UC này bổ sung nguồn tính điểm (đánh giá phòng) và màn hình phản hồi.
- **Đợt 2 (16/12/2026)**: thêm 2 tiêu chí (vệ sinh, phục vụ), ảnh và thời điểm phản hồi. Cần migration `028` (chưa chạy) — trạng thái `draft`; phần phòng/dịch vụ hiện tại vẫn chạy.
- Chưa có thông báo đẩy/email khi có nhận xét mới (ghi ở §12 của `UC-KH-DANHGIA-01`).

## §12. Câu hỏi mở

- Có cần cho khách sạn **báo cáo** nhận xét vi phạm để sàn ẩn không? Hiện chưa có trạng thái ẩn/duyệt.
- Có cần hiện điểm trung bình theo **danh mục phòng** (không chỉ toàn khách sạn) trong trang này không?
