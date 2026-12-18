# UC-KS-THONGKE-01 - Khách sạn thống kê doanh thu

## 0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-THONGKE-01` |
| Actor | `khachsan` |
| API | `GET /api/thong-ke-ks/doanh-thu/tong-quan`, `GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian`, `GET /api/thong-ke-ks/doanh-thu/theo-nhom` |
| Màn hình | `/hotel/thong-ke-doanh-thu` |
| Quy tắc liên quan | `TK-01..TK-14` (§7.20), `GIA-01..GIA-05`, `BE-AUTH-10`, `SEC-10`, `BE-MD-01`, `BE-SV-01`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## 1. Mục tiêu

Khách sạn xem doanh thu của **chính mình** theo thời gian (ngày/tháng/năm), theo khu,
danh mục phòng, loại phòng, phòng, danh mục dịch vụ và dịch vụ; chọn được **cách tính tiền**
(khách sạn nhận / khách trả / sau phí sàn) và **trạng thái hóa đơn** (đã thanh toán /
chưa thanh toán / tất cả).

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
| `cheDo` | chuỗi | Không | `ks_nhan` (mặc định) / `khach_tra` / `sau_phi`; chấp nhận alias `khach_san_nhan` |
| `trangThai` | chuỗi | Không | `da_tt` (mặc định) / `chua_tt` / `tat_ca`; chấp nhận alias `all` |

### 4.2. `GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhom` | chuỗi | Không | `ngay` (mặc định) / `thang` / `nam` |
| `page` | số | Không | Mặc định 1 |
| `pageSize` | số | Không | Mặc định 20, tối đa 100 |

### 4.3. `GET /api/thong-ke-ks/doanh-thu/theo-nhom`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhom` | chuỗi | Không | `khu` (mặc định) / `danh_muc_phong` / `loai_phong` / `phong` / `danh_muc_dich_vu` / `dich_vu` |
| `page`, `pageSize` | số | Không | Như trên |

## 5. Dữ liệu ra

`GET .../tong-quan`

```json
{
  "data": {
    "tong_doanh_thu": 1072000,
    "doanh_thu_phong": 702000,
    "doanh_thu_dichvu": 370000,
    "phi_san": 107200,
    "so_hoa_don": 1,
    "so_dong_phong": 1,
    "so_dong_dich_vu": 3,
    "so_luong_phong": 3,
    "so_luong_dich_vu": 3,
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
      "ky": "2026-12-17",
      "nhan": "17/12/2026",
      "tong_doanh_thu": 1072000,
      "doanh_thu_phong": 702000,
      "doanh_thu_dichvu": 370000,
      "phi_san": 107200,
      "so_hoa_don": 1,
      "so_dong_phong": 1,
      "so_dong_dich_vu": 3
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

Dòng `.../theo-nhom` thay `ky/nhan` bằng `ma/ten`, thêm `so_dong`, `so_luong`, `chi_tinh`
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
| A1 | `trangThai=chua_tt` hoặc `tat_ca` | `tam_tinh=true`, FE hiện dải cảnh báo “tạm tính” |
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

- [ ] Given hóa đơn `HD00000005` (1.179.200 khách trả, 1.072.000 khách sạn nhận, phí 107.200),
      When `cheDo=ks_nhan`, Then tổng doanh thu = 1.072.000.
- [ ] When `cheDo=khach_tra`, Then tổng = 1.179.200; `cheDo=sau_phi` = 964.800.
- [ ] When `trangThai=chua_tt`, Then chỉ tính hóa đơn `CHUA_THANH_TOAN` và `tam_tinh=true`.
- [ ] When `trangThai=tat_ca`, Then không tính hóa đơn `HOAN_TIEN`/`HUY`.
- [ ] Mọi bảng có phân trang server, đổi bộ lọc về trang 1.
- [ ] Trang có đủ loading/rỗng/lỗi; route lazy; không cuộn ngang ở 320px (bảng cuộn trong khung).

## 11. Ghi chú & giả định

- **Mốc thời gian** là ngày khách thanh toán; hóa đơn chưa thanh toán lấy ngày lập hóa đơn
  (`TK-02`). Đây là giả định đã chốt, không đổi cấu trúc CSDL.
- **Phí sàn** của một dòng = `(đơn giá khách trả − giá khách sạn nhận) × số lượng`;
  “sau phí sàn” = khách sạn nhận − phí sàn (`TK-03`).
- **Theo phòng** dùng `chitiethd_phong.phong_ma` (phòng đã đặt). Phân bổ phòng vật lý theo
  suất (`phong_da_dat`) để giai đoạn sau.
- Không dùng thư viện biểu đồ; số liệu trình bày dạng bảng.

## 12. Câu hỏi mở

Không có.
