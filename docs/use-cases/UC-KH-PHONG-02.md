# UC-KH-PHONG-02 — Dịch vụ của khu khi khách xem phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-PHONG-02` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | `GET /api/cong-khai/phong/:phongMa` (mở rộng response, không thêm endpoint) |
| Màn hình | `/phong/:phongMa` (khối **Dịch vụ chọn thêm**) |
| Quy tắc liên quan | `API-07`, `BE-SQL-02`, `BE-MD-01`, `FE-RSP-01..18`, `FE-PG-03`, `E2E-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đang xem một phòng biết phòng đó thuộc **khu** nào và khu đó cung cấp **những dịch vụ gì**
(tên, danh mục, mô tả, giờ phục vụ, trần suất/ngày, giá) và **mỗi ngày còn bao nhiêu suất**.
UC này chỉ định nghĩa **dữ liệu** trả về; giao diện chọn dịch vụ theo ngày và dòng tạm tính thuộc
`UC-KH-DATPHONG-01` + `UC-KH-DATPHONG-02`.

## §2. Tiền điều kiện

- Phòng đang xem thoả điều kiện công khai của `UC-KH-PHONG-01` §2 (`is_dai_dien = true` + trạng thái
  duyệt mới nhất `TTDP03` + **không** vô hiệu **toàn bộ** mọi khung giờ — `VH-03`, `VH-10`); phòng vừa
  bị vô hiệu ở mọi khung giờ ⇒ `404`. Vô hiệu **một khung giờ** ⇒ trang vẫn mở, ô giá của khung giờ đó
  trả `con_lai = 0` (“Hết”), khung giờ khác bình thường (`VH-09`, `VH-11`).
- Chuỗi xác định khu: `phong.tang_stt → tang.khu_ma → khu.khu_ten` (phòng không có cột `khu_ma`
  riêng; khu suy ra qua tầng).
- Dịch vụ gắn khu bằng bảng nối `dichvuks_khu(dvks_ma, khu_ma)` — một dịch vụ có thể phục vụ
  nhiều khu (n-n), nên cùng một dịch vụ hiện ở mọi khu trong danh sách liên kết của nó.
- Giá dịch vụ là **mốc mới nhất đã tới thời điểm hiện tại** trong `gia_dich_vu`
  (`gdv_thoidiem IS NULL OR gdv_thoidiem <= NOW()`), sắp `gdv_thoidiem DESC NULLS LAST, gdv_ma DESC`.
- `dichvuks.dvks_soluotphucphutoidatrongngay` là **trần suất mỗi ngày**; bảng `dichvutonngay` giữ
  số còn lại của những ngày đã phát sinh (`UC-KH-DATPHONG-02`). Thiếu dòng = còn đủ trần.

## §3. Hậu điều kiện

- Chỉ đọc. Không ghi bảng nào, không tăng `dvks_luotxem`, không tạo đơn/hoá đơn dịch vụ, **không trừ
  `dichvutonngay`**.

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
    "phong": { "phong_ma": "P0000140", "phong_ten": "Phòng Phổ Thông", "phong_so": "Phòng Phổ Thông", "phong_succhua": 2, "phong_dientich": 42.5 },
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
        "anh_list": [
          {
            "link": "/uploads/dichvuks/dvks-xxx.jpg",
            "mota": "Ảnh chính buffet sáng",
            "anhchinh": true
          },
          {
            "link": "/uploads/dichvuks/dvks-yyy.jpg",
            "mota": "Quầy buffet",
            "anhchinh": false
          }
        ],
        "gio_bat_dau": "06:00:00",
        "gio_ket_thuc": "09:30:00",
        "soluot_toi_da": 50,
        "ton_theo_ngay": [
          { "ngay": "2026-12-15", "toi_da": 50, "da_dung": 0, "con_lai": 50 },
          { "ngay": "2026-12-16", "toi_da": 50, "da_dung": 50, "con_lai": 0 },
          { "ngay": "2026-12-17", "toi_da": 50, "da_dung": 47, "con_lai": 3 }
        ],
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
  Đây là **giá khách trả** = `giaKhachTra(gdv_gia, phí sàn của ngành dịch vụ)` (`GIA-01..08`,
  `UC-KH-GIA-01`) — không làm tròn nghìn, FE không tự cộng phí.
- `soluot_toi_da`: `number` = `dvks_soluotphucphutoidatrongngay` (**trần suất mỗi ngày**). Từ 15/12/2026
  trường này bắt buộc `>= 1` khi lưu (`UC-KS-DICHVUKS-01`); dữ liệu cũ còn `0` được hiểu là
  **không giới hạn**.
- `ton_theo_ngay`: mảng **đúng `soNgay` phần tử**, cùng bộ ngày với `lichGia` (tăng dần), mỗi phần tử
  `{ ngay: "YYYY-MM-DD", toi_da, da_dung, con_lai }`:
  - `toi_da` = trần mỗi ngày (bằng `soluot_toi_da`);
  - `con_lai = LEAST(COALESCE(dichvutonngay.dvtn_conlai, toi_da), toi_da)`; thiếu dòng ⇒ `toi_da`;
  - `da_dung = toi_da - con_lai`;
  - `con_lai = null` khi trần `0` (dữ liệu cũ) ⇒ “không giới hạn”, giao diện không chặn.
  Dựng bằng **một** truy vấn `tonDichVuModel.getTheoKhoang(dvksMaList, tuNgay, denNgay)` cho cả khu
  (`WHERE dvks_ma = ANY($1) AND dvtn_ngay BETWEEN $2 AND $3`), không N+1; công thức nằm ở
  `shared/utils/tonDichVu.js` (`buildTonTheoNgay`, `gomTonTheoDichVu`).
- `gio_bat_dau`/`gio_ket_thuc`: chuỗi giờ của DB (`HH:MM:SS`), `null` khi khách sạn chưa nhập; giao diện
  chỉ hiện dòng giờ khi **có đủ cả hai** và dùng `gio_ket_thuc` để khoá **hôm nay** khi đã qua giờ
  phục vụ (`UC-KH-DATPHONG-02` §7 A2).
- `anh_chinh`: ảnh chính (`dvksha_anhchinh DESC`) hoặc ảnh `sothutu` nhỏ nhất; `null` khi chưa có ảnh.
- `anh_list`: **toàn bộ** ảnh của dịch vụ (`dichvuks_hinhanh`), ảnh chính đứng đầu rồi `sothutu ASC`,
  tối đa 500 ảnh cho cả danh sách; mỗi phần tử `{ link, mota, anhchinh }`. Gom **một** truy vấn
  `getAnhDichVuTheoKhu(dvksMaList)` cho cả khu để không N+1; mảng rỗng khi dịch vụ chưa có ảnh.
- Không trả `dvks_danhgia`, `dvks_luotxem`, `dvks_luotthich`, `dvks_luotmua`, `ks_email`, `ks_hashpass`.
- Danh sách `GET /api/cong-khai/phong` **không đổi** (không thêm `khu`/`dichVu`).

## §6. Luồng chính

1. Khách mở `/phong/:phongMa`; trang gọi `GET /api/cong-khai/phong/:phongMa?soNgay=14`.
2. Service kiểm phòng công khai, lấy `khu_ma` từ dòng phòng đã join sẵn `tang → khu`.
3. Service gọi model `getDichVuTheoKhu(khu_ma)`: join `dichvuks_khu`, kèm danh mục (`dmdvks_ten`,
   `dmdvks_icon`), ảnh chính (`dichvuks_hinhanh`) và mốc giá mới nhất đã tới hạn (`gia_dich_vu`).
   Sau đó gọi **song song** `getAnhDichVuTheoKhu(dvksMaList)` và
   `tonDichVuModel.getTheoKhoang(dvksMaList, tuNgay, denNgay)` — mỗi thứ **một** truy vấn cho cả khu.
4. Dựng `ton_theo_ngay` cho từng dịch vụ bằng bộ ngày của `lichGia` (`buildTonTheoNgay`), rồi trả
   response có thêm `khu` + `dichVu` (cùng 1 request, không gọi thêm API).
5. Giao diện hiện chip tên khu cạnh loại phòng; danh sách dịch vụ hiện trong khối **“Dịch vụ chọn
   thêm”** ngay dưới bảng giá: thẻ gồm ảnh (hoặc icon danh mục), tên, nhãn danh mục, mô tả, giờ phục vụ,
   trần suất/ngày, đơn giá và **dải chip ngày** (`dd/MM · còn N`).
6. Bấm chip ngày ⇒ hiện ô số suất của **ngày đó**; tiền dịch vụ được cộng vào dòng tạm tính chung với
   tiền phòng — chi tiết cách tính ở `UC-KH-DATPHONG-01`, chặn theo tồn ở `UC-KH-DATPHONG-02`.
7. Bấm **tên dịch vụ** mở popup `ChiTietDichVuModal` hiện toàn bộ trường của dòng `dichVu`, gồm **tất cả
   ảnh** trong `anh_list` (khung lớn 16:10 + dải ảnh nhỏ, đều `object-contain`), mô tả đầy đủ, giờ phục
   vụ, trần suất/ngày, khu, đơn giá và **tồn 7 ngày tới** — không cần API mới.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khu của phòng chưa gắn dịch vụ nào | `dichVu: []`; giao diện hiện ghi chú “Khu này chưa cập nhật dịch vụ.” (không ẩn cả khối) |
| A2 | Dịch vụ chưa có mốc giá đã tới hạn | Vẫn hiện thẻ, dòng giá ghi **“Chưa có giá”** |
| A3 | Dịch vụ thiếu giờ bắt đầu hoặc kết thúc | Thẻ vẫn hiện, bỏ dòng giờ phục vụ |
| A4 | Dịch vụ chưa có ảnh và danh mục chưa có icon | Thẻ hiện không ảnh (không render thẻ `img` rỗng) |
| A5 | Dịch vụ phục vụ nhiều khu | Hiện ở mọi khu trong `dichvuks_khu` của dịch vụ đó |
| A6 | Khu có hơn 100 dịch vụ | Trả 100 dòng đầu theo thứ tự ở §5 |
| A7 | Ngày không có dòng `dichvutonngay` | `con_lai = toi_da`, `da_dung = 0` (không phải seed trước 30 ngày) |
| A8 | Có dòng nhưng `dvtn_conlai` lớn hơn trần (khách sạn vừa giảm trần) | Kẹp `con_lai = toi_da`; **không hồi tố** các ngày đã phát sinh |
| A9 | Trần `0` (dữ liệu cũ, trước khi validator buộc `>= 1`) | `con_lai = null`, `toi_da = 0` ⇒ giao diện ghi “Không giới hạn”, không chặn |
| A10 | Cửa sổ `soNgay` đổi | `ton_theo_ngay` trả đúng bộ ngày mới; dịch vụ **không** trả ngày ngoài cửa sổ |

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
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getChiTietPhong` (thêm `khu`, `dichVu`, `ton_theo_ngay`) |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` - `SELECT_CONG_KHAI` (thêm `k.khu_ma`, `k.khu_ten`), `getDichVuTheoKhu(khuMa)`, `getAnhDichVuTheoKhu(dvksMaList)`; `backend/src/models/shared/tonDichVuModel.js` — `getTheoKhoang(dvksMaList, tuNgay, denNgay)` |
| Util thuần | `backend/src/shared/utils/tonDichVu.js` — `buildTonTheoNgay`, `gomTonTheoDichVu` (+ `tonDichVu.test.js`) |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` (không đổi) |
| Frontend | `frontend/src/components/khachhang/ChonDichVu.jsx` (thẻ + chip ngày), `ChiTietDichVuModal.jsx` (popup chi tiết + tồn 7 ngày), `KhoiDatPhong.jsx`, `frontend/src/pages/khachhang/ChiTietPhong.jsx`, `frontend/src/hooks/useChiTietPhongCongKhai.js` (không đổi) |
| Liên quan | `UC-KS-DICHVUKS-01` §4 (bắt buộc giờ + giá khi tạo, trần suất/ngày `>= 1`), `UC-KH-DATPHONG-02` (§5 công thức tồn) |

