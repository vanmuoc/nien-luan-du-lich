# UC-KS-PHONG-02 — Khách sạn quản lý tất cả phòng theo cây Khu → Tầng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-02` |
| Actor | `khachsan` |
| API | `GET /api/phong/thong-ke-khu` (số đếm theo khu/tầng), `GET /api/phong/page?khuMa&tangStt&dmpMa&q&page&pageSize` (danh sách), `POST /api/phong/bulk-gia`, `POST /api/phong/bulk-tien-nghi` |
| Màn hình | `/hotel/quan-ly-tat-ca-phong` — route lazy `QuanLyTatCaPhong` |
| Quy tắc liên quan | `BE-AUTH-10`, `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn duyệt toàn bộ phòng của mình theo **cây Khu → Tầng** ở cột trái và xem danh sách phòng của phạm vi đang chọn ở cột phải, kèm tick chọn phòng đại diện/độc lập để sửa bảng giá và tiện nghi hàng loạt.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Khách sạn có ít nhất một khu; khu/tầng/phòng thuộc đúng `ks_ma`.
- Bảng `phong`, `tang`, `khu`, `chi_tiet_tt_duyet_phong` đã có dữ liệu; **không đổi schema, không migration**.

## §3. Hậu điều kiện

- Cột trái là cây **Khu → Tầng**: mỗi khu hiện tên + tổng số phòng; khu đang chọn mở danh sách tầng, mỗi tầng hiện số phòng và số phòng **chờ duyệt**; có mục **Tất cả phòng** và **Tất cả tầng**.
- Số đếm lấy từ `GET /phong/thong-ke-khu`, tính theo **trạng thái duyệt hiệu lực**: phòng vật lý kế thừa trạng thái phòng đại diện cùng `nhom_phong_ma`.
- Cột phải chỉ tải danh sách của khu/tầng đang chọn, **phân trang phía server** (mặc định 20, tối đa 100), tìm theo tên qua `q`, lọc theo hạng phòng qua `dmpMa`.
- Danh sách vẫn hiện **cả phòng vật lý** (có ổ khóa, không tick được) để người dùng thấy đủ phòng của nhóm; chỉ phòng đại diện hoặc phòng độc lập được tick.
- Chỉ coi là **phòng vật lý** khi nhóm thực sự có phòng đại diện; nhóm còn `nhom_phong_ma` nhưng không có đại diện (dữ liệu cũ) hiển thị như **phòng độc lập**, tick được.
- Khi trang hiện tại có phòng vật lý mà đại diện không nằm trong trang (do phân trang hoặc khác tầng), **ghim thẻ đại diện** ở đầu nhóm, ghi rõ "Đại diện ở Tầng X" và vẫn tick/sửa được; tiêu đề nhóm ghi `số phòng đang hiển thị (gồm thẻ đại diện ghim)/tổng số phòng của nhóm`.
- Đổi khu/tầng/hạng phòng/từ khoá ⇒ xoá lựa chọn đang tick và về trang 1 (`FE-PAG-05`).
- Tick chọn rồi sửa hàng loạt: `POST /phong/bulk-gia` và `POST /phong/bulk-tien-nghi`; thành công thì tải lại danh sách + số đếm khu/tầng.
- Dưới `lg` (1024px): cây Khu → Tầng gập trong nút **Khu & Tầng** phía trên danh sách; mở/đóng bằng nút, không có cuộn ngang.
- Bộ lọc hạng phòng + tìm kiếm xếp dọc dưới `xl` (1280px), xếp ngang từ `xl`; ô tìm kiếm luôn co giãn hết hàng, không có trần px.
- Lưới thẻ phòng: 1 cột (< 640px, và 1024–1279px do panel phải hẹp), 2 cột (640–1023px, 1280–1535px), 3 cột (1536–1919px), 4 cột (1920–2559px), 5 cột (≥ 2560px) — ultrawide tăng số cột, không tăng cỡ chữ.

## §4. Dữ liệu vào

`GET /api/phong/thong-ke-khu`: không có tham số; `ks_ma` lấy từ token.

`GET /api/phong/page`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `khuMa` | chuỗi | Không | ≤ 10 ký tự, khu thuộc khách sạn đang đăng nhập |
| `tangStt` | chuỗi | Không | ≤ 10 ký tự, tầng thuộc khách sạn đang đăng nhập |
| `dmpMa` | chuỗi | Không | ≤ 10 ký tự |
| `q` | chuỗi | Không | trim, ≤ 50 ký tự, tìm theo `phong_ten` |
| `page` / `pageSize` | số | Không | mặc định 1 / 20; `pageSize` kẹp ≤ 100 (`API-07`) |

`POST /api/phong/bulk-gia`, `POST /api/phong/bulk-tien-nghi`: giữ nguyên hợp đồng hiện có (`bulkUpdateGia`, `bulkUpdateTienNghi`); phòng vật lý được quy về phòng đại diện của nhóm.

## §5. Dữ liệu ra

```json
{
  "data": [
    {
      "khuMa": "K0000001",
      "khuTen": "Khu A",
      "tangStt": "TANG000016",
      "tangTen": "01",
      "thuTu": 1,
      "tong": 20,
      "choDuyet": 0,
      "daDuyet": 7
    }
  ]
}
```

Danh sách phòng dùng lại hợp đồng `paginated` của `GET /phong/page` (`data` + `meta`), mỗi dòng có `phong_ma`, `phong_ten`, `is_dai_dien`, `nhom_phong_ma`, `dai_dien_ma` (mã phòng đại diện; `null` nếu phòng độc lập hoặc nhóm mất đại diện), `dai_dien_ten` (tên phòng đại diện), `dai_dien_tang_stt`, `dai_dien_tang_ten` (tầng của đại diện), `so_phong_con`, `khu_ma`, `khu_ten`, `tang_stt`, `tang_ten`, `dmp_ten`, `ttdp_ma`, `ttdp_ten`.

## §6. Luồng chính

1. Vào `/hotel/quan-ly-tat-ca-phong`: tải song song danh sách khu, hạng phòng và số đếm khu/tầng.
2. Tự chọn khu đầu tiên và tầng đầu tiên của khu đó; tải `GET /phong/page?khuMa&tangStt&page&pageSize`.
3. Cột phải hiện tiêu đề phạm vi (`Tầng <ten>` / `<Khu> · tất cả tầng` / `Tất cả phòng`) + 3 chip **tổng / chờ duyệt / đã duyệt** của phạm vi và số phòng đang hiển thị.
   - Nhóm có đại diện ngoài trang: ghim thêm thẻ đại diện ở đầu nhóm, ghi "Đại diện ở Tầng X"; thẻ đại diện không nằm trong số phân trang nhưng tick được.
   - Nhóm không còn đại diện: không gom nhóm, hiển thị như phòng độc lập.
4. Bấm một khu ở cột trái: mở danh sách tầng của khu, tự chọn tầng đầu tiên, tải lại danh sách.
5. Bấm một tầng: tải danh sách phòng của tầng; bấm **Tất cả tầng** để xem cả khu; bấm **Tất cả phòng** để bỏ lọc khu/tầng.
6. Gõ từ khoá (debounce 300ms) hoặc chọn hạng phòng: về trang 1, danh sách chỉ còn phòng khớp.
7. Tick phòng đại diện/độc lập: thanh sửa hàng loạt hiện số phòng đã chọn + nút **Bảng giá**, **Tiện nghi**.
8. Sửa hàng loạt thành công: toast, bỏ tick, tải lại danh sách + số đếm khu/tầng.
9. Bấm **Chi tiết** trên thẻ phòng: mở `/hotel/khu-tang/tang/:tangStt?phong=<mã>`.
10. Đổi trang/kích thước trang: giữ nguyên khu/tầng/hạng phòng/từ khoá.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có khu | Cột trái hiện "Khách sạn chưa có khu nào."; cột phải rỗng |
| A2 | Khu chưa có tầng | Cây hiện "Khu chưa có tầng."; **Tất cả tầng** vẫn chọn được |
| A3 | Tầng chưa có phòng | Cột phải hiện "Khu/tầng này chưa có phòng nào." |
| A4 | Bộ lọc không khớp | Hiện "Không tìm thấy phòng nào phù hợp." + nút **Bỏ lọc** |
| A5 | Màn hình < 1024px | Cây gập trong nút **Khu & Tầng**, mở/đóng bằng nút, chọn xong vẫn xem được danh sách |
| A6 | Số đếm khu/tầng lỗi | Danh sách vẫn dùng được; hiện dải cảnh báo số đếm chưa tải được |
| A7 | Phòng vật lý trong trang | Hiện thẻ có ổ khóa, không tick, ghi rõ thuộc phòng đại diện nào; nếu đại diện ngoài trang thì ghim thêm thẻ đại diện kèm tầng của đại diện |
| A9 | Nhóm còn `nhom_phong_ma` nhưng không có phòng đại diện | Coi là phòng độc lập: tick được, không có ổ khóa/nhãn "Thuộc" |
| A8 | Sửa hàng loạt thất bại | Giữ nguyên lựa chọn, hiện lỗi từ API, không tải lại danh sách |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `khuMa`/`tangStt` > 10 ký tự, `q` > 50 ký tự, `pageSize` sai | theo `validatePageQuery` |
| E2 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E3 | 500 | `INTERNAL_ERROR` | Lỗi DB khi đếm/tải danh sách | Cột phải hiện lỗi; số đếm hiện cảnh báo |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Model | `backend/src/models/khachsan/phongModel.js` (`countByKhuTang`, `getPage`) |
| Service | `backend/src/services/khachsan/phongService.js` (`getTreeStats`, `getPage`) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`getTreeStats`, `getPage`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`GET /phong/thong-ke-khu` khai báo trước `/:id`) |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`getTreeStats`) |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js` |
| FE Component | `frontend/src/components/hotel/phong/KhuTangSidebar.jsx` (mới), `PhongScopeHeader.jsx` (mới — tiêu đề phạm vi + chip đếm + bộ lọc), `PhongGrid.jsx` (mới), `PhongCard.jsx` (mới), `PhongBulkBar.jsx` (mới — thanh sửa hàng loạt), `phongText.js` (mới — nhãn tầng) |
| FE Page | `frontend/src/pages/hotel/QuanLyTatCaPhong.jsx` |
| FE Route | `frontend/src/routes/HotelRoutes.jsx` (`quan-ly-tat-ca-phong`, đã lazy + Suspense) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đăng nhập khách sạn, When mở trang, Then cột trái hiện đủ khu + số phòng, tự chọn khu/tầng đầu tiên, danh sách phân trang server.
- [ ] Given khu có nhiều tầng, When bấm một tầng, Then danh sách chỉ còn phòng của tầng đó, tầng được tô `bg-blue-50`, số chờ duyệt hiện đúng.
- [ ] Given bấm **Tất cả phòng**, Then bỏ lọc khu/tầng và danh sách trở về toàn khách sạn.
- [ ] Given đổi khu/tầng/hạng phòng/từ khoá, Then lựa chọn tick bị xoá và về trang 1.
- [ ] Given phòng vật lý trong trang, Then thẻ có ổ khóa, không tick được, có nhãn thuộc phòng đại diện.
- [ ] Given đại diện của nhóm không nằm trong trang hiện tại, Then thẻ đại diện được ghim kèm nhãn **Đại diện ở Tầng X**, tick được; tiêu đề nhóm ghi `số phòng đang hiển thị/tổng số phòng`.
- [ ] Given nhóm không có phòng đại diện, Then phòng hiển thị như phòng độc lập, tick được và không có nhãn "Thuộc".
- [ ] Given tick nhiều phòng đại diện, When sửa bảng giá/tiện nghi hàng loạt, Then toast thành công, bỏ tick, danh sách + số đếm tải lại.
- [ ] Given xem ở 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang; dưới 1024px cây gập trong nút **Khu & Tầng**.
- [ ] Given role `admin` gọi `GET /phong/thong-ke-khu`, Then `403`.
- [ ] Không đổi schema, không thêm thư viện; `npm test`, eslint, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây trang dùng 3 dropdown Khu/Tầng/Hạng phòng + lưới chung; nay thay bằng cây Khu → Tầng ở cột trái, giữ nguyên danh sách thẻ và tick chọn.
- Trước đây mỗi lần đổi trang không có số đếm theo khu/tầng; nay thêm `GET /phong/thong-ke-khu` đếm một lần cho cả khách sạn, tính theo trạng thái hiệu lực (phòng vật lý kế thừa đại diện).
- Trước đây phần lớn JSX nằm trong page; nay tách `KhuTangSidebar`, `PhongGrid`, `PhongCard` để page chỉ điều phối.
- Trước đây `PhongGrid` gom nhóm theo trang nên nhóm thiếu đại diện trong trang bị vẽ như phòng vật lý có ổ khóa; nay API trả `dai_dien_ma`/`dai_dien_tang_*`, `PhongGrid` ghim đại diện ngoài trang và chỉ gom nhóm khi nhóm thực sự có đại diện.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: dùng sidebar Khu → Tầng (không accordion toàn bộ khu); vẫn hiện phòng vật lý với ổ khóa; tự chọn khu/tầng đầu tiên; số đếm là toàn bộ phòng của khu/tầng.
- Đã chốt 13/12/2026: seed Vinpearl đổi thành **6 hạng tạo hàng loạt (phòng độc lập) + 1 hạng nhóm demo** (1 đại diện + tối đa 3 phòng con cùng tầng); nhóm không có đại diện được coi là phòng độc lập; đại diện ngoài trang được ghim thẻ kèm tầng.
- Cần chốt sau (không chặn): có thêm ảnh thumbnail phòng trong thẻ không (tăng payload); có lưu khu/tầng đang chọn vào URL để chia sẻ link không.
