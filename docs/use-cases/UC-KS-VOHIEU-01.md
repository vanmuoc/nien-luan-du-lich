# UC-KS-VOHIEU-01 — Vô hiệu và mở lại phòng từ màn tra cứu

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-VOHIEU-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `POST /api/ton-phong-ks/vo-hieu`, `POST /api/ton-phong-ks/mo-lai` |
| Màn hình | `/hotel/tra-cuu-phong` → chế độ **Lưới phòng** → bấm một ô → panel **Chi tiết ô phòng** |
| Quy tắc liên quan | `VH-01..VH-12` (§7.16 `docs/YEU_CAU_KY_THUAT.md`), `TON-13`, `TON-19`, `BE-AUTH-10`, `BE-VD-01..05`, `BE-SV-04`, `FE-RSP-01..18`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn **ngừng bán** một phòng, **cả nhóm phòng**, hoặc **riêng một khung giờ** của phòng
ngay từ hôm nay mà không phải xoá phòng, và **mở lại** khi muốn bán tiếp. Khách không còn
thấy/đặt được đúng phạm vi đang vô hiệu; các khung giờ còn lại của phòng vẫn bán bình thường.

## §2. Tiền điều kiện

- Người dùng đã đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ body.
- Phòng gửi lên thuộc khách sạn của token (phòng đại diện **hoặc** phòng vật lý).
- `kg_ma` (nếu gửi) phải là khung giờ **của cùng khách sạn** — không thuộc ⇒ `404`.
- Khách sạn đã cấu hình **ít nhất một** khung giờ (`phong_khung_gio`) — mỗi khung giờ cần một
  dòng chi tiết trạng thái, xem `VH-01`, `VH-09`.
- Có sẵn mã `TTP04 "Vô Hiệu"` trong `trang_thai_phong` (migration dữ liệu `049_trang_thai_vo_hieu.sql`).
- Không còn đơn/giữ chỗ **từ hôm nay** của phạm vi sắp vô hiệu: vô hiệu một khung giờ chỉ xét đơn
  của khung giờ đó; vô hiệu cả phòng xét mọi khung giờ (`VH-04`, `VH-12`).

## §3. Hậu điều kiện

- **Vô hiệu cả phòng**: có đúng một dòng `chi_tiet_tt_phong` mã `TTP04` cho **mỗi khung giờ** của
  khách sạn trên **chính phòng được gọi**, hiệu lực `[hôm nay, 9999-12-31]`.
- **Vô hiệu một khung giờ** (`VH-09`): chỉ **một** dòng cho đúng cặp (phòng, khung giờ) đó.
- “Cả phòng đang vô hiệu” **suy ra bằng đếm** (mọi khung giờ đều có dòng) — không thêm mã trạng
  thái, không migration (`VH-10`).
- Vô hiệu **phòng đại diện** ⇒ mọi phòng con cùng `nhom_phong_ma` **kế thừa theo đúng khung giờ**
  (không ghi dòng cho phòng con — `VH-11`).
- Vô hiệu **phòng vật lý** ⇒ chỉ phòng đó không đặt được ở phạm vi đã chọn; các phòng khác của
  nhóm vẫn bán.
- **Mở lại**: xoá dòng `TTP04` của **đúng phòng** đang gọi (và **đúng khung giờ** nếu có).
  Không đụng dòng của phòng khác.
- Lưới tra cứu, panel chi tiết, trang khách, luồng tạo đơn và bước gán phòng vật lý đổi theo ngay
  (không cache).