## §10. Tiêu chí nghiệm thu

- [ ] Given phòng công khai, When gọi chi tiết, Then response có `khu.khu_ma`/`khu.khu_ten` đúng khu của tầng chứa phòng.
- [ ] Given khu `KHU0000002` (chưa gắn dịch vụ), Then `dichVu = []` và giao diện hiện “Khu này chưa cập nhật dịch vụ.”, không tràn ngang ở 320px.
- [ ] Given dịch vụ chưa có mốc giá, Then `gia = null` và thẻ hiện “Chưa có giá” (không hiện `0 đ`).
- [ ] Given dịch vụ có 2 mốc giá (một quá khứ, một tương lai), Then `gia` là mốc quá khứ gần nhất, không lấy mốc tương lai.
- [ ] Given dịch vụ gắn 2 khu, Then phòng thuộc mỗi khu đều thấy dịch vụ đó.
- [ ] Given màn hình 320 / 768 / 1440 / 2560px, Then lưới thẻ 1 → 2 → 3 cột, ảnh `loading="lazy"` + `object-contain`, không cuộn ngang.
- [ ] Given đang tải, Then trang hiện skeleton chi tiết cũ; lỗi mạng hiện trạng thái lỗi + nút thử lại.
- [ ] Thẻ dịch vụ có dải **chip ngày** + ô số suất theo ngày (thuộc `UC-KH-DATPHONG-01/02`); chip
  `disabled` khi `gia = null`.
