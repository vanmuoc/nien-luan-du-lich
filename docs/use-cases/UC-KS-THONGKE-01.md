# UC-KS-THONGKE-01 - Khách sạn thống kê doanh thu

## 0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-THONGKE-01` |
| Actor | `khachsan` |
| API | `GET /api/thong-ke-ks/doanh-thu/tong-quan`, `GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian`, `GET /api/thong-ke-ks/doanh-thu/theo-nhom` |
| Màn hình | `/hotel/thong-ke-doanh-thu` |
| Quy tắc liên quan | `TK-01..TK-15` (§7.20), `GIA-01..GIA-05`, `BE-AUTH-10`, `SEC-10`, `BE-MD-01`, `BE-SV-01`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## 1. Mục tiêu

Khách sạn xem doanh thu của **chính mình** theo thời gian (ngày/tháng/năm), theo khu,
danh mục phòng, loại phòng, phòng, danh mục dịch vụ và dịch vụ; chọn được **cách tính tiền**
(thực nhận sau phí / khách trả) trên **hóa đơn đã thanh toán**.

## 2. Tiền điều kiện

- Đã đăng nhập role `hotel`; `ks_ma` luôn lấy từ token (`getHotelId`), không nhận từ query/body.
- Dữ liệu tiền nằm trên dòng hóa đơn: `chitiethd_phong`, `chitiethd_dvks` của đơn thuộc
  khách sạn (`hoadonkhachsan.ks_ma = ks_ma`).
- Không cần migration mới: mốc thời gian dùng `thanhtoan_hdks.tt_thoidiemtt` (đã có partial
  unique index một dòng `DA_THANH_TOAN`/đơn) và `hoadonkhachsan.hdks_thoidiemlaphd`.

## 3. Hậu điều kiện

- Không ghi dữ liệu; không đổi trạng thái hóa đơn/thanh toán/phí sàn.
- Trả số liệu đã làm tròn tới đồng; mọi danh sách trả `{ data, meta }` phân trang phía server.

## 4. Dữ liệu vào

### 4.1. Bộ lọc chung (cả 3 endpoint)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tuNgay` | `YYYY-MM-DD` | Không | Mặc định ngày đầu tháng hiện tại |
| `denNgay` | `YYYY-MM-DD` | Không | Mặc định hôm nay; `tuNgay <= denNgay` |
| `cheDo` | chuỗi | Không | `ks_nhan` (mặc định) / `khach_tra`; alias cũ `khach_san_nhan`, `sau_phi` đều quy về `ks_nhan` |
| `trangThai` | chuỗi | Không | `da_tt` (mặc định, **lựa chọn duy nhất trên giao diện**) / `chua_tt` / `tat_ca`; hai giá trị sau chỉ để link cũ không `422`, chấp nhận alias `all` |

### 4.2. `GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhom` | chuỗi | Không | `ngay` (mặc định) / `thang` / `nam` |
| `page` | số | Không | Mặc định 1 |
| `pageSize` | số | Không | Mặc định 20, tối đa 100 |

### 4.3. `GET /api/thong-ke-ks/doanh-thu/theo-nhom`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhom` | chuỗi | Không | `khu` (mặc định) / `danh_muc_phong` / `loai_phong` / `phong` / `danh_muc_dich_vu` / `dich_vu` / `khach_san` (chỉ màn sàn vẽ; khách sạn gọi thì trả đúng 1 dòng của mình — `TK-15`) |
| `page`, `pageSize` | số | Không | Như trên |

## 5. Dữ liệu ra

`GET .../tong-quan`

```json
{
  "data": {
    "tong_doanh_thu": 1157000,
    "doanh_thu_phong": 837000,
    "doanh_thu_dichvu": 320000,
    "phi_san": 115700,
    "so_hoa_don": 3,
    "so_dong_phong": 5,
    "so_dong_dich_vu": 2,
    "so_luong_phong": 5,
    "so_luong_dich_vu": 2,
    "che_do": "ks_nhan",
    "trang_thai": "da_tt",
    "tu_ngay": "2026-12-01",
    "den_ngay": "2026-12-18",
    "tam_tinh": false
  },
  "message": "Thành công"
}
```

`GET .../theo-thoi-gian` và `.../theo-nhom`

