-- 030_sua_gia_phong_p0000140.sql
-- DML (KHÔNG đổi cấu trúc): hạ trần bán của phòng đại diện `P0000140` ("Phòng Phổ Thông",
-- khách sạn KS00000002) từ **6 suất** về **5 suất** — đúng số phòng vật lý con
-- AA.105–AA.109 (P0000141–P0000145).
--
-- Vì sao: `gia_phong.so_luong` là **trần bán** của (phòng, khung giờ) cho mọi ngày dòng
-- giá phủ (docs/YEU_CAU_KY_THUAT.md §7.16 TON-05). Khai 6 suất trong khi chỉ có 5 phòng
-- vật lý khiến hệ thống **chặn bán** và báo lỗi cấu hình — không thể gán đủ 6 phòng.
-- Hạ về 5 là mức trần thật, không làm mất doanh thu nào đang có.
--
-- Phạm vi: đúng 1 dòng hiện có — `gp_id 17320` (khung giờ `KG00000003` "Qua đêm",
-- giá 5.000.000, hiệu lực từ 2026-12-18, không có ngày kết thúc).
-- Các dòng còn lại của P0000140 đã ≤ 5 nên file này không đụng tới.
--
-- KHÔNG xử lý trong file này: dòng `gp_id 17291` có `gp_ngaybatdau` (2026-12-14) **lớn hơn**
-- `gp_ngayketthuc` (2026-12-13). Dòng đó không phủ ngày nào nên **không ảnh hưởng** giá bán;
-- muốn dọn thì chủ khách sạn sửa/xoá trong màn bảng giá (`PhongBangGiaSection`), không tự
-- đoán ngày đúng.
--
-- Dữ liệu thật ⇒ AI KHÔNG tự chạy (DB-RO-02..05): chỉ chạy khi chủ khách sạn đồng ý.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/030_sua_gia_phong_p0000140.sql

BEGIN;

-- 1) Xem trước: các dòng vượt trần (kỳ vọng đúng 1 dòng, gp_id 17320, so_luong 6).
--    SELECT gp_id, kg_ma, so_luong, gp_giathue,
--           TO_CHAR(gp_ngaybatdau, 'YYYY-MM-DD') AS tu_ngay,
--           TO_CHAR(gp_ngayketthuc, 'YYYY-MM-DD') AS den_ngay
--      FROM gia_phong
--     WHERE phong_ma = 'P0000140' AND COALESCE(so_luong, 1) > 5;

-- 2) Hạ trần về đúng số phòng vật lý.
UPDATE gia_phong
   SET so_luong = 5
 WHERE phong_ma = 'P0000140'
   AND so_luong > 5;

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY
-- ============================================================
-- 1) Không còn dòng nào vượt trần (kỳ vọng 0):
--    SELECT count(*) FROM gia_phong
--     WHERE phong_ma = 'P0000140' AND COALESCE(so_luong, 1) > 5;
-- 2) Số phòng vật lý thật của nhóm (kỳ vọng 5):
--    SELECT count(*) FROM phong
--     WHERE nhom_phong_ma = (SELECT nhom_phong_ma FROM phong WHERE phong_ma = 'P0000140')
--       AND is_dai_dien IS NOT TRUE;
-- 3) Bảng giá hiện tại của phòng (đối soát bằng mắt):
--    SELECT gp_id, kg_ma, so_luong, gp_giathue,
--           TO_CHAR(gp_ngaybatdau, 'YYYY-MM-DD') AS tu_ngay,
--           TO_CHAR(gp_ngayketthuc, 'YYYY-MM-DD') AS den_ngay
--      FROM gia_phong WHERE phong_ma = 'P0000140' ORDER BY gp_id;