- [ ] Given dịch vụ `DVS0000002` trần 200 và **không** có dòng `dichvutonngay`, When gọi chi tiết với
  `soNgay=14`, Then `dichVu[0].ton_theo_ngay` có **đúng 14** phần tử, mỗi phần tử `toi_da = 200`,
  `da_dung = 0`, `con_lai = 200`, `ngay` trùng khít `lichGia[].ngay`.
- [ ] Given có dòng `(DVS0000002, ngày mai, 0)`, Then phần tử ngày mai có `con_lai = 0`,
  `da_dung = 200`; các ngày khác vẫn `con_lai = 200`.
- [ ] Given đổi `soNgay` 14 → 7, Then `ton_theo_ngay` còn 7 phần tử, không lọt ngày ngoài cửa sổ.
- [ ] Given gọi chi tiết phòng 1 lần, Then **không** phát sinh truy vấn `dichvutonngay` theo từng dịch vụ
  (một truy vấn duy nhất, kiểm bằng log `db.query`).
- [x] Bấm tên dịch vụ mở popup hiện đủ trường của dòng `dichVu` (ảnh, mô tả, giờ, trần suất/ngày, khu,
  giá, **tồn 7 ngày tới**), không gọi thêm API (`UC-KH-DATPHONG-01` §5).
