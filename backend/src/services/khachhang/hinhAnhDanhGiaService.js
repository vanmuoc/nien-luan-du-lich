// src/services/khachhang/hinhAnhDanhGiaService.js
const db = require('../../config/db');
const HinhAnhDanhGiaModel = require('../../models/khachhang/hinhAnhDanhGiaModel');
const DanhGiaService = require('./danhGiaService');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { MAX_ANH } = require('../../shared/utils/danhGia');

const PAD = 7;

/** Bảng ảnh: tên bảng/cột mã + tiền tố mã (chỉ hằng số nội bộ, BE-GEN-02). */
const MA_ANH = {
  phong: { table: 'hinhanhdanhgiaphong', cot: 'hinhdgp_ma', prefix: 'ADP' },
  dichvu: { table: 'hinhanhdanhgiadichvuks', cot: 'hinhdgdv_ma', prefix: 'ADV' },
  tieuchi: { table: 'hinhanhdanhgiakhachsan', cot: 'hinhdgks_ma', prefix: 'AKS' },
};

function assertImages(images) {
  if (!Array.isArray(images) || images.length === 0) {
    throw AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }]);
  }
  if (images.length > MAX_ANH) {
    throw AppError.validation([
      { field: 'images', message: `Mỗi nhận xét tối đa ${MAX_ANH} ảnh` },
    ]);
  }
}

/** Chặn ảnh thứ 6 trở đi của cùng một nhận xét (`DG-12`, `DG-13`). */
function assertConCho(soDaCo, soGuiThem) {
  if (soDaCo + soGuiThem > MAX_ANH) {
    throw AppError.validation([
      { field: 'images', message: `Mỗi nhận xét tối đa ${MAX_ANH} ảnh` },
    ]);
  }
}

/**
 * Gắn ảnh vào **một** nhận xét đã có (DG-13): mở transaction, khoá dòng nhận xét
 * (`FOR UPDATE`), đếm ảnh hiện có rồi mới ghi. Hai lần gửi song song không vượt 5 ảnh.
 */
