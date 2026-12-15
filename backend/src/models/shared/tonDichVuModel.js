// src/models/shared/tonDichVuModel.js
const db = require('../../config/db');

/**
 * Bảng `dichvutonngay` được **cả** trang khách (`phongCongKhaiService`) và trang khách sạn
 * (`dichVuKSService`) đọc ⇒ đặt ở `models/shared` thay vì lặp SQL ở hai nơi.
 * Chỉ SQL + map row (BE-MD-01); không nghiệp vụ.
 */
const TonDichVuModel = {
  /**
   * Các dòng tồn của **nhiều** dịch vụ trong khoảng ngày — một truy vấn, không N+1.
   * Ngày trả dạng chuỗi `YYYY-MM-DD` (`TO_CHAR`) để không lệch múi giờ như `getGiaMacDinh`.
   *
   * @param {string[]} dvksMaList mã các dịch vụ
   * @param {string} tuNgay `YYYY-MM-DD`
   * @param {string} denNgay `YYYY-MM-DD`
   * @returns {Promise<Array<{dvks_ma:string, ngay:string, con_lai:number}>>}
   */
  getTheoKhoang: async (dvksMaList = [], tuNgay, denNgay) => {
    const maList = Array.from(new Set(dvksMaList.filter(Boolean)));
    if (!maList.length) return [];

    const { rows } = await db.query(
      `SELECT dvks_ma, TO_CHAR(dvtn_ngay, 'YYYY-MM-DD') AS ngay, dvtn_conlai AS con_lai
         FROM dichvutonngay
        WHERE dvks_ma = ANY($1)
          AND dvtn_ngay BETWEEN $2 AND $3
        ORDER BY dvks_ma ASC, dvtn_ngay ASC
        LIMIT 5000`,
      [maList, tuNgay, denNgay]
    );
    return rows;
  },
};

module.exports = TonDichVuModel;
