-- 047_du_lieu_kiem_chi_tiet_don.down.sql
-- Dọn dữ liệu kiểm thử của 047 (chỉ xoá dòng gắn nhãn '__KIEM_CTD__').
-- Ảnh của nhận xét phòng tự xoá theo khoá ngoại ON DELETE CASCADE.

DELETE FROM danhgiaphong WHERE dgp_noidung LIKE '__KIEM_CTD__%';
DELETE FROM danhgiakhachsan WHERE dgks_noidung LIKE '__KIEM_CTD__%';
DELETE FROM danhgiadichvuks WHERE dgdv_ks_noidung LIKE '__KIEM_CTD__%';
