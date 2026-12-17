# UC-KS-KHUTANG-01 — Số phòng theo trạng thái trên card tầng và sidebar khu

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-KHUTANG-01` |
| Actor | `khachsan` |
| API | `GET /api/phong/thong-ke-khu` (mở rộng, không thêm route) |
| Màn hình | `/hotel/khu-tang` |
| Quy tắc liên quan | `FE-PG-03`, `FE-HK-02`, `FE-RSP-01..18`, `FE-PAG-17`, `DATA-01`, `UC-05` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn thấy ngay trên trang **Khu & Tầng** mỗi khu, mỗi tầng có bao nhiêu phòng và
số phòng đó đang ở trạng thái duyệt nào, để quyết định mở tầng nào xử lý trước mà
không phải vào từng tầng đếm thủ công.

## §2. Tiền điều kiện

- Đã đăng nhập actor `khachsan`; token hợp lệ, `ks_ma` lấy từ token (`getHotelId`).
- Người dùng có quyền xem danh sách khu/tầng của khách sạn mình (`hotelOnly`).
- Dữ liệu `khu`/`tang` có thể rỗng (khách sạn mới) — trang vẫn phải render.

## §3. Hậu điều kiện

- Không ghi dữ liệu: đây là màn hình đọc (`GET`), không phát sinh dòng mới.
- Trang hiển thị đúng số phòng theo 4 trạng thái cho từng khu và từng tầng.
- Bất biến số liệu: với mọi tầng,
  `tong = chuaGui + choDuyet + daDuyet + dinhChi`.
- Số đếm của khu bằng tổng số đếm của **toàn bộ tầng thuộc khu**, không phụ thuộc
  trang phân trang khu/tầng đang xem.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `Authorization` | header | Có | `Bearer <JWT>` của actor `khachsan` |
| `ksMa` | chuỗi | Có (ngầm) | Lấy từ token, **không** nhận từ query/body |

Không có tham số lọc: endpoint trả toàn bộ tầng của khách sạn trong một lần gọi.

## §5. Dữ liệu ra

`GET /api/phong/thong-ke-khu` — mỗi phần tử là **một tầng**:

```json
{
  "data": [
    {
      "khuMa": "KHU0000001",
      "khuTen": "Khu A",
      "tangStt": "TANG000001",
      "tangTen": "A01",
      "thuTu": 0,
      "tong": 8,
      "chuaGui": 0,
      "choDuyet": 0,
      "daDuyet": 8,
      "dinhChi": 0
    }
  ],
  "message": "Thành công"
}
```

Quy ước đếm:

- Đơn vị: **phòng vật lý** (mỗi dòng bảng `phong` là 1), khớp danh sách ở trang tầng.
- Trạng thái là **trạng thái hiệu lực**: phòng con (`is_dai_dien = FALSE`) kế thừa
  trạng thái của phòng đại diện cùng `nhom_phong_ma` (`EFFECTIVE_STATUS_JOIN`).
- Phòng **chưa có dòng** trong `chi_tiet_tt_duyet_phong` (`ttdp_ma IS NULL`) được tính
  vào `chuaGui` cùng `TTDP01`.

## §6. Luồng chính

1. Người dùng mở `/hotel/khu-tang`.
2. FE tải song song: `GET /api/khu/page`, `GET /api/phong/thong-ke-khu`
   (và `GET /api/tang/page` khi đã chọn khu).
3. FE dựng `theoTang[tang_stt]` từ dữ liệu thống kê và `theoKhu[khu_ma]` bằng cách
   cộng dồn toàn bộ tầng của khu.
4. Sidebar khu hiện `x tầng · y phòng` + 4 số trạng thái có chấm màu.
5. Card mỗi tầng hiện `y phòng` + lưới 2×2 bốn ô trạng thái; tầng không có phòng hiện
   **"Chưa có phòng"**.
6. Bấm card tầng vẫn điều hướng `/hotel/khu-tang/tang/:tangStt` như trước (chip không
   bấm được, không đổi hợp đồng trang tầng).
7. Sau khi thêm/xoá tầng thành công, FE tải lại danh sách khu/tầng **và** thống kê.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có khu/tầng nào | Danh sách rỗng; không gọi được thống kê theo khu ⇒ hiện empty state sẵn có |
| A2 | Tầng chưa có phòng | Card hiện "Chưa có phòng", sidebar khu vẫn cộng phần còn lại |
| A3 | Khu không có tầng nào | Sidebar hiện `0 tầng · 0 phòng` và "Chưa có phòng" |
| A4 | Đang tải thống kê | Chip skeleton, dòng tổng hiện `—`; CRUD khu/tầng vẫn bấm được |
| A5 | Tải thống kê lỗi | Chip hiện `—` + banner vàng "Không tải được số phòng theo trạng thái" kèm nút **Thử lại**; CRUD không bị chặn |
| A6 | Phòng chưa có dòng trạng thái | Tính vào **Chưa gửi** để tổng 4 nhóm luôn bằng `tong` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai token | "Chưa đăng nhập" |
| E2 | 403 | `FORBIDDEN` | Token không phải actor `khachsan` | "Không có quyền truy cập" |
| E3 | 500 | `INTERNAL_ERROR` | Lỗi truy vấn | "Đã có lỗi xảy ra, vui lòng thử lại" |

FE xử lý E1–E3 theo A5: không chặn trang, chỉ báo lỗi ở khu vực số đếm.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/phongRoutes.js` — `GET /thong-ke-khu` |
| Controller | `backend/src/controllers/khachsan/phongController.js` — `getTreeStats` |
| Service | `backend/src/services/khachsan/phongService.js` — `getTreeStats` |
| Model | `backend/src/models/khachsan/phongModel.js` — `countByKhuTang` (`EFFECTIVE_STATUS_JOIN`) |
| Validator | Không có (không nhận tham số) |
| Frontend service | `frontend/src/services/khachsan/phongService.js` — `getTreeStats` |
| Frontend page | `frontend/src/pages/hotel/KhuTangCRUD.jsx` |
| Frontend component | `frontend/src/components/hotel/khu/StatusCountBadges.jsx` |

