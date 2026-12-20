# Use case — Hợp đồng task

Thư mục này chứa hợp đồng cho từng chức năng. Luật chung nằm ở `docs/YEU_CAU_KY_THUAT.md` §17.

## 1. Quy ước ID

`UC-<ACTOR>-<ENTITY>-<NN>.md`

| Phần | Giá trị |
|---|---|
| `ACTOR` | `ADM` (quản trị sàn), `KS` (khách sạn), `KH` (khách hàng cuối), `DL` (dữ liệu mẫu nạp bằng script, không có actor đăng nhập) |
| `ENTITY` | Tên entity viết liền, không dấu (vd. `DUYETPHONG`, `KHACHSAN`) |
| `NN` | Số thứ tự 2 chữ số trong cùng actor + entity |

## 2. Cấu trúc file

Mỗi UC có đủ 13 mục §0–§12, theo `_TEMPLATE.md`. Mục không áp dụng ghi **"Không có"**.

## 3. Trạng thái

| Trạng thái | Nghĩa |
|---|---|
| `draft` | Còn câu hỏi ở §12, chỉ code phần đã chốt |
| `implemented` | Đã code + test, khớp §10 |
| `deprecated` | Có UC thay thế, không xoá file |

## 4. Từ điển ENTITY

| ENTITY | Bảng / màn hình |
|---|---|
| `DUYETPHONG` | `phong`, `chi_tiet_tt_duyet_phong` — `/admin/duyet-phong` |
| `PHONG` | `phong`, `chi_tiet_tt_duyet_phong`, `tiennghi_phong`, `hinhanhphong`, `gia_phong` — `/hotel/khu-tang/tang/:tangStt`, `/hotel/quan-ly-tat-ca-phong` |
| `KHUTANG` | `khu`, `tang`, `phong` — `/hotel/khu-tang` |
| `KHACHSAN` | `khachsan`, `dia_chi`, `xa`, `tinh` — `/admin/thong-tin-khach-san` |
| `DULIEU` | Dữ liệu mẫu nạp bằng script: `khachsan`, `dia_chi`, `khu`, `tang`, `phong`, `danhmucphong`, `phong_khung_gio`, `hinhanhphong`, `hinhanhkhachsan`, `tiennghi_phong`, `gia_phong`, `chi_tiet_tt_duyet_phong` — `backend/db/seed/*` |
| `TIENNGHI` | `tien_nghi`, `tiennghi_phong`, `tiennghi_sanh` — `/admin/tien-nghi` |
| `LOAIPHONG` | `loaiphong`, `phong` — `/admin/loai-phong` |
| `THONGBAO` | `thongbao_admin`, `thongbao_admin_ks`, `thongbao_admin_hinhanh`, `thongbao_admin_tepdinhkem` — `/admin/thong-bao`, `/hotel/thong-bao` |
| `KIENNGHI` | `kiennghi`, `trang_thai_kien_nghi`, `kiennghi_traodoi`, `kiennghi_hinhanh`, `kiennghi_tepdinhkem` - `/admin/kien-nghi`, `/hotel/kien-nghi` |
| `KHUNGGIO` | `phong_khung_gio`, `gia_phong` - `/hotel/khung-gio` |
| `DATPHONG` | `gia_phong`, `phong_ton_ngay`, `dichvuks`, `dichvutonngay`, `gia_dich_vu`, `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks`, `lan_thanh_toan`, `thanhtoan_hdks` — `/phong/:phongMa`, `/hotel/dat-phong` |
| `TIMKIEM` | `phong`, `gia_phong`, `phong_ton_ngay`, `khachsan`, `xa`, `tinh` — `/phong` |
| `TRACUU` | `phong_da_dat`, `phong`, `phong_khung_gio`, `gia_phong`, `phong_ton_ngay`, `hoadonkhachsan`, `chitiethd_phong`, `dichvuks`, `dichvutonngay` — `/hotel/tra-cuu-phong` |
| `VOHIEU` | `chi_tiet_tt_phong`, `trang_thai_phong`, `phong`, `phong_khung_gio`, `phong_da_dat` — `/hotel/tra-cuu-phong` (panel chi tiết ô) |
| `CHUYENTIENTRE` | `lan_thanh_toan`, `thanhtoan_hdks`, `khachsan`, `nganhang` — `/hotel/chuyen-tien-tre` |
| `CHECKIN` | `checkin_hdks`, `checkin_khach`, `phong_da_dat`, `phong`, `phong_khung_gio`, `hoadonkhachsan`, `chitiettrangthai_hdks`, `chitiethd_phong`, `chitiethd_dvks` — `/hotel/le-tan` |
| `CHECKINDV` | `checkin_dvks`, `chitiethd_dvks`, `dichvuks`, `hoadonkhachsan`, `chitiettrangthai_hdks` — `/hotel/le-tan` (tab **Dịch vụ**), `/hotel/tra-cuu-phong` (chế độ **Nhận dịch vụ**) |
| `TRAPHONG` | `checkin_hdks`, `phong_da_dat`, `phong`, `phong_khung_gio`, `hoadonkhachsan`, `chitiettrangthai_hdks`, `danhgiaphong` — `/hotel/le-tan` |
| `DANHGIA` | `danhgiaphong`, `danhgiadichvuks`, `danhgiakhachsan`, `hinhanhdanhgiaphong`, `hinhanhdanhgiadichvuks`, `hinhanhdanhgiakhachsan`, `hoadonkhachsan`, `phong`, `dichvuks` — `/tai-khoan/don-hang/:hdksMa`, `/hotel/danh-gia`, `/phong/:phongMa`, `/khachsan/:ksMa` |
| `TAIKHOAN` | `khachhang`, `dia_chi`, `xa`, `tinh` — `/login`, `/register`, `/tai-khoan/*` |
| `PHISAN` | `thanhtoan_phisan`, `hoadonkhachsan.hdks_ttps_ma`, `thongtinnhantien_stmdtdl`, `webhook_sepay_log` - `/admin/phi-san`, `/admin/tai-khoan-nhan-tien-san`, `/hotel/phi-san` |
| `THONGKE` | `hoadonkhachsan`, `thanhtoan_hdks`, `chitiethd_phong`, `chitiethd_dvks`, `phong`, `danhmucphong`, `loaiphong`, `khu`, `tang`, `dichvuks`, `danhmucdichvuks`, `dichvuks_khu`, `danhgiaphong`, `danhgiadichvuks`, `danhgiakhachsan` - `/hotel/thong-ke-doanh-thu`, `/hotel/thong-ke-danh-gia`, `/admin/thong-ke-doanh-thu`, `/admin/thong-ke-danh-gia` |

