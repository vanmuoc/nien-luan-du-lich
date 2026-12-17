# Use case — Hợp đồng task

Thư mục này chứa hợp đồng cho từng chức năng. Luật chung nằm ở `docs/YEU_CAU_KY_THUAT.md` §17.

## 1. Quy ước ID

`UC-<ACTOR>-<ENTITY>-<NN>.md`

| Phần | Giá trị |
|---|---|
| `ACTOR` | `ADM` (quản trị sàn), `KS` (khách sạn), `KH` (khách hàng cuối) |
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
| `TIENNGHI` | `tien_nghi`, `tiennghi_phong`, `tiennghi_sanh` — `/admin/tien-nghi` |
| `LOAIPHONG` | `loaiphong`, `phong` — `/admin/loai-phong` |
| `THONGBAO` | `thongbao_admin`, `thongbao_admin_ks`, `thongbao_admin_hinhanh`, `thongbao_admin_tepdinhkem` — `/admin/thong-bao`, `/hotel/thong-bao` |
| `KIENNGHI` | `kiennghi`, `trang_thai_kien_nghi`, `kiennghi_traodoi`, `kiennghi_hinhanh`, `kiennghi_tepdinhkem` - `/admin/kien-nghi`, `/hotel/kien-nghi` |
| `KHUNGGIO` | `phong_khung_gio`, `gia_phong` - `/hotel/khung-gio` |
| `DATPHONG` | `gia_phong`, `phong_ton_ngay`, `dichvuks`, `dichvutonngay`, `gia_dich_vu`, `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks` — `/phong/:phongMa`, `/hotel/dat-phong` |
| `TIMKIEM` | `phong`, `gia_phong`, `phong_ton_ngay`, `khachsan`, `xa`, `tinh` — `/phong` |
| `TRACUU` | `phong_da_dat`, `phong`, `phong_khung_gio`, `gia_phong`, `phong_ton_ngay`, `hoadonkhachsan`, `chitiethd_phong`, `dichvuks`, `dichvutonngay` — `/hotel/tra-cuu-phong` |
| `DANHGIA` | `danhgiaphong`, `danhgiadichvuks`, `danhgiakhachsan`, `hinhanhdanhgiaphong`, `hinhanhdanhgiadichvuks`, `hinhanhdanhgiakhachsan`, `hoadonkhachsan`, `phong`, `dichvuks` — `/tai-khoan/don-hang/:hdksMa`, `/hotel/danh-gia`, `/phong/:phongMa`, `/khachsan/:ksMa` |
| `TAIKHOAN` | `khachhang`, `dia_chi`, `xa`, `tinh` — `/login`, `/register`, `/tai-khoan/*` |
| `PHISAN` | `thanhtoan_phisan`, `hoadonkhachsan.hdks_ttps_ma`, `thongtinnhantien_stmdtdl`, `webhook_sepay_log` — `/admin/phi-san`, `/admin/tai-khoan-nhan-tien-san`, `/hotel/phi-san` |

## 5. Bảng truy vết

