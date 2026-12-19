// src/components/san/AdminPhongCard.jsx
import { getStatusStyle } from "../hotel/phong/phongShared";
import { moTaPhong } from "../../utils/nhanPhong";

/**
 * Thẻ một phòng trong tab "Danh sách Phòng" của hồ sơ khách sạn
 * (UC-ADM-KHACHSAN-02). Chỉ nhận props, không gọi API.
 */
const AdminPhongCard = ({ room, onView }) => {
  const laVatLy = !room.is_dai_dien && Boolean(room.dai_dien_ma);

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <h4 className="font-bold text-slate-800">
            {moTaPhong(room)}
            {room.is_dai_dien && (
              <span className="ml-1 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-700">
                Đại diện
              </span>
            )}
          </h4>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusStyle(room.ttdp_ma).badge}`}
          >
            {room.ttdp_ten || "Chưa gửi duyệt"}
          </span>
        </div>

        <p className="mb-3 font-mono text-xs text-slate-500">{room.phong_ma}</p>

        <div className="mb-3 space-y-1 text-sm text-slate-600">
          <p className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">domain</span>
            {room.khu_ten} · Tầng {room.tang_ten}
          </p>
          {room.dmp_ten && (
            <p className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">category</span>
              {room.dmp_ten}
            </p>
          )}
          {room.lp_ten && (
            <p className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">king_bed</span>
              {room.lp_ten}
            </p>
          )}
          {laVatLy && (
            <p className="flex items-start gap-1 text-xs text-slate-500">
              <span className="material-symbols-outlined text-[14px]">
                subdirectory_arrow_right
              </span>
              Thuộc đại diện: {room.dai_dien_ten} ({room.dai_dien_ma})
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 text-right">
        <button
          type="button"
          onClick={() => onView?.(room)}
          className="text-xs font-semibold text-blue-600 hover:underline"
        >
          Xem chi tiết
        </button>
      </div>
    </div>
  );
};

export default AdminPhongCard;