```json
{
  "data": [
    {
      "ky": "2026-12-18",
      "nhan": "18/12/2026",
      "tong_doanh_thu": 1157000,
      "doanh_thu_phong": 837000,
      "doanh_thu_dichvu": 320000,
      "phi_san": 115700,
      "so_hoa_don": 3,
      "so_dong_phong": 5,
      "so_dong_dich_vu": 2
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

Dòng `.../theo-nhom` thay `ky/nhan` bằng `ma/ten`, thêm `so_dong`, `so_luong_phong`,
`so_luong_dich_vu`, `so_luong` (tổng cũ, giữ cho client cũ) và `chi_tinh`
(`phong` / `dichvu` / `tat_ca`).

## 6. Luồng chính

1. `verifyToken` + `requireRole('hotel')`; `ks_ma = getHotelId(req)`.
2. Validator chuẩn hoá khoảng ngày, `cheDo`, `trangThai`, `nhom`, phân trang (`422` nếu sai).
3. Model dựng CTE: `don` (hóa đơn khớp khách sạn + trạng thái + khoảng ngày) → `dong_phong`,
   `dong_dichvu` → `dong` (mỗi dòng chi tiết kèm khu/danh mục/loại/phòng/dịch vụ).
4. Tính tiền theo `cheDo` trên từng dòng, nhân `soluong`; cộng theo kỳ hoặc theo nhóm.
5. Trả `{ data, message }` hoặc `{ data, meta }`; FE hiển thị bảng số (không vẽ biểu đồ).

## 7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `trangThai=chua_tt` (link cũ) | Không có dòng nào — đơn chưa trả tiền chỉ sống 2 phút rồi bị xoá cứng (`TT-03`); trả `data: []`, `total: 0`, `tam_tinh` luôn `false` |
| A2 | Nhóm dịch vụ gắn nhiều khu | Dòng khu `NHIEU_KHU` / “Nhiều khu”; vẫn cộng đủ vào tổng |
| A3 | Dịch vụ chưa gắn khu | Dòng khu `CHUA_XEP_KHU` / “Chưa xếp khu” |
| A4 | Khoảng ngày không có hóa đơn | Mảng rỗng, `total=0`; FE hiện khối rỗng |
| A5 | Nhóm `danh_muc_phong`/`loai_phong`/`phong` | Chỉ tính dòng phòng |
| A6 | Nhóm `danh_muc_dich_vu`/`dich_vu` | Chỉ tính dòng dịch vụ |

## 8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Ngày sai dạng, khoảng ngày ngược, `cheDo`/`trangThai`/`nhom` lạ | `Dữ liệu không hợp lệ` |
| E2 | 401 | `UNAUTHORIZED` | Thiếu/sai token | Theo middleware |
| E3 | 403 | `FORBIDDEN` | Token không phải role `hotel` | Theo middleware |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi SQL | Không lộ lỗi PostgreSQL |

## 9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/thongKeKSRoutes.js` |
| Controller | `backend/src/controllers/khachsan/thongKeKSController.js` |
| Service | `backend/src/services/khachsan/thongKeKSService.js` |
| Model | `backend/src/models/khachsan/thongKeKSModel.js` |
| Validator | `backend/src/validators/khachsan/thongKeKSValidator.js` |
| Helper | `backend/src/shared/utils/thongKe.js` |
| Frontend service | `frontend/src/services/khachsan/thongKeKSService.js` |
| Hook | `frontend/src/hooks/useThongKeDoanhThu.js` |
| Page | `frontend/src/pages/hotel/ThongKeDoanhThu.jsx` |
| Component | `frontend/src/components/thongke/ThongKeUI.jsx` |
| Route FE | `frontend/src/routes/HotelRoutes.jsx` (`thong-ke-doanh-thu`) |
| Menu | `frontend/src/pages/hotel/Dashboard.jsx` |

## 10. Tiêu chí nghiệm thu

- [ ] Given hóa đơn `HD00000001` (khách trả 667.700, thực nhận 607.000, phí sàn 60.700),
      When `cheDo=ks_nhan`, Then tổng doanh thu = 607.000 — **không** trừ phí sàn lần hai.
- [ ] Kỳ 01–18/12/2026 của `KS00000002`: `cheDo=khach_tra` = 1.272.700; `cheDo=ks_nhan`
      = 1.157.000; thẻ “Phí sàn” = 115.700; 3 hóa đơn, 5 suất phòng, 2 lượt dịch vụ.
- [ ] `cheDo=sau_phi` (link cũ) trả **đúng bằng** `ks_nhan`; `cheDo` lạ → `422`.
- [ ] `trangThai=chua_tt` → `data: []`, `total: 0`; `tat_ca` cho kết quả y `da_tt`;
      `tam_tinh` luôn `false` (không còn cảnh báo “tạm tính”).
- [ ] Giao diện chỉ có 2 nút cách tính và một dòng “Chỉ tính hóa đơn đã thanh toán”
      (không còn lựa chọn “Chưa thanh toán”/“Tất cả”).
- [ ] Bảng theo nhóm có **2 cột riêng** “Suất phòng” / “Lượt dịch vụ”, không cộng lẫn.
- [ ] Giao diện khách sạn **không** có lựa chọn nhóm “Khách sạn”; nhưng gọi thẳng
      `nhom=khach_san` vẫn trả đúng **1** dòng mang tên chính khách sạn đó (`TK-15`).
- [ ] Mọi bảng có phân trang server, đổi bộ lọc về trang 1.
- [ ] Trang có đủ loading/rỗng/lỗi; route lazy; không cuộn ngang ở 320px (bảng cuộn trong khung).

## 11. Ghi chú & giả định

- **Mốc thời gian** là ngày khách thanh toán; đơn không có dòng thanh toán thì lấy ngày
  lập hóa đơn (`TK-02`). Đây là giả định đã chốt, không đổi cấu trúc CSDL.
- **Phí sàn** của một dòng = `(đơn giá khách trả − giá khách sạn thực nhận) × số lượng`;
  “sau phí sàn” **chính là** `ks_nhan`, nên chỉ có 2 cách tính (`TK-03`).
- **Theo phòng** dùng `chitiethd_phong.phong_ma` (phòng đã đặt). Phân bổ phòng vật lý theo
  suất (`phong_da_dat`) để giai đoạn sau.
- Không dùng thư viện biểu đồ; số liệu trình bày dạng bảng.

## 12. Câu hỏi mở

Không có.