- [x] Given dịch vụ có **nhiều ảnh** (`anh_list` 4 phần tử, ảnh chính đứng đầu), Then popup hiện khung lớn
  `object-contain` (518×324) + dải **4 ảnh nhỏ** (94×62, `object-contain`), bộ đếm `1 / 4`; bấm ảnh nhỏ
  thứ 2 ⇒ bộ đếm `2 / 4` và ảnh lớn đổi đúng tệp; phím `←` về lại `1 / 4`; dịch vụ chỉ có 1 ảnh thì
  `anh_list` có 1 phần tử, dải ảnh nhỏ và nút ◀ ▶ ẩn (kiểm 16/12/2026 trên `P0000140`).
- [ ] Given phòng đang **vô hiệu ở mọi khung giờ** (`TTP04`, `UC-KS-VOHIEU-01`), Then `GET /api/cong-khai/phong/:phongMa`
  trả `404` (`VH-03`, `VH-10`); mở lại thì trang chi tiết đọc được như trước.
- [ ] Given một phòng vật lý của nhóm bị vô hiệu, Then `lichGia[].mucGia[].con_lai` giảm đúng 1 so với
  trước khi vô hiệu (trần kẹp theo số phòng **mở bán** — `VH-05`), các khung/ngày khác không đổi.
