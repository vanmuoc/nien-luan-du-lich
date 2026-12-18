// src/components/hotel/datphong/KhoiDichVuDon.jsx
import { formatNgay, formatTien } from '../../../utils/donDatPhong';
import TheMuc from './TheMuc';

const COT = [
  { key: 'ngay', nhan: 'Ngày' },
  { key: 'ten', nhan: 'Dịch vụ' },
  { key: 'luot', nhan: 'Lượt', so: true },
  { key: 'daDung', nhan: 'Đã dùng', so: true },
  { key: 'dongia', nhan: 'Đơn giá', so: true },
  { key: 'ksNhan', nhan: 'KS nhận', so: true },
  { key: 'thanhTien', nhan: 'Thành tiền', so: true },
];

/**
 * Khối "Dịch vụ đã đặt" của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01).
 *
 * Chỉ nhận props, không gọi API (FE-CP-01). Cột "Đã dùng" chỉ hiện **số lượt**, không
 * lộ ghi chú khách sạn ghi nhận (`DVCI-10`).
 *
 * @param {{don:object}} props
 */
const KhoiDichVuDon = ({ don }) => {
  const dong = Array.isArray(don?.dichVu) ? don.dichVu : [];

  return (
    <TheMuc
      tieuDe="Dịch vụ đã đặt"
      icon="room_service"
      phuDe={dong.length ? `${dong.length} dòng` : ''}
    >
      {dong.length ? (
        <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <caption className="sr-only">Các dòng dịch vụ của đơn</caption>
            <thead>
              <tr className="bg-surface-container-low text-on-surface">
                {COT.map((item) => (
                  <th
                    key={item.key}
                    scope="col"
                    className={`border-b border-outline-variant/60 px-3 py-2 font-semibold ${
                      item.so ? 'text-right' : 'text-left'
                    }`}
                  >
                    {item.nhan}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dong.map((row, index) => {
                const soLuot = Number(row.so_luot ?? row.so_luong ?? 0);
                const daDung = Number(row.da_dung ?? 0);
                return (
                  <tr key={`${row.dvks_ma}-${row.ngay}-${index}`}>
                    <td className="border-b border-outline-variant/40 px-3 py-2 tabular-nums text-on-surface">
                      {formatNgay(row.ngay)}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-on-surface">
                      {row.dvks_ten || row.dvks_ma}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface">
                      {soLuot}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface-variant">
                      {`${daDung}/${soLuot}`}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface">
                      {formatTien(row.dongia)}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface-variant">
                      {formatTien(row.giathue)}
                    </td>
                    <td className="border-b border-outline-variant/40 px-3 py-2 text-right font-semibold tabular-nums text-on-surface">
                      {formatTien(row.thanh_tien)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
          Đơn không kèm dịch vụ nào.
        </p>
      )}
    </TheMuc>
  );
};

export default KhoiDichVuDon;