| UC | Chức năng | API | Màn hình | Trạng thái |
|---|---|---|---|---|
| `UC-ADM-DUYETPHONG-01` | Lọc danh sách duyệt phòng theo tỉnh → xã → khách sạn | `GET /api/duyet-phong` | `/admin/duyet-phong` | `implemented` |
| `UC-ADM-KHACHSAN-01` | Lọc danh sách khách sạn theo tỉnh → xã | `GET /api/khachsan/all`, `GET /api/khachsan/lookup` | `/admin/thong-tin-khach-san` | `implemented` |
| `UC-ADM-TIENNGHI-01` | Lọc danh mục tiện nghi theo tỉnh → xã → khách sạn | `GET /api/tien-nghi` | `/admin/tien-nghi` | `implemented` |
| `UC-ADM-LOAIPHONG-01` | Lọc danh mục loại phòng theo tỉnh → xã → khách sạn | `GET /api/loai-phong` | `/admin/loai-phong` | `implemented` |
| `UC-ADM-THONGBAO-01` | Gửi thông báo cho nhiều khách sạn, nhiều ảnh + nhiều tệp | `GET/POST /api/thong-bao-admin`, `GET/DELETE /api/thong-bao-admin/:id` | `/admin/thong-bao` | `implemented` |
| `UC-ADM-KIENNGHI-01` | Xem, trả lời và đóng kiến nghị của khách sạn | `GET /api/kien-nghi-admin`, `GET /api/kien-nghi-admin/chua-doc`, `GET /api/kien-nghi-admin/:id`, `POST /api/kien-nghi-admin/:id/tra-loi`, `PATCH /api/kien-nghi-admin/:id/dong` | `/admin/kien-nghi` | `implemented` |
| `UC-KS-KIENNGHI-01` | Gửi, sửa, xóa và trao đổi kiến nghị với quản trị sàn | `GET/POST /api/kien-nghi-ks`, `GET /api/kien-nghi-ks/chua-doc`, `GET/PUT/DELETE /api/kien-nghi-ks/:id`, `POST /api/kien-nghi-ks/:id/tra-loi` | `/hotel/kien-nghi` | `implemented` |
| `UC-KS-THONGBAO-01` | Hộp thư thông báo của khách sạn, đánh dấu đã đọc | `GET /api/thong-bao-ks`, `GET /api/thong-bao-ks/:id`, `PATCH /api/thong-bao-ks/:id/da-xem`, `PATCH /api/thong-bao-ks/da-xem-tat-ca` | `/hotel/thong-bao` | `implemented` |
| `UC-KS-PHONG-01` | Quản lý phòng theo tầng: cột chọn phòng + dashboard, phòng vật lý kế thừa đại diện | `GET /api/phong/page?tangStt&chiChon`, `GET /api/phong/thong-ke`, `GET /api/phong/:id`, `PUT /api/phong/:id/submit` | `/hotel/khu-tang/tang/:tangStt` | `implemented` |
| `UC-KS-PHONG-02` | Quản lý tất cả phòng theo cây Khu → Tầng, sửa hàng loạt | `GET /api/phong/thong-ke-khu`, `GET /api/phong/page` | `/hotel/quan-ly-tat-ca-phong` | `implemented` |
| `UC-KS-PHONG-03` | Thêm phòng theo 3 chế độ: Hàng loạt / 1 phòng / Đại diện | `POST /api/phong`, `POST /api/phong/upload-image` | `/hotel/khu-tang/tang/:tangStt?phong=new` | `implemented` |
| `UC-KS-PHONG-04` | Thư viện ảnh phòng: thêm, sửa mô tả, xoá, đổi thứ tự, đặt ảnh chính | `GET/POST /api/hinh-anh-phong`, `POST /api/hinh-anh-phong/upload`, `PUT/DELETE /api/hinh-anh-phong/:id`, `PUT /api/hinh-anh-phong/order` | `/hotel/khu-tang/tang/:tangStt?phong=<mã>` | `implemented` |
| `UC-KS-HINHANHKS-01` | Thư viện ảnh giới thiệu khách sạn: thêm nhiều ảnh + một ảnh chính, sửa mô tả, đổi thứ tự, xoá (tối đa 20 ảnh) | `GET/POST /api/hinh-anh-khach-san`, `PUT/DELETE /api/hinh-anh-khach-san/:id`, `PUT /api/hinh-anh-khach-san/order` | `/hotel/thong-tin-khach-san` (khối Ảnh giới thiệu khách sạn) | `implemented` |
| `UC-KS-KHUTANG-01` | Số phòng theo 4 trạng thái duyệt trên card tầng và sidebar khu | `GET /api/phong/thong-ke-khu` | `/hotel/khu-tang` | `implemented` |
| `UC-KS-TAIKHOAN-01` | Hiện/ẩn mật khẩu ở mọi ô nhập mật khẩu | Không có API mới | `/admin/login`, `/admin/register`, `/hotel/login`, `/hotel/register`, `/hotel/thong-tin-khach-san` | `implemented` |
| `UC-KS-DASHBOARD-01` | Ẩn/hẳn sidebar menu dashboard, nhớ trạng thái bằng `localStorage` | Không có API mới | Mọi trang con của `/hotel/*` và `/admin/*` dùng `DashboardLayout` | `implemented` |
| `UC-KS-DANHGIA-01` | Đánh giá sao khách sạn do hệ thống tự tính, khóa nhập ở UI + API | `GET/PUT /api/auth/profile/:id` (bỏ qua `ks_danhgia`) | `/hotel/thong-tin-khach-san`, `/admin/thong-tin-khach-san` | `implemented` |
| `UC-KS-DANHGIA-02` | Khách sạn xem nhận xét 4 loại (phòng, dịch vụ, vệ sinh, phục vụ) + ảnh, phản hồi một lần/nhận xét kèm thời điểm | `GET /api/danh-gia-ks`, `GET /api/danh-gia-ks/tong-quan`, `PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi`, `PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi` | `/hotel/danh-gia` | `draft` |
| `UC-KS-KHUNGGIO-01` | Quản lý khung giờ thuê, cảnh báo khung giờ chồng lấn (kể cả qua đêm) | `GET /api/khung-gio`, `GET /api/khung-gio/page`, `POST /api/khung-gio`, `PUT/DELETE /api/khung-gio/:id` | `/hotel/khung-gio` | `implemented` |
| `UC-KS-DONHANG-01` | Khách sạn xem danh sách đơn khách đặt (phân trang) + chi tiết đơn kèm giá khách sạn nhận | `GET /api/dat-phong-ks`, `GET /api/dat-phong-ks/:hdksMa` | `/hotel/dat-phong`, `/hotel/dat-phong/:hdksMa` | `implemented` |
| `UC-KS-TRACUU-01` | Tra cứu phòng vật lý trống theo ngày/khung giờ, chi tiết ô (đơn đang chiếm, khách, hạn giữ chỗ) + tồn dịch vụ 7 ngày, tự làm mới 20 giây | `GET /api/ton-phong-ks`, `GET /api/ton-phong-ks/chi-tiet`, `GET /api/ton-dich-vu-ks` | `/hotel/tra-cuu-phong` | `draft` |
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
| `UC-KH-DATPHONG-03` | Đặt phòng + dịch vụ trong một đơn, trừ tồn theo (phòng, khung giờ, ngày); tạo đơn xong hiện QR ngay | `POST /api/auth/customer/orders`, `GET /api/auth/customer/orders/:hdksMa` | `/phong/:phongMa` (popup xác nhận → QR) | `implemented` |
| `UC-KH-THANHTOAN-01` | Khách thanh toán đơn bằng VietQR, webhook SePay tự ghi nhận đã thanh toán (giữ chỗ 15 phút; đóng QR khi chưa trả tiền ⇒ huỷ đơn) | `POST/GET /api/auth/customer/orders/:hdksMa/payment`, `POST /api/auth/customer/orders/:hdksMa/cancel`, `POST /api/webhook/sepay/ks/:ksMa/:nhgMa` | `/phong/:phongMa` (QR ngay sau khi đặt), `/tai-khoan/don-hang`, `/tai-khoan/don-hang/:hdksMa` (hộp thoại QR) | `implemented` |
| `UC-KH-GIA-01` | Giá khách thấy = giá khách trả (giá nhập + phí sàn, không làm tròn nghìn) | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:ma`, `GET /api/gia-phong/cau-hinh`, `GET /api/duyet-phong/:id/chi-tiet` | `/phong`, `/phong/:phongMa`, lịch giá `/hotel/*`, `/admin/duyet-phong` | `implemented` |
| `UC-KH-DANHGIA-01` | Khách đánh giá phòng + dịch vụ của đơn đã thanh toán (mỗi mục một lần), kèm tối đa 5 ảnh; nhận xét công khai ngay | `GET/POST /api/auth/customer/orders/:hdksMa/danh-gia`, `POST …/danh-gia/phong/:phongMa/hinh-anh`, `…/danh-gia/dichvu/:dvksMa/hinh-anh`, `GET /api/cong-khai/phong/:phongMa/danh-gia`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` | `/tai-khoan/don-hang/:hdksMa`, `/phong/:phongMa`, `/khachsan/:ksMa` | `draft` |
| `UC-KH-DANHGIA-02` | Khách đánh giá vệ sinh + phục vụ của khách sạn (2 mục riêng), kèm tối đa 5 ảnh | `POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi`, `POST …/tieu-chi/:loai/hinh-anh`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` | `/tai-khoan/don-hang/:hdksMa`, `/khachsan/:ksMa` | `draft` |
| `UC-ADM-PHISAN-01` | Sàn lập phiếu thu phí sàn theo hạn 15 ngày của từng đơn, cấu hình tài khoản nhận phí + webhook SePay | `GET /api/phi-san`, `GET /api/phi-san/tong-hop`, `POST /api/phi-san/chot`, `GET /api/phi-san/:ttpsMa`, `GET /api/phi-san/:ttpsMa/don`; `GET/POST /api/tai-khoan-nhan-tien-san`, `GET/PUT/DELETE /api/tai-khoan-nhan-tien-san/:nhgMa`, `PUT …/mac-dinh`, `PUT …/secret`; `POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa` | `/admin/phi-san`, `/admin/phi-san/:ttpsMa`, `/admin/tai-khoan-nhan-tien-san` | `implemented` |
| `UC-KS-PHISAN-01` | Khách sạn trả phí sàn trong 15 ngày (hoặc trả sớm bằng “Trả ngay”), quét VietQR, webhook tự xác nhận | `GET /api/phi-san-ks`, `GET /api/phi-san-ks/tong-hop`, `POST /api/phi-san-ks/lap-phieu`, `GET /api/phi-san-ks/:ttpsMa`, `GET /api/phi-san-ks/:ttpsMa/don` | `/hotel/phi-san`, `/hotel/phi-san/:ttpsMa` | `implemented` |
