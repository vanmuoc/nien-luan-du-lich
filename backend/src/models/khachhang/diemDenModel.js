// src/models/khachhang/diemDenModel.js
const db = require('../../config/db');
const { WHERE_PHONG_CONG_KHAI } = require('../../shared/utils/phongCongKhai');

/**
 * Gợi ý điểm đến của thanh tìm kiếm phòng (UC-KH-TIMKIEM-01 §5).
 *
 * Chỉ trả tỉnh/thành và khách sạn **đang có ít nhất một phòng công khai** — gợi ý một nơi
 * không có phòng nào chỉ làm khách bấm vào rồi gặp danh sách rỗng.
 * `so_phong` đếm theo đúng quy tắc `WHERE_PHONG_CONG_KHAI` (phòng đại diện/độc lập đã duyệt).
 *
 * Model chỉ SQL + trả rows thô; việc bỏ dấu, lọc theo từ khoá và cắt số mục nằm ở service.
 */
const DiemDenModel = {
  /** Tỉnh/thành có phòng công khai, kèm số phòng. */
  listTinhCoPhong: async () => {
    const { rows } = await db.query(
      `SELECT tinh.th_ma AS ma, tinh.th_ten AS ten,
              COUNT(DISTINCT p.phong_ma)::int AS so_phong
         FROM tinh
         JOIN xa ON xa.th_ma = tinh.th_ma
         JOIN dia_chi dc ON dc.xa_ma = xa.xa_ma
         JOIN khachsan ks ON ks.dc_ma = dc.dc_ma
         JOIN khu k ON k.ks_ma = ks.ks_ma
         JOIN tang t ON t.khu_ma = k.khu_ma
         JOIN phong p ON p.tang_stt = t.tang_stt
        WHERE ${WHERE_PHONG_CONG_KHAI}
        GROUP BY tinh.th_ma, tinh.th_ten
        ORDER BY tinh.th_ten ASC, tinh.th_ma ASC
        LIMIT 100`
    );
    return rows;
  },

  /** Khách sạn có phòng công khai, kèm tỉnh/thành (có thể `null`) và số phòng. */
  listKhachSanCoPhong: async () => {
    const { rows } = await db.query(
      `SELECT ks.ks_ma AS ma, ks.ks_ten AS ten, tinh.th_ten AS th_ten,
              COUNT(DISTINCT p.phong_ma)::int AS so_phong
         FROM khachsan ks
         JOIN khu k ON k.ks_ma = ks.ks_ma
         JOIN tang t ON t.khu_ma = k.khu_ma
         JOIN phong p ON p.tang_stt = t.tang_stt
         LEFT JOIN dia_chi dc ON dc.dc_ma = ks.dc_ma
         LEFT JOIN xa ON xa.xa_ma = dc.xa_ma
         LEFT JOIN tinh ON tinh.th_ma = xa.th_ma
        WHERE ${WHERE_PHONG_CONG_KHAI}
        GROUP BY ks.ks_ma, ks.ks_ten, tinh.th_ten
        ORDER BY ks.ks_ten ASC, ks.ks_ma ASC
        LIMIT 500`
    );
    return rows;
  },
};

module.exports = DiemDenModel;
