import { formatVnd } from "./phongShared";
import { moTaPhong } from "../../../utils/nhanPhong";

/**
 * Chi tiết giá của **một khung giờ** cho các phòng đang chọn.
 * Dùng chung cho popover desktop và khối mở rộng trên mobile.
 */
const BulkGiaRoomDetail = ({
  rooms = [],
  giaTheoPhong,
  kgMa,
  giaMoi = 0,
  highlightMa = "",
  onHighlight,
}) => {
  const rows = rooms.map((room) => ({
    room,
    hienTai: giaTheoPhong.get(`${room.dai_dien_ma}|${kgMa}`),
  }));

  const coGia = rows.filter((row) => row.hienTai != null);
  const chuaGia = rows.filter((row) => row.hienTai == null);
  const dungGia = giaMoi > 0 ? coGia.filter((row) => row.hienTai === giaMoi) : [];
  const seDoi = giaMoi > 0 ? rows.filter((row) => row.hienTai !== giaMoi) : [];

  const chipCls = (room) =>
    `rounded-full border px-2 py-0.5 text-xs ${
      highlightMa === room.phong_ma
        ? "border-blue-400 bg-blue-50 font-semibold text-blue-700 ring-2 ring-blue-300"
        : "border-slate-200 bg-white text-slate-600"
    }`;

  const renderChip = (room) => (
    <button
      key={room.phong_ma}
      type="button"
      className={chipCls(room)}
      onClick={() => onHighlight?.(room.phong_ma)}
    >
      {moTaPhong(room)}
    </button>
  );

  const renderPriceRow = (row) => (
    <li
      key={row.room.phong_ma}
      className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-100 py-1 last:border-0"
    >
      <span className="min-w-0 truncate text-slate-600">{moTaPhong(row.room)}</span>
      <span className="shrink-0 font-medium text-slate-800">
        {row.hienTai == null
          ? giaMoi > 0
            ? `chưa có giá → ${formatVnd(giaMoi)} đ`
            : "chưa có giá"
          : giaMoi > 0 && row.hienTai !== giaMoi
            ? `${formatVnd(row.hienTai)} → ${formatVnd(giaMoi)} đ`
            : `${formatVnd(row.hienTai)} đ`}
      </span>
    </li>
  );

  if (giaMoi > 0) {
    return (
      <div className="space-y-3 text-xs">
        <div>
          <p className="mb-1 font-semibold text-emerald-700">
            Đã đúng giá này ({dungGia.length})
          </p>
          {dungGia.length > 0 ? (
            <div className="flex flex-wrap gap-1">{dungGia.map((row) => renderChip(row.room))}</div>
          ) : (
            <p className="italic text-slate-400">Chưa phòng nào đúng giá này.</p>
          )}
        </div>

        <div>
          <p className="mb-1 font-semibold text-amber-700">
            Sẽ đổi ({seDoi.length})
          </p>
          {seDoi.length > 0 ? (
            <ul>{seDoi.map(renderPriceRow)}</ul>
          ) : (
            <p className="italic text-emerald-600">
              Tất cả {rows.length} phòng đã đúng giá này.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div>
        <p className="mb-1 font-semibold text-slate-700">Đã có giá ({coGia.length})</p>
        {coGia.length > 0 ? (
          <ul>{coGia.map(renderPriceRow)}</ul>
        ) : (
          <p className="italic text-slate-400">Chưa phòng nào có giá.</p>
        )}
      </div>

      <div>
        <p className="mb-1 font-semibold text-slate-500">Chưa có giá ({chuaGia.length})</p>
        {chuaGia.length > 0 ? (
          <div className="flex flex-wrap gap-1">{chuaGia.map((row) => renderChip(row.room))}</div>
        ) : (
          <p className="italic text-emerald-600">
            Tất cả {rows.length} phòng đã có giá cho khung giờ này.
          </p>
        )}
      </div>
    </div>
  );
};

export default BulkGiaRoomDetail;