## 5. Bảng truy vết

| UC | Chức năng | API | Màn hình | Trạng thái |
|---|---|---|---|---|
| `UC-ADM-DUYETPHONG-01` | Lọc danh sách duyệt phòng theo tỉnh → xã → khách sạn | `GET /api/duyet-phong` | `/admin/duyet-phong` | `implemented` |
| `UC-ADM-KHACHSAN-01` | Lọc danh sách khách sạn theo tỉnh → xã | `GET /api/khachsan/all`, `GET /api/khachsan/lookup` | `/admin/thong-tin-khach-san` | `implemented` |
| `UC-ADM-KHACHSAN-02` | Lọc danh sách phòng trong hồ sơ khách sạn: trạng thái duyệt, trạng thái hoạt động theo ngày, danh mục phòng, loại phòng sàn, mức đại diện | `GET /api/phong/by-khachsan/:ksMa`, `GET /api/phong/by-khachsan/:ksMa/bo-loc` | `/admin/thong-tin-khach-san` (drawer chi tiết → tab **Danh sách Phòng**) | `implemented` |
| `UC-ADM-TIENNGHI-01` | Lọc danh mục tiện nghi theo tỉnh → xã → khách sạn | `GET /api/tien-nghi` | `/admin/tien-nghi` | `implemented` |
| `UC-ADM-LOAIPHONG-01` | Lọc danh mục loại phòng theo tỉnh → xã → khách sạn | `GET /api/loai-phong` | `/admin/loai-phong` | `implemented` |
| `UC-ADM-THONGBAO-01` | Gửi thông báo cho nhiều khách sạn, nhiều ảnh + nhiều tệp | `GET/POST /api/thong-bao-admin`, `GET/DELETE /api/thong-bao-admin/:id` | `/admin/thong-bao` | `implemented` |
| `UC-ADM-KIENNGHI-01` | Xem, trả lời và đóng kiến nghị của khách sạn | `GET /api/kien-nghi-admin`, `GET /api/kien-nghi-admin/chua-doc`, `GET /api/kien-nghi-admin/:id`, `POST /api/kien-nghi-admin/:id/tra-loi`, `PATCH /api/kien-nghi-admin/:id/dong` | `/admin/kien-nghi` | `implemented` |
| `UC-KS-KIENNGHI-01` | Gửi, sửa, xóa và trao đổi kiến nghị với quản trị sàn | `GET/POST /api/kien-nghi-ks`, `GET /api/kien-nghi-ks/chua-doc`, `GET/PUT/DELETE /api/kien-nghi-ks/:id`, `POST /api/kien-nghi-ks/:id/tra-loi` | `/hotel/kien-nghi` | `implemented` |
| `UC-KS-THONGBAO-01` | Hộp thư thông báo của khách sạn, đánh dấu đã đọc | `GET /api/thong-bao-ks`, `GET /api/thong-bao-ks/:id`, `PATCH /api/thong-bao-ks/:id/da-xem`, `PATCH /api/thong-bao-ks/da-xem-tat-ca` | `/hotel/thong-bao` | `implemented` |
| `UC-KS-PHONG-01` | Quản lý phòng theo tầng: cột chọn phòng + dashboard, phòng vật lý kế thừa đại diện | `GET /api/phong/page?tangStt&chiChon`, `GET /api/phong/thong-ke`, `GET /api/phong/:id`, `PUT /api/phong/:id/submit` | `/hotel/khu-tang/tang/:tangStt` | `implemented` |
| `UC-KS-PHONG-02` | Quản lý tất cả phòng theo cây Khu → Tầng, sửa hàng loạt | `GET /api/phong/thong-ke-khu`, `GET /api/phong/page` | `/hotel/quan-ly-tat-ca-phong` | `implemented` |
| `UC-KS-PHONG-03` | Thêm phòng theo 2 chế độ: 1 phòng / Đại diện | `POST /api/phong`, `POST /api/phong/upload-image` | `/hotel/khu-tang/tang/:tangStt?phong=new` | `implemented` |
| `UC-KS-PHONG-04` | Thư viện ảnh phòng: thêm, sửa mô tả, xoá, đổi thứ tự, đặt ảnh chính | `GET/POST /api/hinh-anh-phong`, `POST /api/hinh-anh-phong/upload`, `PUT/DELETE /api/hinh-anh-phong/:id`, `PUT /api/hinh-anh-phong/order` | `/hotel/khu-tang/tang/:tangStt?phong=<mã>` | `implemented` |
| `UC-KS-HINHANHKS-01` | Thư viện ảnh giới thiệu khách sạn: thêm nhiều ảnh + một ảnh chính, sửa mô tả, đổi thứ tự, xoá (tối đa 20 ảnh) | `GET/POST /api/hinh-anh-khach-san`, `PUT/DELETE /api/hinh-anh-khach-san/:id`, `PUT /api/hinh-anh-khach-san/order` | `/hotel/thong-tin-khach-san` (khối Ảnh giới thiệu khách sạn) | `implemented` |
| `UC-KS-KHUTANG-01` | Số phòng theo 4 trạng thái duyệt trên card tầng và sidebar khu | `GET /api/phong/thong-ke-khu` | `/hotel/khu-tang` | `implemented` |
| `UC-KS-TAIKHOAN-01` | Hiện/ẩn mật khẩu ở mọi ô nhập mật khẩu | Không có API mới | `/admin/login`, `/admin/register`, `/hotel/login`, `/hotel/register`, `/hotel/thong-tin-khach-san` | `implemented` |
| `UC-KS-DASHBOARD-01` | Ẩn/hẳn sidebar menu dashboard, nhớ trạng thái bằng `localStorage` | Không có API mới | Mọi trang con của `/hotel/*` và `/admin/*` dùng `DashboardLayout` | `implemented` |
| `UC-KS-DANHGIA-01` | Đánh giá sao khách sạn do hệ thống tự tính, khóa nhập ở UI + API | `GET/PUT /api/auth/profile/:id` (bỏ qua `ks_danhgia`) | `/hotel/thong-tin-khach-san`, `/admin/thong-tin-khach-san` | `implemented` |
| `UC-KS-DANHGIA-02` | Khách sạn xem nhận xét 4 loại (phòng, dịch vụ, vệ sinh, phục vụ) + ảnh, phản hồi một lần/nhận xét kèm thời điểm | `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi`, `PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi` | `/hotel/danh-gia` | `draft` |
| `UC-KS-THONGKE-01` | Thống kê doanh thu theo thời gian/khu/danh mục phòng/loại phòng/phòng/danh mục dịch vụ/dịch vụ; 3 cách tính tiền + 3 trạng thái hóa đơn | `GET /api/thong-ke-ks/doanh-thu/tong-quan`, `GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian`, `GET /api/thong-ke-ks/doanh-thu/theo-nhom` | `/hotel/thong-ke-doanh-thu` | `implemented` |
| `UC-KS-THONGKE-02` | Thống kê 4 loại nhận xét theo thời gian, khu, phòng, dịch vụ, danh mục, số sao, trạng thái phản hồi | `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `GET /api/danh-gia-ks/theo-thoi-gian`, `GET /api/danh-gia-ks/theo-nhom`, `GET /api/thong-ke-ks/loc-danh-gia` | `/hotel/thong-ke-danh-gia` | `implemented` |
| `UC-KS-KHUNGGIO-01` | Quản lý khung giờ thuê, cảnh báo khung giờ chồng lấn (kể cả qua đêm) | `GET /api/khung-gio`, `GET /api/khung-gio/page`, `POST /api/khung-gio`, `PUT/DELETE /api/khung-gio/:id` | `/hotel/khung-gio` | `implemented` |
| `UC-KS-DONHANG-01` | Khách sạn xem danh sách đơn khách đặt (phân trang, **chỉ đơn đã thanh toán**) + chi tiết đơn kèm giá khách sạn nhận | `GET /api/dat-phong-ks`, `GET /api/dat-phong-ks/:hdksMa` | `/hotel/dat-phong`, `/hotel/dat-phong/:hdksMa` | `implemented` |
| `UC-KS-TRACUU-01` | Tra cứu phòng vật lý trống theo ngày/khung giờ, chi tiết ô (đơn đang chiếm, khách, hạn giữ chỗ **2 phút**, nhận phòng) + tồn dịch vụ 7 ngày + nhận/huỷ lượt dịch vụ tại chỗ, tự làm mới 20 giây | `GET /api/ton-phong-ks`, `GET /api/ton-phong-ks/chi-tiet`, `GET /api/ton-dich-vu-ks`, `GET /api/le-tan/dich-vu` | `/hotel/tra-cuu-phong` | `draft` |
| `UC-KS-VOHIEU-01` | Vô hiệu / mở lại phòng **theo từng khung giờ hoặc cả phòng** từ màn tra cứu: vô hiệu một khung giờ ⇒ chỉ ô đó nghỉ, các khung khác vẫn bán; vô hiệu phòng đại diện ⇒ phòng con kế thừa đúng khung giờ; chặn khi còn đơn từ hôm nay theo đúng phạm vi | `POST /api/ton-phong-ks/vo-hieu`, `POST /api/ton-phong-ks/mo-lai` | `/hotel/tra-cuu-phong` (panel chi tiết ô → khối **Bán phòng**) | `implemented` |
| `UC-KS-CHECKIN-01` | Lễ tân xem suất phòng theo ngày (phòng nào có khách, mấy khách, khách là ai, suất nào quá giờ chưa tới), nhận phòng nhiều suất một lượt kèm khai khách lưu trú, sửa khách khi suất đang ở, huỷ nhận phòng | `GET /api/le-tan`, `POST /api/dat-phong-ks/:hdksMa/checkin`, `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach`, `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` | `/hotel/le-tan`, `/hotel/dat-phong/:hdksMa`, `/hotel/tra-cuu-phong` | `implemented` |
| `UC-KS-TRAPHONG-01` | Lễ tân trả phòng theo suất (trả sớm luôn được), cảnh báo trễ giờ trả, huỷ trả phòng khi phòng chưa có đánh giá; mở đánh giá ngay sau khi trả | `POST /api/dat-phong-ks/:hdksMa/checkout`, `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi` | `/hotel/le-tan`, `/hotel/dat-phong/:hdksMa`, `/hotel/tra-cuu-phong` | `implemented` |
| `UC-KS-CHECKINDV-01` | Lễ tân xem dòng dịch vụ bán theo ngày (đã dùng / còn lại / trạng thái), nhận nhiều lượt trong đúng ngày và đúng khung giờ phục vụ, huỷ lượt nhận nhầm trong cùng ngày | `GET /api/le-tan/dich-vu`, `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin`, `DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi` | `/hotel/le-tan` (tab **Nhận dịch vụ**), `/hotel/tra-cuu-phong` (chế độ **Nhận dịch vụ**), `/hotel/dat-phong/:hdksMa` (cột **Đã dùng**) | `implemented` |
| `UC-KS-TAIKHOAN-02` | Khách sạn cấu hình tài khoản ngân hàng nhận tiền + URL/secret webhook SePay | `GET/POST /api/tai-khoan-nhan-tien`, `GET/PUT/DELETE /api/tai-khoan-nhan-tien/:nhgMa`, `PUT /api/tai-khoan-nhan-tien/:nhgMa/mac-dinh`, `PUT /api/tai-khoan-nhan-tien/:nhgMa/secret` | `/hotel/thong-tin-khach-san` (khối Tài khoản nhận tiền + SePay) | `implemented` |
| `UC-KH-TAIKHOAN-01` | Đăng nhập / đăng ký khách hàng bằng email | `POST /api/auth/customer/register`, `POST /api/auth/customer/login` | `/login`, `/register` | `implemented` |
| `UC-KH-TAIKHOAN-02` | Trang tài khoản khách hàng: sửa hồ sơ (SĐT…), địa chỉ, đổi mật khẩu | `GET/PUT /api/auth/customer/profile`, `PUT /api/auth/customer/password`, `PUT /api/auth/customer/address` | `/tai-khoan/ho-so` | `implemented` |
| `UC-KH-TAIKHOAN-03` | Dashboard khách: hồ sơ + danh sách/chi tiết đơn đặt phòng của tôi | `GET /api/auth/customer/orders`, `GET /api/auth/customer/orders/:hdksMa` | `/tai-khoan`, `/tai-khoan/don-hang`, `/tai-khoan/don-hang/:hdksMa` | `implemented` |
| `UC-KH-PHONG-01` | Danh sách + chi tiết phòng công khai (chỉ phòng `TTDP03`) | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:ma` | `/phong`, `/phong/:phongMa` | `implemented` |
| `UC-KH-PHONG-02` | Dịch vụ của khu hiển thị khi khách xem chi tiết phòng | `GET /api/cong-khai/phong/:ma` (thêm `khu`, `dichVu`) | `/phong/:phongMa` | `implemented` |
| `UC-KH-KHACHSAN-01` | Trang khách sạn công khai: tab Phòng (lưới phòng phân trang server + chip lọc danh mục phòng, tìm theo tên/số phòng) và tab Dịch vụ (lưới dịch vụ phân trang + chip lọc danh mục dịch vụ, popup chi tiết); ảnh bìa lấy ảnh giới thiệu khách sạn | `GET /api/cong-khai/khachsan/:ksMa`, `GET /api/cong-khai/khachsan/:ksMa/dich-vu`, `GET /api/cong-khai/phong?ks=&dmp=&q=&page=&pageSize=` | `/khachsan/:ksMa`, `/phong?ks=&dmp=` | `implemented` |
| `UC-KH-TIMKIEM-01` | Tìm phòng theo điểm đến (tỉnh/thành hoặc khách sạn), ngày nhận–trả và số phòng/số người; gợi ý điểm đến không dấu | `GET /api/cong-khai/phong?q=&ks=&tinh=&nhan=&tra=&soPhong=&soNguoi=`, `GET /api/cong-khai/diem-den?q=` | `/phong` (hero + thanh tìm kiếm) | `implemented` |
| `UC-KH-DATPHONG-01` | Chọn khung giờ + chọn dịch vụ kèm số lượng, tạm tính = tiền phòng + tiền dịch vụ | Không có API mới (dùng `GET /api/cong-khai/phong/:ma`) | `/phong/:phongMa` | `implemented` |
| `UC-KH-DATPHONG-02` | Tồn dịch vụ theo (dịch vụ, ngày): chip ngày còn chỗ, chặn vượt tồn | `GET /api/cong-khai/phong/:ma` (thêm `ton_theo_ngay`) | `/phong/:phongMa`, `/hotel/dich-vu` | `implemented` |
| `UC-KH-DATPHONG-03` | Đặt phòng + dịch vụ trong một đơn, trừ tồn theo (phòng, khung giờ, ngày); tạo đơn xong hiện QR ngay, giữ chỗ **2 phút** | `POST /api/auth/customer/orders`, `GET /api/auth/customer/orders/:hdksMa` | `/phong/:phongMa` (popup xác nhận → QR) | `implemented` |
| `UC-KH-THANHTOAN-01` | Khách thanh toán đơn bằng VietQR trong **2 phút giữ chỗ**; chưa trả tiền ⇒ **không có đơn** (đóng hộp thoại/hết hạn là xoá cứng + hoàn tồn); webhook SePay tự ghi nhận, tiền về muộn ghi sổ `TRA_TRE` | `POST/GET /api/auth/customer/orders/:hdksMa/payment`, `POST /api/auth/customer/orders/:hdksMa/cancel`, `POST /api/webhook/sepay/ks/:ksMa/:nhgMa` | `/phong/:phongMa` (QR ngay sau khi đặt), `/tai-khoan/don-hang`, `/tai-khoan/don-hang/:hdksMa` (hộp thoại QR) | `draft` |
| `UC-KS-CHUYENTIENTRE-01` | Khách sạn xem và xử lý tiền khách chuyển trễ (không có đơn): danh sách phân trang, đánh dấu **Đã hoàn tiền** / **Bỏ qua** kèm ghi chú | `GET /api/chuyen-tien-tre-ks`, `GET /api/chuyen-tien-tre-ks/tong-hop`, `PATCH /api/chuyen-tien-tre-ks/:lttMa` | `/hotel/chuyen-tien-tre` | `draft` |
| `UC-KH-GIA-01` | Giá khách thấy = giá khách trả (giá nhập + phí sàn, không làm tròn nghìn) | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:ma`, `GET /api/gia-phong/cau-hinh`, `GET /api/duyet-phong/:id/chi-tiet` | `/phong`, `/phong/:phongMa`, lịch giá `/hotel/*`, `/admin/duyet-phong` | `implemented` |
| `UC-KH-DANHGIA-01` | Khách đánh giá phòng + dịch vụ của đơn đã thanh toán (mỗi mục một lần), kèm tối đa 5 ảnh; nhận xét công khai ngay | `GET/POST /api/auth/customer/orders/:hdksMa/danh-gia`, `POST …/danh-gia/phong/:phongMa/hinh-anh`, `…/danh-gia/dichvu/:dvksMa/hinh-anh`, `GET /api/cong-khai/phong/:phongMa/danh-gia`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` | `/tai-khoan/don-hang/:hdksMa`, `/phong/:phongMa`, `/khachsan/:ksMa` | `draft` |
| `UC-KH-DANHGIA-02` | Khách đánh giá vệ sinh + phục vụ của khách sạn (2 mục riêng), kèm tối đa 5 ảnh | `POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi`, `POST …/tieu-chi/:loai/hinh-anh`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` | `/tai-khoan/don-hang/:hdksMa`, `/khachsan/:ksMa` | `draft` |
| `UC-ADM-PHISAN-01` | Sàn lập phiếu thu phí sàn theo hạn 15 ngày của từng đơn, cấu hình tài khoản nhận phí + webhook SePay | `GET /api/phi-san`, `GET /api/phi-san/tong-hop`, `POST /api/phi-san/chot`, `GET /api/phi-san/:ttpsMa`, `GET /api/phi-san/:ttpsMa/don`; `GET/POST /api/tai-khoan-nhan-tien-san`, `GET/PUT/DELETE /api/tai-khoan-nhan-tien-san/:nhgMa`, `PUT …/mac-dinh`, `PUT …/secret`; `POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa` | `/admin/phi-san`, `/admin/phi-san/:ttpsMa`, `/admin/tai-khoan-nhan-tien-san` | `implemented` |
| `UC-ADM-THONGKE-01` | Sàn xem doanh thu + đánh giá của từng khách sạn hoặc gộp toàn sàn, dùng lại giao diện của khách sạn | `GET /api/thong-ke-san/khach-san`, `GET /api/thong-ke-san/loc-danh-gia`, `GET /api/thong-ke-san/doanh-thu/tong-quan`, `GET /api/thong-ke-san/doanh-thu/theo-thoi-gian`, `GET /api/thong-ke-san/doanh-thu/theo-nhom`, `GET /api/thong-ke-san/danh-gia/tong-quan`, `GET /api/thong-ke-san/danh-gia/theo-thoi-gian`, `GET /api/thong-ke-san/danh-gia/theo-nhom` | `/admin/thong-ke-doanh-thu`, `/admin/thong-ke-danh-gia` | `implemented` |
| `UC-KS-PHISAN-01` | Khách sạn trả phí sàn trong 15 ngày (hoặc trả sớm bằng “Trả ngay”), quét VietQR, webhook tự xác nhận | `GET /api/phi-san-ks`, `GET /api/phi-san-ks/tong-hop`, `POST /api/phi-san-ks/lap-phieu`, `GET /api/phi-san-ks/:ttpsMa`, `GET /api/phi-san-ks/:ttpsMa/don` | `/hotel/phi-san`, `/hotel/phi-san/:ttpsMa` | `implemented` |
| `UC-DL-DULIEU-01` | Nạp khách sạn mẫu mới `KS00000003` (Vinpearl Resort & Spa Hạ Long): 9 hạng phòng, 90 phòng, ảnh, tiện nghi, giá 5 khung giờ, trạng thái `TTDP03` — không qua gửi duyệt | Không thêm API (script `node db/seed/seedVinpearlHaLong.js`); kiểm bằng `GET /api/cong-khai/phong`, `POST /api/auth/hotel/login` | `/phong`, `/phong/:phongMa`, `/khachsan/:ksMa`, `/hotel/khu-tang` | `implemented` |
