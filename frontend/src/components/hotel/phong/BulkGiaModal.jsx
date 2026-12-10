import { useState, useEffect } from "react";
import { khungGioService } from "../../../services/san/khungGioService";
import {
  PriceInput,
  fmtTimeShort,
  primaryBtnCls,
  ghostBtnCls,
} from "./phongShared";

const BulkGiaModal = ({ isOpen, onClose, selectedMas, ksMa, onSuccess }) => {
  const [khungGios, setKhungGios] = useState([]);
  const [ngayApDung, setNgayApDung] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!isOpen || !ksMa) return;
    setLoading(true);
    khungGioService
      .getAll()
      .then((rows) => {
        const list = rows || [];
        setKhungGios(list);
        const init = {};
        list.forEach((kg) => (init[kg.kg_ma] = ""));
        setPrices(init);
      })
      .finally(() => setLoading(false));
  }, [isOpen, ksMa]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setFormError("");
    const dataArray = Object.keys(prices)
      .map((kg_ma) => ({ kg_ma, gp_giathue: Number(prices[kg_ma]) }))
      .filter((item) => item.gp_giathue > 0);

    if (dataArray.length === 0) {
      setFormError("Vui lòng nhập ít nhất 1 mức giá.");
      return;
    }
    if (!ngayApDung) {
      setFormError("Vui lòng chọn ngày áp dụng.");
      return;
    }

    setSaving(true);
    try {
      await onSuccess({ phongMas: selectedMas, dataArray, ngayApDung });
      onClose();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50 rounded-t-2xl">
          <div>
            <h3 className="font-bold text-lg text-slate-900">
              Cập nhật Bảng giá Hàng loạt
            </h3>
            <p className="text-sm text-slate-500">
              Áp dụng cho {selectedMas.length} phòng được chọn
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200 rounded-lg"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
              {formError}
            </p>
          )}

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
            <label className="text-sm font-semibold text-slate-800 block mb-2">
              Ngày bắt đầu áp dụng
            </label>
            <input
              type="date"
              value={ngayApDung}
              onChange={(e) => setNgayApDung(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-slate-500 mt-2">
              * Lưu ý: Giá cũ của các phòng này sẽ bị đóng lại vào ngày{" "}
              {new Date(
                new Date(ngayApDung).getTime() - 86400000,
              ).toLocaleDateString("vi-VN")}
              .
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3 font-semibold">Khung giờ</th>
                  <th className="p-3 font-semibold w-40">Giá mới (VNĐ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="2" className="p-4 text-center text-slate-500">
                      Đang tải...
                    </td>
                  </tr>
                ) : (
                  khungGios.map((kg) => (
                    <tr key={kg.kg_ma}>
                      <td className="p-3">
                        <p className="font-bold text-slate-800">{kg.kg_ten}</p>
                        <p className="text-xs text-slate-500">
                          {fmtTimeShort(kg.kg_checkin)} -{" "}
                          {fmtTimeShort(kg.kg_checkout)}
                        </p>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1 border rounded px-2 py-1 bg-white focus-within:border-blue-500">
                          <PriceInput
                            value={prices[kg.kg_ma]}
                            onChange={(v) =>
                              setPrices({ ...prices, [kg.kg_ma]: v })
                            }
                            className="w-full text-right font-bold text-blue-600 outline-none"
                            placeholder="Bỏ trống nếu không đổi"
                          />
                          <span className="text-xs text-slate-400">đ</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t bg-slate-50 rounded-b-2xl flex justify-end gap-3">
          <button onClick={onClose} className={ghostBtnCls}>
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={primaryBtnCls}
          >
            {saving ? "Đang lưu..." : "Áp dụng cho tất cả"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkGiaModal;
