import { useState } from "react";
import {
  getStatusStyle,
  labelCls,
  noteCls,
  primaryBtnCls,
} from "./phongShared";
import { formatDienTich } from "./phongText";
import { moTaPhong, soPhongRieng } from "../../../utils/nhanPhong";
import { ngayVn } from "../../../utils/giaHieuLuc";

const readonlyCls =
  "w-full rounded-[4px] border border-slate-200 bg-[#f3f3f3] px-3 py-2.5 text-[15px] text-slate-700";

const ThongTinPanel = ({
  phong,
  parentRoom,
  childRooms,
  onSelectPhong,
  tang,
  khuTen,
  progress,
  onSubmitApproval,
  onDelete,
  onEdit,
}) => {
  const [yeuCau, setYeuCau] = useState("");
  const [sending, setSending] = useState(false);

  const status = getStatusStyle(phong.ttdp_ma);
  // Chỉ phòng đại diện (hoặc phòng độc lập) mới được gửi duyệt.
  // Phòng vật lý kế thừa trạng thái của phòng đại diện.
  const canRequest =
    !parentRoom &&
    (!phong.ttdp_ma || phong.ttdp_ma === "TTDP01" || phong.ttdp_ma === "TTDP04");
  const canDelete = true;

  const handleSend = async () => {
    setSending(true);
    try {
      await onSubmitApproval(phong.phong_ma, yeuCau);
      setYeuCau("");
    } finally {
      setSending(false);
    }
  };

  // Mục "bảng giá" chỉ đạt khi có dòng giá hiệu lực hôm nay; giá hẹn áp dụng tương lai
  // vẫn là mục còn thiếu nhưng nói rõ ngày để người dùng biết phải chờ (UC-KS-PHONG-01 §3).
  const nhanBangGia =
    !progress.gia && progress.giaChoApDung
      ? `Bảng giá (chờ áp dụng từ ${ngayVn(progress.giaChoApDung)})`
      : "Đã thiết lập bảng giá";

  const checklist = [
    { label: "Danh mục phòng", done: progress.danhMuc },
    { label: "Ngành dịch vụ", done: progress.nganhDichVu },
    { label: "Loại phòng", done: progress.loaiPhong },
    { label: "Có tiện nghi", done: progress.tienNghi },
    { label: "Có ảnh phòng", done: progress.anh },
    { label: nhanBangGia, done: progress.gia },
  ];
  const conThieu = checklist.filter((item) => !item.done);
  const duHoSo = conThieu.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[15px] text-blue-600">
            Phòng thuộc Tầng {tang?.tang_ten ?? ""}
            {khuTen ? ` - ${khuTen}` : ""}
          </p>
          <h2 className="text-xl font-bold text-slate-900">Thông tin Phòng</h2>
        </div>

        {/* CHỈ HIỆN NÚT SỬA KHI LÀ PHÒNG ĐẠI DIỆN HOẶC PHÒNG TỰ DO */}
        {!parentRoom && (
          <button
            onClick={onEdit}
            className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
            Sửa
          </button>
        )}
      </div>

      {parentRoom && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
          <p className="text-sm text-orange-700">
            <span className="material-symbols-outlined text-[16px] align-middle mr-1">
              info
            </span>
            Đây là phòng vật lý thuộc nhóm{" "}
            <strong>{moTaPhong(parentRoom)}</strong>. Trạng thái duyệt và thông
            tin cơ bản (sức chứa, danh mục) do phòng đại diện quyết định; vui
            lòng chuyển sang tab phòng đại diện khi cần thay đổi.
          </p>
        </div>
      )}

      <div>
        <label className={labelCls}>Tên phòng</label>
        <div className={readonlyCls}>{phong.phong_ten}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <label className={labelCls}>Mã phòng</label>
          <div className={`${readonlyCls} truncate font-mono text-sm`}>
            {phong.phong_ma}
          </div>
        </div>
        <div>
          <label className={labelCls}>Số phòng</label>
          <div
            className={`${readonlyCls} truncate text-sm ${phong.phong_so ? "font-mono" : ""}`}
          >
            {phong.phong_so || (phong.is_dai_dien ? "Không có (phòng đại diện)" : "—")}
          </div>
        </div>
        <div>
          <label className={labelCls}>Sức chứa</label>
          <div className={readonlyCls}>{phong.phong_succhua || "?"} người</div>
        </div>
        <div>
          <label className={labelCls}>Diện tích</label>
          <div className={readonlyCls}>
            {formatDienTich(phong.phong_dientich) || "—"}
          </div>
        </div>
      </div>

      <div>
        <label className={labelCls}>Trạng thái</label>
        <span
          className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${status.badge}`}
        >
          {phong.ttdp_ten || "Chưa gửi duyệt"}
        </span>
      </div>

      {/* HIỂN THỊ DANH SÁCH PHÒNG CON NẾU LÀ PHÒNG ĐẠI DIỆN */}
      {phong.is_dai_dien && childRooms.length > 0 && (
        <div className="pt-4 border-t border-slate-100">
          <label className={labelCls}>
            Danh sách phòng vật lý ({childRooms.length})
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {childRooms.map((child) => (
              <button
                key={child.phong_ma}
                onClick={() => onSelectPhong(child.phong_ma)}
                className="flex flex-col items-start p-2.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50 transition text-left"
              >
                <span className="font-semibold text-slate-800 text-sm">
                  {child.phong_ten}
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  {child.phong_ma}
                  {soPhongRieng(child) ? ` · Số ${soPhongRieng(child)}` : ""}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phong.yeu_cau_ks && (
        <div className="rounded-sm bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span className="font-semibold text-blue-600">Yêu cầu KS: </span>
          {phong.yeu_cau_ks}
        </div>
      )}
      {phong.phan_hoi_san && (
        <div className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700">
          <span className="font-semibold">Phản hồi Sàn: </span>
          {phong.phan_hoi_san}
        </div>
      )}

      <div>
        <label className={labelCls}>Tiến độ thiết lập</label>
        <ul className="space-y-1.5">
          {checklist.map((c) => (
            <li
              key={c.label}
              className={`flex items-center gap-2 text-sm ${c.done ? "text-slate-800" : "text-slate-400"}`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${c.done ? "text-blue-500" : "text-slate-300"}`}
              >
                {c.done ? "check_circle" : "radio_button_unchecked"}
              </span>
              {c.label}
            </li>
          ))}
        </ul>
      </div>

      {canRequest ? (
        <div>
          <label className={labelCls}>
            Ghi chú cho Sàn{" "}
            <span className="font-normal text-slate-400">(không bắt buộc)</span>
          </label>
          <textarea
            rows="3"
            value={yeuCau}
            onChange={(e) => setYeuCau(e.target.value)}
            placeholder="VD: Nhờ sàn duyệt sớm giúp em..."
            className="w-full resize-y rounded-[4px] border border-slate-200 bg-[#f8f8f8] p-3 text-[15px] placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <p className={noteCls}>
            * Chỉ gửi duyệt được khi hồ sơ phòng đủ 6 mục: danh mục phòng, ngành
            dịch vụ, loại phòng, tiện nghi, ảnh phòng và bảng giá đang hiệu lực
            hôm nay.
          </p>
        </div>
      ) : (
        <p className="rounded-sm bg-[#e8e8e8] px-3 py-2.5 text-[12px] text-slate-600">
          {parentRoom
            ? `Phòng vật lý kế thừa trạng thái của phòng đại diện "${parentRoom.phong_ten}". Chỉ phòng đại diện mới được gửi duyệt.`
            : phong.ttdp_ma === "TTDP02"
              ? "Phòng đang chờ Sàn duyệt, chưa thể gửi lại hoặc xóa."
              : "Phòng đã được Sàn duyệt, không thể gửi lại hoặc xóa."}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {canRequest ? (
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !duHoSo}
            title={
              duHoSo
                ? undefined
                : `Bổ sung trước khi gửi duyệt: ${conThieu
                    .map((item) => item.label)
                    .join(", ")}`
            }
            className={`${primaryBtnCls} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            {sending ? "Đang gửi..." : "Gửi duyệt"}
          </button>
        ) : (
          <span />
        )}
        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(phong)}
            className="flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            <span className="material-symbols-outlined text-[18px]">
              delete
            </span>
            Xóa phòng
          </button>
        )}
      </div>

      {canRequest && !duHoSo && (
        <p className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
          <span className="material-symbols-outlined text-[16px] align-middle mr-1">
            error
          </span>
          Còn thiếu: {conThieu.map((item) => item.label).join(", ")}. Bổ sung
          đủ 6 mục để gửi duyệt.
        </p>
      )}
    </div>
  );
};

export default ThongTinPanel;