- [ ] Given khách sạn **vô hiệu một khung giờ** của phòng/đại diện nhóm, Then chỉ ô của đúng khung giờ đó
  có `con_lai = 0`, các khung giờ khác giữ nguyên; trang vẫn trả `200` (`VH-09`, `VH-11`).
- [ ] Given **mọi** phòng vật lý của nhóm vô hiệu nhưng phòng đại diện chưa vô hiệu, Then mọi ô `con_lai = 0`
  và giao diện ghi “Hết”, **không** `404`, **không** báo lỗi cấu hình (`VH-05`).
- [ ] `npm test`, eslint, `npm run build` qua.

## §11. Chênh lệch với code hiện tại

- Trước UC này, `GET /api/cong-khai/phong/:phongMa` **không** trả khu và không trả dịch vụ; trang chi tiết không có khối dịch vụ.
- Dữ liệu dev hiện tại (15/12/2026): `KHU0000001` có `DVS0000001` “Buffet sáng” 250.000 đ (ảnh chính có),
  `KHU0000002` có `DVS0000002` “Buffet sáng” 250.000 đ — nên mỗi phòng công khai thấy đúng **1 thẻ dịch vụ
  có giá**; trạng thái rỗng (A1) chỉ gặp khi khu chưa gắn dịch vụ.
- Bảng giá dịch vụ chưa có cột **đơn vị tính** (lượt/người/giờ) nên giao diện chỉ hiện số tiền, không gắn hậu tố.
- **Tồn theo dịch vụ + ngày**, không theo khu: một dịch vụ phục vụ nhiều khu dùng chung một pool suất.
- **Chưa có API ghi/giữ chỗ**: `ton_theo_ngay` chỉ để hiển thị và chặn ở giao diện; hai khách cùng thấy
  “còn 1” vẫn cùng chọn được. Chặn cứng phải chờ luồng đặt phòng (`UC-KH-DATPHONG-02` §11).
- Chưa có API đặt phòng: khối chọn dịch vụ (`UC-KH-DATPHONG-01`) chỉ tính tiền tại trình duyệt, không lưu
  lựa chọn của khách và không trừ lượt phục vụ.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 15/12/2026: dữ liệu dịch vụ chỉ trả ở **trang chi tiết phòng**; dịch vụ
  thiếu giá hiện “Chưa có giá”; chặn tạo dịch vụ thiếu giờ/giá ở `UC-KS-DICHVUKS-01`; không cần tạo dữ
  liệu kiểm thử.
- Cập nhật 15/12/2026: giao diện **không còn là khối chỉ-xem** — dịch vụ chọn được (checkbox + số lượng)
  và cộng vào tạm tính theo `UC-KH-DATPHONG-01`.
- Cần chốt sau (không chặn): đơn vị tính của giá dịch vụ; có thêm nhãn “Có dịch vụ” ở danh sách phòng không.
- Đã chốt 15/12/2026: `soluot_toi_da` là **trần suất mỗi ngày** và response trả thêm `ton_theo_ngay`
  (một truy vấn cho cả khu); chặn theo tồn ở giao diện thuộc `UC-KH-DATPHONG-02`, chưa có API giữ chỗ.
