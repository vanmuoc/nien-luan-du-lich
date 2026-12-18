-- 038_du_lieu_kiem_thong_ke_danh_gia.down.sql
-- Dọn dữ liệu kiểm thử của 038 (chỉ xoá dòng gắn nhãn '__KIEM_TK__').

DELETE FROM danhgiaphong WHERE dgp_noidung LIKE '__KIEM_TK__%';
DELETE FROM danhgiadichvuks WHERE dgdv_ks_noidung LIKE '__KIEM_TK__%';
DELETE FROM danhgiakhachsan WHERE dgks_noidung LIKE '__KIEM_TK__%';
