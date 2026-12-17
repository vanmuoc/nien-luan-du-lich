// src/services/khachsan/giaPhongService.js
const db = require('../../config/db');
const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const { TEN_DOT_MAC_DINH, STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { applyMacDinhSave, findCoverNext, planMacDinhSave } = require('../../shared/utils/giaMacDinh');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');

/** `dd/mm/yyyy` cho message lỗi. */
function formatVnDate(ngay) {
  const [year, month, day] = formatDateOnly(ngay).split('-');
  return `${day}/${month}/${year}`;
}

/** Phòng đại diện thì thao tác áp cho cả nhóm, ngược lại chỉ phòng đó. */
async function resolveTargetRooms(client, phongMa) {
  const room = await GiaPhongModel.getRoomGroup(phongMa, client);
  if (room?.is_dai_dien && room?.nhom_phong_ma) {
    return GiaPhongModel.getGroupRoomIds(room.nhom_phong_ma, client);
  }
  return [phongMa];
}

async function requireOwnedRoom(ksMa, phongMa, client = db) {
  const room = await GiaPhongModel.findOwnedRoom(phongMa, ksMa, client);
  if (!room) throw AppError.notFound('Không tìm thấy phòng');
  return room;
}

const GiaPhongService = {
  /**
   * Cấu hình giá của một phòng: giá mặc định, đợt giá, lịch sử và % chiết khấu sàn.
   *
   * `giaMacDinh` lấy **dòng đang mở** của từng khung giờ (dòng mà lần lưu kế
   * tiếp sẽ sửa/đóng), không chỉ dòng đang hiệu lực hôm nay — nhờ vậy giá hẹn
   * áp dụng trong tương lai vẫn hiện ra kèm `gp_ngaybatdau` để giao diện báo
   * "chờ áp dụng". Khung giờ không có dòng mở nào thì lấy dòng đang hiệu lực.
   */
  getCauHinhGia: async (ksMa, phongMa) => {
    const room = await requireOwnedRoom(ksMa, phongMa);

    const [openRows, hienTaiRows, lichSuGia, chiecKhauPhanTram] = await Promise.all([
      GiaPhongModel.listOpenMacDinhByRooms([phongMa]),
      GiaPhongModel.getGiaMacDinh(phongMa, formatDateOnly()),
      GiaPhongModel.getLichSuGia(phongMa),
      GiaPhongModel.getChiecKhauPhanTram(room.ndv_ma, STMDTL_MAC_DINH),
    ]);

    const soLuongMacDinh =
      room.is_dai_dien && room.nhom_phong_ma
        ? Math.max((await GiaPhongModel.getGroupRoomIds(room.nhom_phong_ma)).length - 1, 1)
        : 1;

    const theoKhungGio = new Map();
    const chuanHoa = (row) => ({
      ...row,
      gp_ngaybatdau: row.gp_ngaybatdau ? formatDateOnly(row.gp_ngaybatdau) : null,
    });
    for (const row of hienTaiRows) theoKhungGio.set(row.kg_ma, chuanHoa(row));
    for (const row of openRows) theoKhungGio.set(row.kg_ma, chuanHoa(row));

    // Mỗi dòng giá trả về **hai** con số: `gp_giathue` = khách sạn nhận, `gp_giakhachtra` =
    // khách trả (đã cộng phí sàn). Cùng công thức với trang khách để không lệch số
    // (UC-KH-GIA-01); FE chỉ hiển thị, không tự cộng phí.
    const themGiaKhachTra = (row) => ({
      ...row,
      gp_giakhachtra: giaKhachTra(row.gp_giathue, chiecKhauPhanTram),
    });
    const lichSuGiaCoPhi = lichSuGia.map(themGiaKhachTra);

    return {
      giaMacDinh: Array.from(theoKhungGio.values()).map((row) => ({
        ...themGiaKhachTra(row),
        so_luong: soLuongMacDinh,
      })),
      cacDotGia: lichSuGiaCoPhi.filter((row) => row.gp_ten_dot !== TEN_DOT_MAC_DINH),
      lichSuGia: lichSuGiaCoPhi,
      chiecKhauPhanTram,
    };
  },

  /**
   * Lưu bảng giá mặc định cho các khung giờ có nhập giá.
   *
   * - Khung giờ không gửi lên (bỏ khỏi bảng hoặc để trống giá) **giữ nguyên**
   *   giá đang áp dụng — chỉ ghi đúng các khung giờ có trong `dataArray`.
   * - Luật chọn theo **dòng phủ ngày áp dụng** (`planMacDinhSave`): dòng phủ bắt
   *   đầu đúng ngày ⇒ ghi đè số tiền; bắt đầu trước ⇒ tách rồi chèn dòng mới; chưa
   *   có dòng phủ mà có dòng hẹn bắt đầu sau đó ⇒ **chèn giá bán trước**, giữ nguyên
   *   dòng hẹn. Nhờ vậy phòng chỉ có giá hẹn tương lai vẫn có giá hiệu lực hôm nay.
   * - Ngày áp dụng trước hôm nay ⇒ `422` (không sửa lịch sử giá đã bán).
   *
   * Toàn bộ phòng trong một transaction: lỗi giữa chừng thì rollback hết.
   *
   * @returns {Promise<{so_khung_gio:number, so_chen_truoc:number,
   *   so_ghi_de:number, so_tach:number}>}
   */
  saveGiaMacDinh: async (ksMa, phongMa, dataArray, ngayBatDau) => {
    await requireOwnedRoom(ksMa, phongMa);

    const homNay = formatDateOnly();
    const ngayApDung = formatDateOnly(ngayBatDau);
    if (ngayApDung < homNay) {
      throw AppError.validation([
        {
          field: 'ngayBatDau',
          message: `Ngày áp dụng phải từ hôm nay (${formatVnDate(homNay)}) trở đi.`,
        },
      ]);
    }

    // Một khung giờ chỉ ghi một lần dù payload lỡ gửi trùng.
    const theoKhungGio = new Map();
    for (const item of dataArray) theoKhungGio.set(item.kg_ma, item);
    const danhSachGia = [...theoKhungGio.values()];

    const ketQua = {
      so_khung_gio: danhSachGia.length,
      so_chen_truoc: 0,
      so_ghi_de: 0,
      so_tach: 0,
    };

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);
      const soLuongMacDinh = Math.max(targetRooms.length - 1, 1);

      for (const currentPhongMa of targetRooms) {
        const soLuong = currentPhongMa === phongMa ? soLuongMacDinh : 1;

        // Một lượt đọc dòng giá còn liên quan cho cả phòng, chia theo khung giờ.
        const rows = await GiaPhongModel.listMacDinhTuNgay([currentPhongMa], ngayApDung, client);
        const rowsTheoKg = new Map();
        for (const row of rows) {
          if (!rowsTheoKg.has(row.kg_ma)) rowsTheoKg.set(row.kg_ma, []);
          rowsTheoKg.get(row.kg_ma).push(row);
        }

        for (const item of danhSachGia) {
          const { cover, next } = findCoverNext(rowsTheoKg.get(item.kg_ma), ngayApDung);
          const plan = planMacDinhSave({
            cover,
            nextStart: next?.gp_ngaybatdau,
            ngayApDung,
            today: homNay,
          });

          await applyMacDinhSave(GiaPhongModel, client, {
            phong_ma: currentPhongMa,
            kg_ma: item.kg_ma,
            ngay_ap_dung: ngayApDung,
            gp_giathue: item.gp_giathue,
            so_luong: soLuong,
            plan,
          });

          // Đếm theo phòng được yêu cầu (phòng đại diện), không nhân theo nhóm.
          if (currentPhongMa === phongMa) {
            if (plan.action === 'insert_before') ketQua.so_chen_truoc += 1;
            else if (plan.action === 'overwrite') ketQua.so_ghi_de += 1;
            else if (plan.action === 'replace') ketQua.so_tach += 1;
          }
        }
      }

      await client.query('COMMIT');
      return ketQua;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Lưu một đợt giá đặc biệt cho phòng (và các phòng cùng nhóm nếu là đại diện). */
  saveDotGia: async (ksMa, phongMa, data) => {
    await requireOwnedRoom(ksMa, phongMa);

    const { ten_dot, ngay_bat_dau, ngay_ket_thuc, chi_tiet } = data;
    if (!chi_tiet.length) {
      throw AppError.validation([{ field: 'data.chi_tiet', message: 'Cần ít nhất một mức giá' }]);
    }
    if (new Date(ngay_ket_thuc) < new Date(ngay_bat_dau)) {
      throw AppError.validation([
        { field: 'data.ngay_ket_thuc', message: 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu' },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);

      for (const currentPhongMa of targetRooms) {
        const overlap = await GiaPhongModel.checkOverlapDotGia(
          client,
          currentPhongMa,
          ngay_bat_dau,
          ngay_ket_thuc
        );
        if (overlap) {
          throw new AppError(
            'DUPLICATE_RESOURCE',
            409,
            'Đã có đợt giá trùng ngày cho phòng này, vui lòng chọn ngày khác'
          );
        }
      }

      if (await GiaPhongModel.checkTrungTenDot(client, phongMa, ten_dot)) {
        throw AppError.duplicate(`Đã tồn tại đợt giá tên "${ten_dot}"`);
      }

      for (const currentPhongMa of targetRooms) {
        for (const item of chi_tiet) {
          await GiaPhongModel.insertDotGia(client, {
            phong_ma: currentPhongMa,
            kg_ma: item.kg_ma,
            gp_giathue: item.gp_giathue,
            ten_dot,
            ngay_bat_dau,
            ngay_ket_thuc,
          });
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Xóa một đợt giá theo tên (không cho xóa giá mặc định). */
  deleteDotGia: async (ksMa, phongMa, tenDot) => {
    await requireOwnedRoom(ksMa, phongMa);
    if (tenDot === TEN_DOT_MAC_DINH) {
      throw AppError.validation([
        { field: 'tenDot', message: 'Không thể xóa giá mặc định, hãy lưu bảng giá mới' },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);
      const deleted = await GiaPhongModel.deleteByTenDot(client, targetRooms, tenDot);
      if (!deleted) throw AppError.notFound('Không tìm thấy đợt giá cần xóa');
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = GiaPhongService;
