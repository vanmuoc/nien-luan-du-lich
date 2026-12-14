# UC-KS-DASHBOARD-01 — Ẩn/hiện sidebar menu của dashboard

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DASHBOARD-01` |
| Actor | `khachsan`, `admin` (dùng chung `DashboardLayout`) |
| API | Không có API — chỉ thay đổi giao diện + `localStorage` |
| Màn hình | Mọi trang con của `/hotel/*` và `/admin/*` dùng `DashboardLayout` |
| Quy tắc liên quan | `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Người dùng dashboard (khách sạn hoặc quản trị sàn) ẩn sidebar menu trái để nội dung chính rộng hơn, mở lại bằng **nút tròn màu accent** trên header; trạng thái được ghi nhớ cho lần mở sau.

## §2. Tiền điều kiện

- Người dùng đã đăng nhập và đang ở trong layout dashboard (`/hotel` hoặc `/admin`).
- Trình duyệt cho phép dùng `localStorage` (nếu bị chặn thì dùng mặc định, không lỗi).

## §3. Hậu điều kiện

- Desktop (≥ 1024px): sidebar **ẩn hẳn** (không còn dải icon), vùng nội dung giãn hết bề ngang; **nút tròn màu accent** trên header vẫn hiện để mở lại.
- Nút mở menu là **icon ☰ tròn 40px** trên header, luôn hiện và đổi kiểu theo trạng thái: sidebar đang ẩn ⇒ nền accent đặc + icon trắng + bóng (nổi bật); sidebar đang hiện ⇒ nền trắng + viền accent + icon `menu_open` (nhẹ hơn).
- Khi mở lại: sidebar trượt vào, hiện đầy đủ nhóm menu và nhãn chữ như cũ.
- Trạng thái ẩn/hiện được lưu ở `localStorage` khoá `layout:sidebar-collapsed` (`"true"` = đang ẩn) và khôi phục khi tải lại/đăng nhập lại trên cùng trình duyệt.
- Mobile (< 1024px): sidebar là drawer đóng sẵn; **cùng nút tròn màu accent** mở drawer kèm lớp phủ, bấm lớp phủ hoặc chọn mục menu thì đóng lại. Trạng thái ẩn desktop không làm drawer mobile mất nhãn.
- Chuyển kích thước qua mốc 1024px không mất trang đang xem, không cuộn ngang.

## §4. Dữ liệu vào

Không có API. Chỉ có thao tác giao diện:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| Bấm nút tròn accent trên header | thao tác | Không | Desktop: đổi ẩn/hiện sidebar; mobile: mở/đóng drawer |
| `layout:sidebar-collapsed` | chuỗi `"true"`/`"false"` | Không | `localStorage`; thiếu/sai giá trị ⇒ coi như `false` |

## §5. Dữ liệu ra

Không có response API. Thay đổi DOM:

```json
{
  "sidebar": "hidden",
  "content": "full-width",
  "storage": { "layout:sidebar-collapsed": "true" }
}
```

## §6. Luồng chính

1. Vào một trang dashboard; sidebar hiện sẵn trên desktop, drawer đóng trên mobile.
2. Bấm nút tròn accent trên header khi màn hình ≥ 1024px: sidebar ẩn hẳn, nội dung giãn rộng, nút chuyển sang kiểu nổi bật (nền accent đặc), `localStorage` ghi `"true"`.
3. Bấm nút lần nữa: sidebar trượt vào, hiện đầy đủ menu, nút chuyển về kiểu viền accent, `localStorage` ghi `"false"`.
4. Tải lại trang: đọc `layout:sidebar-collapsed`; `"true"` thì sidebar ẩn sẵn, ngược lại hiện sẵn.
5. Trên mobile, bấm nút tròn accent: drawer mở cùng lớp phủ; bấm lớp phủ hoặc chọn một mục menu thì drawer đóng.
6. Đổi kích thước cửa sổ qua lại mốc 1024px: desktop giữ trạng thái ẩn/hiện đã chọn; mobile luôn đóng drawer cho tới khi bấm nút.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `localStorage` bị chặn/không khả dụng | Dùng mặc định (desktop hiện, mobile đóng); bấm vẫn ẩn/hiện trong phiên, không báo lỗi |
| A2 | Giá trị lưu không phải `"true"`/`"false"` | Coi như `false` (hiện sidebar) |
| A3 | Đang ẩn desktop rồi mở trên mobile | Drawer mở đầy đủ nhãn, không kế thừa trạng thái ẩn |
| A4 | Đang mở drawer mobile rồi phóng to lên desktop | Drawer đóng, sidebar theo trạng thái `collapsed` đã lưu |
| A5 | Đổi tài khoản admin ↔ khách sạn trên cùng trình duyệt | Dùng chung khoá `layout:sidebar-collapsed` (cùng một layout) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | — | — | `localStorage` ném lỗi khi đọc/ghi | Không có lỗi hiển thị; dùng mặc định |
| E2 | — | — | Không có `menuConfig` | Sidebar rỗng, vẫn ẩn/hiện được |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Layout | `frontend/src/layouts/DashboardLayout.jsx` (`DashboardLayout`: `collapsed`, `mobileOpen`, `isDesktop`, `handleToggle`, đọc/ghi `localStorage`, theo dõi `matchMedia` để biết desktop/mobile và đóng drawer khi lên desktop) |
| Component | `frontend/src/layouts/DashboardLayout.jsx` (`Sidebar`, `Header` với `menuOpen`, nút tròn accent, `MenuLink`) |
| Trang dùng | `frontend/src/pages/hotel/Dashboard.jsx`, `frontend/src/pages/admin/Dashboard.jsx` (truyền `menuConfig`, `theme`) |
| Backend | Không có |
| Test | Kiểm thủ công desktop/mobile + tải lại trang |

## §10. Tiêu chí nghiệm thu

- [ ] Given desktop ≥ 1024px, When bấm nút tròn accent, Then sidebar ẩn hẳn, nội dung giãn hết, không còn khoảng trống 80px.
- [ ] Given sidebar đang ẩn, Then nút trên header có nền accent đặc + icon trắng (nổi bật, dễ thấy).
- [ ] Given sidebar đang hiện, Then nút có nền trắng + viền accent + icon `menu_open` (không tranh chỗ với menu).
- [ ] Given sidebar đang ẩn, When tải lại trang, Then sidebar vẫn ẩn.
- [ ] Given sidebar đang ẩn, When bấm nút, Then sidebar trượt vào đầy đủ nhóm menu + nhãn chữ.
- [ ] Given mobile < 1024px, When mở trang, Then drawer đóng; bấm nút tròn accent mở drawer + lớp phủ; bấm lớp phủ đóng.
- [ ] Given mobile đang mở drawer, When chọn một mục menu, Then drawer đóng và điều hướng đúng.
- [ ] Given `localStorage` bị chặn, When bấm nút, Then vẫn ẩn/hiện trong phiên, không lỗi console.
- [ ] Given trình đọc màn hình, Then nút có `aria-label` "Mở menu điều hướng"/"Ẩn menu điều hướng", `aria-expanded` và `aria-controls="dashboard-sidebar"`.
- [ ] Given 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang, nội dung không bị cắt.
- [ ] `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây thu gọn còn dải 80px hiện chữ cái đầu của mục menu; nay ẩn hẳn và mở lại bằng nút tròn accent trên header.
- Trước đây nút mở menu chỉ là chữ **Menu** xám, khó thấy; nay là icon ☰ tròn 40px, nền accent đặc khi sidebar ẩn.
- Trước đây trạng thái thu gọn không được lưu, tải lại trang là mở lại; nay lưu `layout:sidebar-collapsed`.
- Trước đây drawer mobile dùng chung cờ `collapsed` nên có thể hiện chữ cái đầu; nay drawer luôn hiện đầy đủ nhãn.
- Không đổi màu sắc sidebar, bố cục menu, route hay API.

## §12. Câu hỏi mở

- Không có. Đã chốt 13/12/2026: ẩn hẳn trên desktop; nhớ bằng `localStorage`; desktop mặc định hiện, mobile mặc định đóng; chỉ hiệu ứng trượt; áp dụng chung admin + khách sạn. Chốt bổ sung 13/12/2026: nút mở menu là **icon tròn màu accent**, luôn hiện và đổi kiểu theo trạng thái (ẩn ⇒ nền accent đặc, hiện ⇒ viền accent).
- Cần chốt sau (không chặn): có thêm phím tắt (Ctrl/Cmd+B) và `Esc` đóng drawer không; có lưu trạng thái riêng cho từng actor không.
