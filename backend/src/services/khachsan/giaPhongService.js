// src/services/khachsan/giaPhongService.js
const db = require('../../config/db');
const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const { TEN_DOT_MAC_DINH, STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly, previousDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { planMacDinhSave } = require('../../shared/utils/giaMacDinh');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');

/** Ngày (YYYY-MM-DD) liền trước `ngay`, dùng để đóng dòng giá cũ. */
function previousDay(ngay) {
  return previousDateOnly(ngay);
}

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
   * - Dòng đang mở nhưng chưa có hiệu lực (bắt đầu từ hôm nay/tương lai) được
   *   **ghi đè số tiền**, giữ nguyên ngày bắt đầu (xem `planMacDinhSave`).
   * - Dòng đã có hiệu lực từ quá khứ: đóng bằng ngày liền trước ngày áp dụng
   *   rồi chèn dòng mới; ngày áp dụng không sau ngày bắt đầu ⇒ `422`.
   *
   * Toàn bộ phòng trong một transaction: lỗi giữa chừng thì rollback hết.
   */
  saveGiaMacDinh: async (ksMa, phongMa, dataArray, ngayBatDau) => {
    await requireOwnedRoom(ksMa, phongMa);

    const homNay = formatDateOnly();

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);
      const soLuongMacDinh = Math.max(targetRooms.length - 1, 1);

      for (const currentPhongMa of targetRooms) {
        const soLuong = currentPhongMa === phongMa ? soLuongMacDinh : 1;

        for (const item of dataArray) {
          const open = await GiaPhongModel.getOpenMacDinhByKg(
            client,
            currentPhongMa,
            item.kg_ma
          );
          const action = planMacDinhSave({
            openStart: open?.gp_ngaybatdau,
            ngayApDung: ngayBatDau,
            today: homNay,
          });

          if (action === 'conflict') {
            throw AppError.validation([
              {
                field: 'ngayBatDau',
                message:
                  `Ngày áp dụng phải sau ngày bắt đầu của giá hiện tại ` +
                  `(${formatVnDate(open.gp_ngaybatdau)}). ` +
                  `Chọn từ ${formatVnDate(nextDateOnly(open.gp_ngaybatdau))} trở đi.`,
              },
            ]);
          }

          if (action === 'overwrite') {
            await GiaPhongModel.updateMacDinhGia(client, {
              gp_id: open.gp_id,
              gp_giathue: item.gp_giathue,
              so_luong: soLuong,
            });
            continue;
          }

          if (action === 'replace') {
            await GiaPhongModel.closeOpenMacDinhByKg(
              client,
              currentPhongMa,
              item.kg_ma,
              previousDay(ngayBatDau)
            );
          }

          await GiaPhongModel.insertMacDinh(client, {
            phong_ma: currentPhongMa,
            kg_ma: item.kg_ma,
            gp_giathue: item.gp_giathue,
            ngay_bat_dau: ngayBatDau,
            so_luong: soLuong,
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
