# UC-KH-PHONG-02 — Dịch vụ của khu khi khách xem phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-PHONG-02` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | `GET /api/cong-khai/phong/:phongMa` (mở rộng response, không thêm endpoint) |
| Màn hình | `/phong/:phongMa` (khối **Dịch vụ của khu**) |
| Quy tắc liên quan | `API-07`, `BE-SQL-02`, `BE-MD-01`, `FE-RSP-01..18`, `FE-PG-03`, `E2E-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đang xem một phòng biết phòng đó thuộc **khu** nào và khu đó cung cấp **những dịch vụ gì**
(tên, danh mục, mô tả, giờ phục vụ, số lượt tối đa/ngày, giá) để quyết định liên hệ khách sạn.
Chỉ **xem**, chưa chọn và chưa đặt dịch vụ.

## §2. Tiền điều kiện

- Phòng đang xem thoả điều kiện công khai của `UC-KH-PHONG-01` §2 (`is_dai_dien = true` + trạng thái
  duyệt mới nhất `TTDP03`).
- Chuỗi xác định khu: `phong.tang_stt → tang.khu_ma → khu.khu_ten` (phòng không có cột `khu_ma`
  riêng; khu suy ra qua tầng).
- Dịch vụ gắn khu bằng bảng nối `dichvuks_khu(dvks_ma, khu_ma)` — một dịch vụ có thể phục vụ
  nhiều khu (n-n), nên cùng một dịch vụ hiện ở mọi khu trong danh sách liên kết của nó.
- Giá dịch vụ là **mốc mới nhất đã tới thời điểm hiện tại** trong `gia_dich_vu`
  (`gdv_thoidiem IS NULL OR gdv_thoidiem <= NOW()`), sắp `gdv_thoidiem DESC NULLS LAST, gdv_ma DESC`.

## §3. Hậu điều kiện

- Chỉ đọc. Không ghi bảng nào, không tăng `dvks_luotxem`, không tạo đơn/hoá đơn dịch vụ.

## §4. Dữ liệu vào

Không thêm tham số mới. Dùng đúng tham số của `UC-KH-PHONG-01`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự, đúng định dạng mã phòng |
| `soNgay` | số | Không | 1–30, mặc định 14 |

## §5. Dữ liệu ra

`GET /api/cong-khai/phong/:phongMa` — giữ nguyên toàn bộ field cũ, **thêm** `khu` và `dichVu`:

```json
{
  "data": {
    "phong": { "phong_ma": "P0000140", "phong_ten": "Phòng Phổ Thông", "phong_succhua": 2 },
    "khachSan": { "ks_ma": "KS00000002", "ks_ten": "Khách Sạn Châu Á" },
    "khu": { "khu_ma": "KHU0000002", "khu_ten": "Khu A" },
    "dichVu": [
      {
        "dvks_ma": "DVS0000001",
        "dvks_ten": "Buffet sáng",
        "dvks_mota": "Buffet tại sảnh, phục vụ theo suất",
        "dmdvks_ten": "Dịch vụ ăn uống",
        "dmdvks_icon": "/uploads/icons/dvks-xxx.png",
        "anh_chinh": "/uploads/dichvuks/dvks-xxx.jpg",
        "gio_bat_dau": "06:00:00",
        "gio_ket_thuc": "09:30:00",
        "soluot_toi_da": 50,
        "gia": 150000
      }
    ],
    "anhPhong": [],
    "tienNghi": [],
    "khungGio": [],
    "lichGia": [],
    "soNgay": 14,
    "tuNgay": "2026-12-15",
    "denNgay": "2026-12-28",
    "gia_tu": 500000
  }
}
```

Quy tắc:

- `khu` luôn có khi phòng công khai (mọi phòng đều thuộc một tầng thuộc một khu).
- `dichVu` sắp theo `dmdvks_ten ASC NULLS LAST, dvks_ten ASC, dvks_ma ASC`, tối đa **100** dòng.
- `gia`: `numeric` đổi sang `number`; **`null` khi dịch vụ chưa có mốc giá nào đã tới hạn**.
- `soluot_toi_da`: `number`, mặc định `0` (0 = khách sạn không giới hạn).
- `gio_bat_dau`/`gio_ket_thuc`: chuỗi giờ của DB (`HH:MM:SS`), `null` khi khách sạn chưa nhập; giao diện
  chỉ hiện dòng giờ khi **có đủ cả hai**.
- `anh_chinh`: ảnh chính (`dvksha_anhchinh DESC`) hoặc ảnh `sothutu` nhỏ nhất; `null` khi chưa có ảnh.
- Không trả `dvks_danhgia`, `dvks_luotxem`, `dvks_luotthich`, `dvks_luotmua`, `ks_email`, `ks_hashpass`.
- Danh sách `GET /api/cong-khai/phong` **không đổi** (không thêm `khu`/`dichVu`).

## §6. Luồng chính

1. Khách mở `/phong/:phongMa`; trang gọi `GET /api/cong-khai/phong/:phongMa?soNgay=14`.
2. Service kiểm phòng công khai, lấy `khu_ma` từ dòng phòng đã join sẵn `tang → khu`.
3. Service gọi model `getDichVuTheoKhu(khu_ma)`: join `dichvuks_khu`, kèm danh mục (`dmdvks_ten`,
   `dmdvks_icon`), ảnh chính (`dichvuks_hinhanh`) và mốc giá mới nhất đã tới hạn (`gia_dich_vu`).
4. Trả response có thêm `khu` + `dichVu` (cùng 1 request, không gọi thêm API).
5. Giao diện hiện chip tên khu cạnh loại phòng và khối **“Dịch vụ của khu”** ngay dưới *Tiện nghi*:
   thẻ gồm ảnh (hoặc icon danh mục), tên, nhãn danh mục, mô tả, giờ phục vụ, số lượt tối đa/ngày, giá.
6. Khối này chỉ để xem: không checkbox, không ô số lượng, không “Tạm tính”; ghi chú liên hệ khách sạn
   nằm ở cột giá sẵn có của trang.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khu của phòng chưa gắn dịch vụ nào | `dichVu: []`; giao diện hiện ghi chú “Khu này chưa cập nhật dịch vụ.” (không ẩn cả khối) |
| A2 | Dịch vụ chưa có mốc giá đã tới hạn | Vẫn hiện thẻ, dòng giá ghi **“Chưa có giá”** |
| A3 | Dịch vụ thiếu giờ bắt đầu hoặc kết thúc | Thẻ vẫn hiện, bỏ dòng giờ phục vụ |
| A4 | Dịch vụ chưa có ảnh và danh mục chưa có icon | Thẻ hiện không ảnh (không render thẻ `img` rỗng) |
| A5 | Dịch vụ phục vụ nhiều khu | Hiện ở mọi khu trong `dichvuks_khu` của dịch vụ đó |
| A6 | Khu có hơn 100 dịch vụ | Trả 100 dòng đầu theo thứ tự ở §5 |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | Phòng không tồn tại hoặc không công khai | `Không tìm thấy phòng` |
| E2 | 422 | `VALIDATION_ERROR` | `soNgay` ngoài 1–30 | `Số ngày xem lịch phải từ 1 đến 30` |
| E3 | 422 | `VALIDATION_ERROR` | `phongMa` sai định dạng/quá 10 ký tự | `Mã phòng không hợp lệ` |

Lỗi đọc `dichvuks`/`gia_dich_vu` không được nuốt: `errorHandler` trả 500 theo chuẩn, giao diện hiện
trạng thái lỗi của trang chi tiết (không màn hình trắng).

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` — `GET /phong/:phongMa` (không đổi) |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getChiTietPhong` (không đổi) |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getChiTietPhong` (thêm `khu`, `dichVu`) |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `SELECT_CONG_KHAI` (thêm `k.khu_ma`, `k.khu_ten`), `getDichVuTheoKhu(khuMa)` |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` (không đổi) |
| Frontend | `frontend/src/components/khachhang/DichVuTheoKhu.jsx`, `frontend/src/pages/khachhang/ChiTietPhong.jsx`, `frontend/src/hooks/useChiTietPhongCongKhai.js` (không đổi) |
| Liên quan | `UC-KS-DICHVUKS-01` §4 (bắt buộc giờ + giá khi tạo dịch vụ) |

## §10. Tiêu chí nghiệm thu

- [ ] Given phòng công khai, When gọi chi tiết, Then response có `khu.khu_ma`/`khu.khu_ten` đúng khu của tầng chứa phòng.
- [ ] Given khu `KHU0000002` (chưa gắn dịch vụ), Then `dichVu = []` và giao diện hiện “Khu này chưa cập nhật dịch vụ.”, không tràn ngang ở 320px.
- [ ] Given dịch vụ chưa có mốc giá, Then `gia = null` và thẻ hiện “Chưa có giá” (không hiện `0 đ`).
- [ ] Given dịch vụ có 2 mốc giá (một quá khứ, một tương lai), Then `gia` là mốc quá khứ gần nhất, không lấy mốc tương lai.
- [ ] Given dịch vụ gắn 2 khu, Then phòng thuộc mỗi khu đều thấy dịch vụ đó.
- [ ] Given màn hình 320 / 768 / 1440 / 2560px, Then lưới thẻ 1 → 2 → 3 cột, ảnh `loading="lazy"`, không cuộn ngang.
- [ ] Given đang tải, Then trang hiện skeleton chi tiết cũ; lỗi mạng hiện trạng thái lỗi + nút thử lại.
- [ ] Không có checkbox/số lượng/tạm tính trên khối dịch vụ; `npm test`, eslint, `npm run build` qua.

## §11. Chênh lệch với code hiện tại

- Trước UC này, `GET /api/cong-khai/phong/:phongMa` **không** trả khu và không trả dịch vụ; trang chi tiết không có khối dịch vụ.
- Dữ liệu dev hiện tại: phòng công khai duy nhất `P0000140` thuộc `KHU0000002` — khu này **0 dịch vụ**;
  dịch vụ duy nhất `DVS0000001` thuộc `KHU0000001` và **chưa có mốc giá**, 0 ảnh. Vì vậy kiểm thử trên
  dữ liệu thật chỉ thấy trạng thái rỗng (A1); muốn thấy thẻ dịch vụ phải nhập dịch vụ + giá cho khu của
  phòng công khai (khách sạn tự làm, UC này không tạo dữ liệu mồi).
- Bảng giá dịch vụ chưa có cột **đơn vị tính** (lượt/người/giờ) nên giao diện chỉ hiện số tiền, không gắn hậu tố.
- Chưa có luồng đặt dịch vụ/đặt phòng ⇒ UC này không lưu lựa chọn của khách.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 15/12/2026: **chỉ cho xem** (không tick chọn, không số lượng, không tạm
  tính); chỉ hiện ở **trang chi tiết phòng**; dịch vụ thiếu giá hiện “Chưa có giá”; chặn tạo dịch vụ thiếu
  giờ/giá ở `UC-KS-DICHVUKS-01`; không cần tạo dữ liệu kiểm thử.
- Cần chốt sau (không chặn): đơn vị tính của giá dịch vụ; có thêm nhãn “Có dịch vụ” ở danh sách phòng
  không; luồng chọn + đặt dịch vụ thuộc UC đặt phòng.
