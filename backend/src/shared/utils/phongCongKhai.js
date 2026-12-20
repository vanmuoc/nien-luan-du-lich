// src/shared/utils/phongCongKhai.js
/**
 * Quy tắc "phòng nào là một phòng bán được" (UC-KH-PHONG-01 §2).
 *
 * Mỗi dòng `phong` thuộc đúng một trong ba loại:
 * 1. Phòng đại diện của nhóm — `is_dai_dien = TRUE`; bán đại diện cho cả nhóm.
 * 2. Phòng độc lập — `nhom_phong_ma IS NULL`; không thuộc nhóm nào nên tự bán riêng.
 * 3. Phòng vật lý của nhóm — `nhom_phong_ma` trỏ tới nhóm **còn** phòng đại diện;
 *    KHÔNG bán riêng, khách chỉ thấy phòng đại diện của nhóm.
 * Nhóm không còn phòng đại diện (dữ liệu cũ) được coi là phòng độc lập.
 *
 * Cùng một điều kiện phải dùng ở ba nơi, nếu lệch nhau thì phòng đã duyệt vẫn
 * không hiện với khách (lỗi phát hiện 15/12/2026):
 * - `models/khachsan/phongModel.js` — danh sách phòng của khách sạn (`chiChon`);
 * - `models/san/duyetPhongModel.js` — danh sách phòng sàn duyệt;
 * - `models/khachhang/phongCongKhaiModel.js` — trang khách (thêm điều kiện duyệt).
 *
 * Thứ tự "trạng thái mới nhất" là `thoigian DESC, id DESC`, giống mọi truy vấn
 * `chi_tiet_tt_duyet_phong` khác trong repo (`thoigian` cho phép NULL).
 */

const { khongVoHieu } = require('./phongVohieu');

const TTDP_DA_DUYET = 'TTDP03';

/** Phòng đại diện của nhóm **hoặc** phòng độc lập (alias bảng `phong` phải là `p`). */
const WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP = `(p.is_dai_dien = TRUE
      OR p.nhom_phong_ma IS NULL
      OR NOT EXISTS (
           SELECT 1 FROM phong dai
            WHERE dai.nhom_phong_ma = p.nhom_phong_ma
              AND dai.is_dai_dien = TRUE
         ))`;

/**
 * Điều kiện trên, trạng thái duyệt mới nhất của chính phòng là `TTDP03`, **và** phòng không
 * bị vô hiệu **toàn bộ** hôm nay (`VH-03`, `VH-10`: mọi khung giờ của khách sạn đều vô hiệu).
 *
 * `khongVoHieu` = phủ định của `voHieuCaPhong` nên **chỉ** ẩn khi hết mọi khung giờ; vô hiệu
 * một vài khung giờ thì nhóm vẫn hiện, đúng khung giờ đó có `con_lai = 0` (“Hết” — `VH-09`).
 * Với phòng vật lý của nhóm còn đại diện, khách không thấy dòng đó nên vô hiệu vài phòng con
 * chỉ làm `con_lai` giảm (`VH-05`).
 */
const WHERE_PHONG_CONG_KHAI = `${WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP}
  AND (SELECT c.ttdp_ma
         FROM chi_tiet_tt_duyet_phong c
        WHERE c.phong_ma = p.phong_ma
        ORDER BY c.thoigian DESC, c.id DESC
        LIMIT 1) = '${TTDP_DA_DUYET}'
  AND ${khongVoHieu('p', 'CURRENT_DATE')}`;

module.exports = {
  TTDP_DA_DUYET,
  WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP,
  WHERE_PHONG_CONG_KHAI,
};