Phụ thuộc: `GET /api/khu/page` (`khu.ks_ma = ksMa`) và `GET /api/tang/page?khuMa=`.

## §10. Tiêu chí nghiệm thu

- [ ] `GET /api/phong/thong-ke-khu` trả đủ 9 trường trên cho mỗi tầng, kể cả tầng 0 phòng.
- [ ] Với mọi tầng: `tong = chuaGui + choDuyet + daDuyet + dinhChi` (dữ liệu thật KS0000001: A01 = 8 đã duyệt; A02 = 21 chưa gửi).
- [ ] Trường `tong`, `choDuyet`, `daDuyet` giữ nguyên giá trị cũ ⇒ trang `/hotel/quan-ly-tat-ca-phong` không đổi hành vi.
- [ ] Sidebar khu hiện `x tầng · y phòng` + 4 số trạng thái; card tầng hiện `y phòng` + 4 ô trạng thái.
- [ ] Tầng/khu 0 phòng hiện "Chưa có phòng", không vẽ 4 số 0.
- [ ] Đang tải: skeleton, không nhảy layout. Lỗi: `—` + banner Thử lại, CRUD vẫn dùng được.
- [ ] Thêm/xoá tầng xong số đếm tự cập nhật.
- [ ] Bấm card tầng vẫn mở `/hotel/khu-tang/tang/:tangStt`; chip không có hành vi bấm.
- [ ] Không cuộn ngang ở 320/375/768/1024/1440/1920/2560 px; grid card `1 → 2 → 3 → 4 → 5`.
- [ ] `npm test` backend xanh, `eslint` file FE đã sửa exit 0, `npm run build` thành công.

## §11. Chênh lệch với code hiện tại

- Trước UC này, card tầng chỉ có tên + "Xem phòng", sidebar khu chỉ có `so_tang`;
  trang không gọi API thống kê phòng nào.
- `countByKhuTang` trước đây chỉ trả `tong`, `cho_duyet`, `da_duyet`; phòng không có
  dòng trạng thái không rơi vào bucket nào ⇒ không thể cộng ra `tong`.
- Không đổi cấu trúc CSDL, không thêm route, không thêm thư viện.

## §12. Câu hỏi mở

- Không có. Đã chốt 17/12/2026: đếm **phòng vật lý**; hiện **đủ 4 trạng thái**;
  chip **chỉ hiển thị** (không lọc); trình bày bằng **chip đếm**.
