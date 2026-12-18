# UC-KS-THONGKE-02 - Khách sạn thống kê nhận xét

## 0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-THONGKE-02` |
| Actor | `khachsan` |
| API | `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `GET /api/danh-gia-ks/theo-thoi-gian`, `GET /api/danh-gia-ks/theo-nhom`, `GET /api/thong-ke-ks/loc-danh-gia` |
| Màn hình | `/hotel/thong-ke-danh-gia` (xem), `/hotel/danh-gia` (phản hồi) |
| Quy tắc liên quan | `TK-06..TK-14` (§7.20), `DG-01..DG-18`, `BE-AUTH-10`, `SEC-10`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## 1. Mục tiêu

Khách sạn thống kê **cả 4 loại nhận xét** (phòng, dịch vụ, vệ sinh, phục vụ) của mình theo
thời gian, khu, phòng, dịch vụ, danh mục dịch vụ, số sao và trạng thái phản hồi; xem điểm
trung bình và số lượng từng loại. Trang chỉ đọc — phản hồi vẫn thực hiện ở `/hotel/danh-gia`.

## 2. Tiền điều kiện

- Đã đăng nhập role `hotel`; `ks_ma` lấy từ token.
- Nhận xét thuộc hóa đơn của chính khách sạn (`hoadonkhachsan.ks_ma = ks_ma`).
- Nguồn: `danhgiaphong`, `danhgiadichvuks`, `danhgiakhachsan` (vệ sinh `VESINH`, phục vụ `PHUCVU`).
- Dịch vụ gắn khu qua `dichvuks_khu` → `khu`; phòng gắn khu qua `phong.tang_stt` → `tang.khu_ma`.

## 3. Hậu điều kiện

- Không ghi dữ liệu, không đổi nhận xét/phản hồi.
- Trả `{ data, meta }` phân trang phía server và một dòng tổng quan khớp bộ lọc.

## 4. Dữ liệu vào

### 4.1. Bộ lọc chung

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tuNgay` | `YYYY-MM-DD` | Không | Rỗng = không lọc; hai endpoint thống kê mặc định ngày đầu tháng |
| `denNgay` | `YYYY-MM-DD` | Không | Rỗng = không lọc; mặc định hôm nay ở hai endpoint thống kê |
| `loai` | chuỗi | Không | `phong` / `dichvu` / `vesinh` / `phucvu` / `all` |
| `sao` | số | Không | `1..5` hoặc `all` |
| `trang_thai_phan_hoi` | chuỗi | Không | `chua` / `da` / `tat_ca`/`all`; nhận alias `trangThai`. `chua_phan_hoi=1` vẫn được giữ |
| `khuMa` | chuỗi | Không | Mã khu `^[A-Za-z0-9_]{1,20}$` |
| `phongMa` | chuỗi | Không | Mã phòng |
| `dvksMa` | chuỗi | Không | Mã dịch vụ |
| `dmdvksMa` | chuỗi | Không | Mã danh mục dịch vụ |

### 4.2. Riêng từng endpoint

| Endpoint | Trường thêm | Ràng buộc |
|---|---|---|
| `GET /api/danh-gia-ks` | `page`, `pageSize` | Mặc định 20, tối đa 100; **không** mặc định ngày |
| `GET /api/danh-gia-ks/tong-quan` | — | **Không** mặc định ngày (giữ hành vi màn cũ) |
| `GET /api/danh-gia-ks/theo-thoi-gian` | `nhom` | `ngay` (mặc định) / `thang` / `nam` |
| `GET /api/danh-gia-ks/theo-nhom` | `nhom` | `loai` (mặc định) / `sao` / `khu` / `phong` / `dichvu` / `danh_muc_dich_vu` |
| `GET /api/thong-ke-ks/loc-danh-gia` | — | Trả khu/phòng/dịch vụ/danh mục của khách sạn |

## 5. Dữ liệu ra

`GET /api/danh-gia-ks/tong-quan`

```json
{
  "data": {
    "so_nhan_xet": 12,
    "so_phong": 5,
    "so_dichvu": 3,
    "so_vesinh": 2,
    "so_phucvu": 2,
    "diem_trung_binh": 4.42,
    "diem_phong": 4.6,
    "diem_dichvu": 4.33,
    "diem_vesinh": 4.5,
    "diem_phucvu": 4,
    "so_chua_phan_hoi": 4,
    "so_da_phan_hoi": 8,
    "ty_le_phan_hoi": 67,
    "so_theo_loai": { "phong": 5, "dichvu": 3, "vesinh": 2, "phucvu": 2 }
  },
  "message": "Thành công"
}
```

`GET /api/danh-gia-ks/theo-thoi-gian`