async function themAnh(images, { timNhanXet, demAnh, chenAnh }) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const nhanXet = await timNhanXet(client);
    if (!nhanXet) throw AppError.notFound('Không tìm thấy nhận xét');

    const daCo = await demAnh(client, nhanXet);
    assertConCho(daCo.length, images.length);

    for (const [index, image] of images.entries()) {
      await chenAnh(client, nhanXet, image, daCo.length + index);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Trả đúng một mục trong `getCuaDon` sau khi thêm ảnh (UC §5: trả mục đó kèm `hinh_anh[]`). */
async function traMuc(khMa, hdksMa, chon) {
  const data = await DanhGiaService.getCuaDon(khMa, hdksMa);
  return chon(data);
}

/**
 * Ảnh của nhận xét đánh giá (DG-12, DG-13) — UC-KH-DANHGIA-01/02.
 * Ảnh không bắt buộc; chỉ thêm được vào nhận xét đã tồn tại, tối đa 5 ảnh/nhận xét.
 */
const HinhAnhDanhGiaService = {
  /** Gắn ảnh vào nhận xét **phòng** của chính khách trong token. */
  themAnhPhong: async (khMa, hdksMa, phongMa, images) => {
    assertImages(images);

    await themAnh(images, {
      timNhanXet: async (client) => {
        const { rows } = await client.query(
          `SELECT g.hdks_ma, g.phong_ma, g.dgp_thoidiem::text AS dgp_thoidiem
             FROM danhgiaphong g
             JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
            WHERE h.kh_ma = $1 AND g.hdks_ma = $2 AND g.phong_ma = $3
            ORDER BY g.dgp_thoidiem DESC
            LIMIT 1
            FOR UPDATE OF g`,
          [khMa, hdksMa, phongMa]
        );
        return rows[0] || null;
      },
      demAnh: (client, nhanXet) =>
        HinhAnhDanhGiaModel.listTheoPhong(client, {
          hdksMa,
          phongMa,
          dgpThoidiem: nhanXet.dgp_thoidiem,
        }),
      chenAnh: async (client, nhanXet, image, soThuTu) => {
        await HinhAnhDanhGiaModel.insertPhong(client, {
          ma: await nextCodeWithLock(
            client,
            MA_ANH.phong.prefix,
            MA_ANH.phong.table,
            MA_ANH.phong.cot,
            PAD
          ),
          hdksMa,
          phongMa,
          thoiDiem: nhanXet.dgp_thoidiem,
          link: image.link,
          mota: image.mota,
          soThuTu,
        });
      },
    });

    return traMuc(khMa, hdksMa, (data) =>
      (data.phong || []).find((item) => item.phong_ma === phongMa)
    );
  },

  /** Gắn ảnh vào nhận xét **dịch vụ** — cùng luật với ảnh phòng. */
  themAnhDichVu: async (khMa, hdksMa, dvksMa, images) => {
    assertImages(images);

    await themAnh(images, {
      timNhanXet: async (client) => {
        const { rows } = await client.query(
          `SELECT g.hdks_ma, g.dvks_ma, g.dgdv_ks_thoidiem::text AS dgdv_ks_thoidiem
             FROM danhgiadichvuks g
             JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
            WHERE h.kh_ma = $1 AND g.hdks_ma = $2 AND g.dvks_ma = $3
            ORDER BY g.dgdv_ks_thoidiem DESC
            LIMIT 1
            FOR UPDATE OF g`,
          [khMa, hdksMa, dvksMa]
        );
        return rows[0] || null;
      },
      demAnh: (client, nhanXet) =>
        HinhAnhDanhGiaModel.listTheoDichVu(client, {
          hdksMa,
          dvksMa,
          dgdvThoidiem: nhanXet.dgdv_ks_thoidiem,
        }),
      chenAnh: async (client, nhanXet, image, soThuTu) => {
        await HinhAnhDanhGiaModel.insertDichVu(client, {
          ma: await nextCodeWithLock(
            client,
            MA_ANH.dichvu.prefix,
            MA_ANH.dichvu.table,
            MA_ANH.dichvu.cot,
            PAD
          ),
          hdksMa,
          dvksMa,
          thoiDiem: nhanXet.dgdv_ks_thoidiem,
          link: image.link,
          mota: image.mota,
          soThuTu,
        });
      },
    });

    return traMuc(khMa, hdksMa, (data) =>
      (data.dichVu || []).find((item) => item.dvks_ma === dvksMa)
    );
  },

  /** Gắn ảnh vào nhận xét **vệ sinh/phục vụ** đã có (`loai` = `VESINH`/`PHUCVU`). */
  themAnhTieuChi: async (khMa, hdksMa, loai, images) => {
    assertImages(images);

    await themAnh(images, {
      timNhanXet: async (client) => {
        const { rows } = await client.query(
          `SELECT g.hdks_ma, g.dgks_loai
             FROM danhgiakhachsan g
             JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
            WHERE h.kh_ma = $1 AND g.hdks_ma = $2 AND g.dgks_loai = $3
            LIMIT 1
            FOR UPDATE OF g`,
          [khMa, hdksMa, loai]
        );
        return rows[0] || null;
      },
      demAnh: (client) => HinhAnhDanhGiaModel.listTheoTieuChi(client, { hdksMa, loai }),
      chenAnh: async (client, nhanXet, image, soThuTu) => {
        await HinhAnhDanhGiaModel.insertTieuChi(client, {
          ma: await nextCodeWithLock(
            client,
            MA_ANH.tieuchi.prefix,
            MA_ANH.tieuchi.table,
            MA_ANH.tieuchi.cot,
            PAD
          ),
          hdksMa,
          loai,
          link: image.link,
          mota: image.mota,
          soThuTu,
        });
      },
    });

    return traMuc(khMa, hdksMa, (data) =>
      (data.tieuChi || []).find((item) => item.loai === loai)
    );
  },
};

module.exports = HinhAnhDanhGiaService;