- Không đổi cấu trúc CSDL, không thêm bảng/cột.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong_ma` | chuỗi ≤ 10 ký tự `[A-Za-z0-9_]` | Có | Phòng thuộc khách sạn của token; phòng đại diện hoặc phòng vật lý |
| `kg_ma` | chuỗi ≤ 10 ký tự `[A-Za-z0-9_]` | Không | Khung giờ thuộc cùng khách sạn. Có ⇒ chỉ đổi đúng khung giờ đó; thiếu ⇒ đổi **cả phòng** |

Kiểm bằng `validatePhongVohieuBody` (validator thuần, không thêm thư viện — `BE-VL-05`).

## §5. Dữ liệu ra

```json
{
  "data": {
    "phong_ma": "P0000012",
    "phong_ten": "Phòng 105",
    "la_dai_dien": false,
    "kg_ma": "KG02",
    "kg_ten": "Buổi chiều",
    "vo_hieu": true,
    "ca_phong": false,
    "so_phong_anh_huong": 1,
    "so_khung_gio_anh_huong": 1
  },
  "message": "Đã vô hiệu khung giờ Buổi chiều của phòng 105"
}
```

- `kg_ma`/`kg_ten` = `null` khi thao tác trên **cả phòng**.
- `ca_phong` = `true` khi sau thao tác **mọi** khung giờ của phòng đều vô hiệu (`VH-10`).
- `so_phong_anh_huong` = số phòng vật lý bị ảnh hưởng (đại diện ⇒ số phòng con; phòng vật lý ⇒ 1);
  `so_khung_gio_anh_huong` = 1 khi vô hiệu một khung giờ, bằng số khung giờ của khách sạn khi vô
  hiệu cả phòng.
- `vo_hieu` = `true` khi vô hiệu, `false` khi mở lại. Gọi lại đúng phạm vi đã ở trạng thái đích ⇒
  `200`, message “Khung giờ … đang ở trạng thái vô hiệu” / “Phòng đang ở trạng thái vô hiệu” /
  “Phòng đang bán bình thường” (**idempotent**).

## §6. Luồng chính

1. Khách sạn mở `/hotel/tra-cuu-phong`, bấm một ô của phòng muốn ngừng bán.
2. Panel chi tiết hiện khối **Bán phòng**: **Vô hiệu khung giờ này**, **Vô hiệu cả phòng**
   (và **Vô hiệu cả nhóm** khi ô là phòng con).
3. Bấm nút ⇒ hộp thoại xác nhận (`useConfirm`, nêu rõ phạm vi) ⇒ `POST /api/ton-phong-ks/vo-hieu`
   với `{ phong_ma }` (cả phòng) hoặc `{ phong_ma, kg_ma }` (một khung giờ).
4. BE quét đơn quá hạn (`quetDonQuaHan`) → khoá dòng phòng (`FOR UPDATE`) → kiểm đơn từ hôm nay
   (đúng khung giờ khi vô hiệu lẻ) → đọc khung giờ → ghi `TTP04` trong **một** transaction.
5. FE hiện toast theo `message`, làm mới lưới và panel. Ô vừa vô hiệu chuyển `VO_HIEU`
   (“Vô hiệu”); các ô khác của phòng vẫn `TRONG`. Đầu trang có cảnh báo cam **chỉ khi** mọi khung
   giờ của nhóm đều hết phòng mở bán.
6. Bấm **Mở lại khung giờ này** / **Mở lại cả phòng** (hoặc bản “(nhóm)”) ⇒
   `POST /api/ton-phong-ks/mo-lai` cùng body ⇒ xoá dòng `TTP04` tương ứng ⇒ ô trở lại bán bình
   thường.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Phạm vi đã ở trạng thái đích (đã vô hiệu / đang bán) | `200`, không ghi gì, message idempotent |
| A2 | Vô hiệu cả phòng đại diện | Ghi trên đại diện, mọi khung giờ; mọi phòng con kế thừa ⇒ khách không thấy nhóm |
| A3 | Vô hiệu một khung giờ của phòng đại diện | Chỉ khung giờ đó nghỉ với cả nhóm; các khung giờ khác vẫn bán (`VH-11`) |
| A4 | Vô hiệu phòng vật lý (một khung giờ hoặc cả phòng) | Chỉ phòng đó nghỉ ở phạm vi đã chọn; khách thấy `con_lai` giảm đúng |
| A5 | Mở lại phòng con khi phòng đại diện đang vô hiệu | `409` — phải mở lại phòng đại diện trước (`VH-06`) |
| A6 | Mở lại **một khung giờ** của phòng con khi đại diện chỉ vô hiệu **khung giờ đó** | `409` với message nêu đúng khung giờ (`VH-06`) |
| A7 | Mở lại phòng đại diện | Chỉ mở nhóm; phòng con đang vô hiệu **riêng** vẫn ở trạng thái vô hiệu (`VH-06`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu/sai `phong_ma` hoặc sai `kg_ma` | `Bắt buộc nhập` / `Mã không hợp lệ (tối đa 10 ký tự chữ, số, dấu _)` |
| E2 | 404 | `NOT_FOUND` | Phòng không thuộc khách sạn của token | `Không tìm thấy phòng` |
| E3 | 404 | `NOT_FOUND` | `kg_ma` không thuộc khách sạn của token | `Không tìm thấy khung giờ` |
| E4 | 409 | `CONFLICT` | Còn đơn/giữ chỗ từ hôm nay của phạm vi sắp vô hiệu | `Chưa vô hiệu được vì còn đơn từ hôm nay: 20/12/2026 · Buổi sáng · HDKS00000123. Huỷ hoặc trả các đơn này trước.` |
| E5 | 409 | `CONFLICT` | Mở lại phòng con khi phòng đại diện đang vô hiệu | `Phòng đại diện của nhóm đang vô hiệu — mở lại phòng đại diện trước rồi mới mở phòng này` (vô hiệu lẻ: `… đang vô hiệu khung giờ Buổi sáng — mở lại ở phòng đại diện trước …`) |
| E6 | 422 | `VALIDATION_ERROR` | Khách sạn chưa cấu hình khung giờ | `Khách sạn chưa cấu hình khung giờ nên chưa vô hiệu phòng được` |
| E7 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Chưa đăng nhập / không phải role `hotel` | theo `middlewares/auth` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/tonPhongKSRoutes.js` (2 route `POST`) |
| Controller | `backend/src/controllers/khachsan/phongVohieuController.js` |
| Service | `backend/src/services/khachsan/phongVohieuService.js` (`voHieu`, `moLai`) |
| Model | `backend/src/models/khachsan/phongVohieuModel.js` (`findPhong`, `getPhongVatLyCuaNhom`, `getTinhTrangKhungGio`, `getDonTuHomNay`, `xoaTTP04`, `insertTTP04`) |
| Điều kiện dùng chung | `backend/src/shared/utils/phongVohieu.js` (`TTP_VO_HIEU`, `NGAY_VO_HIEU_KET_THUC`, `dangVoHieu`, `voHieuCaPhong`, `khongVoHieu`, `tuVoHieu`, `moTaDonChan`) |
| Đọc theo phạm vi | `backend/src/models/khachsan/tonPhongKSModel.js` (`CTE_PHONG`, `getCanhBao`), `backend/src/models/khachhang/phongCongKhaiModel.js` (`soPhongMoBanSql`, `getSoPhongTheoNgay`), `backend/src/models/shared/phongDaDatModel.js` (`getVoHieuTheoCap`), `backend/src/services/khachhang/datPhongService.js` |
| Validator | `backend/src/validators/khachsan/tonPhongKSValidator.js` (`validatePhongVohieuBody`) |
| Migration dữ liệu | `backend/db/migrations/049_trang_thai_vo_hieu.sql` (+ `.down.sql`) |
| Frontend service | `frontend/src/services/khachsan/tonPhongKSService.js` (`voHieu(phongMa, kgMa)`, `moLai(phongMa, kgMa)`) |
| Frontend page | `frontend/src/pages/hotel/TraCuuPhong.jsx` (`voHieuPhong`, `moLaiPhong`, `xuLyVoHieu`) |
| Frontend panel | `frontend/src/components/hotel/tracuuphong/PanelChiTietO.jsx` (khối **Bán phòng**) |
| Frontend lưới | `frontend/src/components/hotel/tracuuphong/LuoiTonPhong.jsx` (nhãn “Nghỉ k/N khung giờ”), `frontend/src/utils/traCuuPhong.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Vô hiệu **phòng đại diện** (cả phòng) ⇒ `GET /api/cong-khai/phong` **không** trả phòng đó;
      trang chi tiết trả `404`; `POST /api/auth/customer/orders` trả `404`.
- [ ] Vô hiệu **một khung giờ** của phòng ⇒ lưới chỉ ô đó `VO_HIEU`, các ô khác `TRONG`; trang
      khách trả `con_lai = 0` đúng khung giờ đó, các khung giờ khác giữ nguyên.
- [ ] Vô hiệu **một khung giờ** ở phòng đại diện ⇒ mọi phòng con cùng nghỉ đúng khung giờ đó.
- [ ] Đặt đúng khung giờ đang vô hiệu ⇒ `409` như hết phòng; **không** bị chặn ở khung giờ khác.
- [ ] Vô hiệu **phòng vật lý** ⇒ khách thấy `con_lai` giảm đúng số phòng bị vô hiệu ở khung giờ đó.
- [ ] Còn đơn từ hôm nay ⇒ `409` kèm **ngày + khung giờ + mã đơn**; không có dòng `TTP04` nào được ghi.
      Vô hiệu một khung giờ chỉ chặn theo đơn **của khung giờ đó**.
- [ ] Vô hiệu lần hai cùng phạm vi ⇒ `200`, message idempotent, không nhân đôi dòng.
- [ ] Mở lại phòng đại diện ⇒ nhóm hiện lại với khách; phòng con vô hiệu riêng vẫn vô hiệu.
- [ ] Mở lại từng khung giờ ⇒ chỉ khung giờ đó bán lại; **Mở lại cả phòng** xoá mọi dòng của phòng.
- [ ] Mở lại phòng con khi đại diện đang vô hiệu ⇒ `409` (E5).
- [ ] Cảnh báo cam đầu trang chỉ bật khi **mọi** khung giờ của nhóm đều hết phòng mở bán.
- [ ] Xoá khung giờ đang có dòng `TTP04` ⇒ `409` với message thân thiện (không phải lỗi 500).
- [ ] Xoá/đổi tên `TTP04` ở màn Quản lý Trạng thái phòng ⇒ `409` (`VH-08`).
- [ ] Lưới/panel chạy đúng ở 320px → 3440px, không cuộn ngang, nút đủ 44px.

## §11. Chênh lệch với code hiện tại

- `phong` không có cột trạng thái hoạt động và repo **không** có seed `trang_thai_phong`, nên mã
  `TTP04` phải có migration dữ liệu `049` (chỉ DML).
- Không có chức năng “đổi phòng vật lý thành phòng đại diện”, nên quy tắc chặn đổi phòng đang vô
  hiệu thành đại diện không phát sinh điểm chặn nào — không thêm code chết.
- Màn Quản lý Trạng thái phòng của admin không hiện lý do nghiệp vụ; chỉ trả `409` kèm message.

## §12. Câu hỏi mở

- Không có.