```json
{
  "data": [
    {
      "ky": "2026-12-17",
      "nhan": "17/12/2026",
      "tu_thoi_diem": "2026-12-17T09:00:00.000Z",
      "den_thoi_diem": "2026-12-17T18:00:00.000Z",
      "so_nhan_xet": 4,
      "so_phong": 2,
      "so_dichvu": 1,
      "so_vesinh": 1,
      "so_phucvu": 0,
      "diem_trung_binh": 4.5,
      "diem_phong": 4.5,
      "diem_dichvu": 5,
      "diem_vesinh": 4,
      "diem_phucvu": null,
      "so_chua_phan_hoi": 1,
      "so_da_phan_hoi": 3
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`GET /api/danh-gia-ks/theo-nhom` thay `ky/nhan/tu_thoi_diem/den_thoi_diem` bằng `ma/ten`.

`GET /api/thong-ke-ks/loc-danh-gia`

```json
{
  "data": {
    "khu": [{ "ma": "KHU0000001", "ten": "Khu A" }],
    "phong": [{ "ma": "P0000030", "ten": "101", "khu_ma": "KHU0000001" }],
    "dich_vu": [{ "ma": "DVS0000002", "ten": "Giặt ủi", "dmdvks_ma": "DMDV000001" }],
    "danh_muc_dich_vu": [{ "ma": "DMDV000001", "ten": "Dịch vụ giặt" }]
  },
  "message": "Thành công"
}
```

## 6. Luồng chính

1. `verifyToken` + `requireRole('hotel')`; `ks_ma = getHotelId(req)`.
2. Validator chuẩn hoá bộ lọc + phân trang; hai endpoint thống kê mặc định tháng hiện tại.
3. Model dựng UNION 4 loại nhận xét kèm `khu_ma`, `khu_ten`, `phong_ma`, `phong_ten`,
   `dvks_ma`, `dmdvks_ma`, `dmdvks_ten`.
4. Lọc theo điều kiện; tính chỉ số (`COUNT`, `AVG`) trong cùng một truy vấn.
5. Trả tổng quan / danh sách / theo kỳ / theo nhóm; FE hiển thị thẻ số + bảng phân trang.

## 7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Lọc theo `khuMa`/`phongMa` | Chỉ còn nhận xét phòng/dịch vụ; vệ sinh/phục vụ (không gắn khu/phòng) bị ẩn |
| A2 | Bấm “Toàn khách sạn” | Bỏ `khuMa`/`phongMa`, thấy lại cả 4 loại |
| A3 | Nhóm `khu` | Chỉ nhận xét phòng/dịch vụ có khu; dịch vụ nhiều khu gom `NHIEU_KHU` |
| A4 | Dịch vụ gắn nhiều khu | `khu_ma='NHIEU_KHU'`, `khu_ten='Nhiều khu'` |
| A5 | Không có nhận xét khớp lọc | Mảng rỗng, điểm `null`; FE hiện khối rỗng |
| A6 | Nhận xét tiêu chí vệ sinh/phục vụ | `phong_ma`/`khu_ma` = `NULL`; chỉ xuất hiện khi không lọc khu/phòng |

## 8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Ngày sai, khoảng ngày ngược, `loai`/`sao`/`nhom`/mã lạ | `Dữ liệu không hợp lệ` |
| E2 | 401 | `UNAUTHORIZED` | Thiếu/sai token | Theo middleware |
| E3 | 403 | `FORBIDDEN` | Token không phải role `hotel` | Theo middleware |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi SQL | Không lộ lỗi PostgreSQL |

## 9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/danhGiaKSRoutes.js`, `backend/src/routes/khachsan/thongKeKSRoutes.js` |
| Controller | `backend/src/controllers/khachsan/danhGiaKSController.js`, `backend/src/controllers/khachsan/thongKeKSController.js` |
| Service | `backend/src/services/khachsan/danhGiaKSService.js`, `backend/src/services/khachsan/thongKeKSService.js` |
| Model | `backend/src/models/khachhang/danhGiaModel.js`, `backend/src/models/khachsan/thongKeKSModel.js` (`getBoLocDanhGia`) |
| Validator | `backend/src/validators/khachsan/danhGiaKSValidator.js`, `backend/src/validators/khachsan/thongKeKSValidator.js` |
| Helper | `backend/src/shared/utils/thongKe.js` |
| Frontend service | `frontend/src/services/khachsan/danhGiaKSService.js`, `frontend/src/services/khachsan/thongKeKSService.js` |
| Hook | `frontend/src/hooks/useThongKeDanhGia.js` |
| Page | `frontend/src/pages/hotel/ThongKeDanhGia.jsx` |
| Component | `frontend/src/components/thongke/ThongKeUI.jsx` |
| Route FE | `frontend/src/routes/HotelRoutes.jsx` (`thong-ke-danh-gia`) |
| Menu | `frontend/src/pages/hotel/Dashboard.jsx` |

## 10. Tiêu chí nghiệm thu

- [ ] Tổng quan trả đủ 4 điểm + 4 số lượng + số chưa/đã phản hồi, khớp bộ lọc.
- [ ] `loai=vesinh` chỉ trả nhận xét vệ sinh; `loai=phucvu` chỉ trả nhận xét phục vụ.
- [ ] Lọc `khuMa`/`phongMa` không trả vệ sinh/phục vụ; bỏ lọc thì trả lại.
- [ ] `nhom=ngay|thang|nam` trả đúng kỳ, sắp xếp mới nhất trước, phân trang server.
- [ ] `nhom=phong` hiện tên phòng, không phải tên danh mục phòng.
- [ ] Trang có đủ loading/rỗng/lỗi; route lazy; responsive 320–3440px.

## 11. Ghi chú & giả định

- Vệ sinh/phục vụ là **nhận xét cấp khách sạn**, không gắn khu/phòng/dịch vụ; vì vậy khi lọc
  theo khu/phòng chúng bị ẩn và có nút “Toàn khách sạn” để xem lại (`TK-09`).
- “Theo phòng” dùng nhận xét gắn `phong_ma` của dòng hóa đơn; chưa phân bổ phòng vật lý theo suất.
- Không dùng thư viện biểu đồ; số liệu trình bày dạng bảng.

## 12. Câu hỏi mở

Không có.
