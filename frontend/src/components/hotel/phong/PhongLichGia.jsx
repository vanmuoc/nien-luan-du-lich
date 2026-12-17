import { useMemo } from "react";
import {
  fmtTimeShort,
  describeSlot,
  formatVnd,
  sectionTitleCls,
} from "./phongShared";
import { moTaPhong } from "../../../utils/nhanPhong";
import { ngayVn, soGiaHieuLucHomNay, tongHopGiaMacDinh } from "../../../utils/giaHieuLuc";

const DAYS = 30;
const THU = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const RAINBOW = "bg-[linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899)]";

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dmy = (d) =>
  `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;

const getDotPrice = (dot, kgMa) => {
  if (Array.isArray(dot.chi_tiet)) {
    const found = dot.chi_tiet.find((c) => c.kg_ma === kgMa);
    if (found) return found.gp_giathue;
  }
  if (dot.kg_ma === kgMa && dot.gp_giathue != null) return dot.gp_giathue;
  return undefined;
};

/** Giá khách trả của cùng dòng giá (`gp_giakhachtra` do BE tính, đã gồm phí sàn). */
const getDotKhachTra = (dot, kgMa) => {
  if (Array.isArray(dot.chi_tiet)) {
    const found = dot.chi_tiet.find((c) => c.kg_ma === kgMa);
    if (found) return found.gp_giakhachtra;
  }
  if (dot.kg_ma === kgMa && dot.gp_giakhachtra != null) return dot.gp_giakhachtra;
  return undefined;
};

/**
 * Lịch giá 30 ngày của một phòng (UC-KS-PHONG-01 §5).
 *
 * Mỗi ô hiển thị **giá khách trả**; rê chuột hiện tooltip 3 dòng: khách sạn nhận / sàn thu /
 * khách trả. Cả ba lấy từ số BE trả về (`gp_giathue`, `gp_giakhachtra`), không tự nhân phí ở
 * FE, nên khớp đúng số khách thấy ở trang khách (UC-KH-GIA-01).
 */
const PhongLichGia = ({ phong, gia }) => {
  // ✅ Lấy thêm chiết khấu
  const {
    khungGios,
    giaMacDinh,
    cacDotGia,
    lichSuGia,
    chiecKhauPhanTram = 0,
    loading,
  } = gia;

  const activeKhungGios = useMemo(() => {
    return khungGios.filter((kg) => giaMacDinh[kg.kg_ma] !== undefined);
  }, [khungGios, giaMacDinh]);

  const days = useMemo(
    () =>
      Array.from({ length: DAYS }, (_, i) => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + i);
        return d;
      }),
    [],
  );

  const dotRanges = useMemo(() => {
    const map = new Map();
    (cacDotGia || []).forEach((d) => {
      const key = `${d.gp_ten_dot || d.ten_dot}-${d.gp_ngaybatdau || d.ngay_bat_dau}-${d.gp_ngayketthuc || d.ngay_ket_thuc}`;
      if (!map.has(key)) {
        map.set(key, {
          gp_ten_dot: d.gp_ten_dot || d.ten_dot,
          start: ymd(new Date(d.gp_ngaybatdau || d.ngay_bat_dau)),
          end: ymd(new Date(d.gp_ngayketthuc || d.ngay_ket_thuc)),
          chi_tiet: [],
        });
      }
      map.get(key).chi_tiet.push({
        kg_ma: d.kg_ma,
        gp_giathue: d.gp_giathue,
        gp_giakhachtra: d.gp_giakhachtra,
      });
    });
    return Array.from(map.values());
  }, [cacDotGia]);

  const defaultRanges = useMemo(() => {
    const map = new Map();
    (lichSuGia || [])
      .filter((d) => d.gp_ten_dot === "MẶC ĐỊNH")
      .forEach((d) => {
        const start = ymd(new Date(d.gp_ngaybatdau));
        const end = d.gp_ngayketthuc
          ? ymd(new Date(d.gp_ngayketthuc))
          : "9999-12-31";
        const key = `${start}-${end}`;

        if (!map.has(key)) {
          map.set(key, { start, end, chi_tiet: [] });
        }
        map.get(key).chi_tiet.push({
          kg_ma: d.kg_ma,
          gp_giathue: d.gp_giathue,
          gp_giakhachtra: d.gp_giakhachtra,
        });
      });
    return Array.from(map.values());
  }, [lichSuGia]);

  // Bộ đếm theo đúng luật backend: chỉ khung giờ có giá **hiệu lực hôm nay** mới tính là
  // đã có giá; khung giờ hẹn áp dụng tương lai hiện riêng (UC-KS-PHONG-01 §3 mục 6).
  // Đếm trên `lichSuGia` vì `giaMacDinh` chỉ giữ dòng đang mở (dòng hẹn tương lai che mất
  // dòng còn hiệu lực hôm nay).
  const tongHopGia = useMemo(
    () =>
      tongHopGiaMacDinh(
        Object.fromEntries(
          activeKhungGios.map((kg) => [kg.kg_ma, giaMacDinh[kg.kg_ma]]),
        ),
      ),
    [activeKhungGios, giaMacDinh],
  );

  const soGiaHieuLuc = useMemo(
    () => soGiaHieuLucHomNay(lichSuGia),
    [lichSuGia],
  );

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className={sectionTitleCls}>Lịch giá theo khung giờ</h2>
        {/* ✅ Hiển thị % chiết khấu hiện tại */}
        <span className="text-sm bg-orange-100 text-orange-700 px-3 py-1 rounded-full font-semibold border border-orange-200">
          Phí sàn: {chiecKhauPhanTram}%
        </span>
      </div>

      {activeKhungGios.length === 0 ? (
        <div className="mt-3 rounded-sm bg-[#f3f3f3] px-4 py-4 text-sm text-slate-600">
          {loading ? (
            "Đang tải..."
          ) : (
            <>
              Phòng này chưa được thiết lập khung giờ nào. Vui lòng bấm{" "}
              <span className="font-semibold text-blue-600">
                "Cấu hình bảng giá"
              </span>{" "}
              ở trên để thêm.
            </>
          )}
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-4 w-9 rounded-full border border-blue-500 bg-white" />
              Giá mặc định
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`h-4 w-9 rounded-full p-[2px] ${RAINBOW}`}>
                <span className="block h-full w-full rounded-full bg-white" />
              </span>
              Đợt giá đặc biệt
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-4 w-9 rounded-full border border-dashed border-slate-300 bg-white" />
              Chưa thiết lập giá
            </span>
            <span className="ml-4 font-medium text-blue-600 italic">
              * Số tiền hiển thị là Giá Khách Hàng Trả (Đã gồm phí sàn)
            </span>
          </div>

          <div className="mt-3 max-h-[460px] overflow-auto border border-slate-200">
            <table className="w-full min-w-[560px] border-collapse text-center text-sm">
              <thead>
                <tr className="h-8">
                  <th
                    colSpan={2}
                    className="sticky top-0 z-10 border-b border-r border-slate-200 bg-[#f5f5f5] text-xs font-semibold text-slate-700"
                  >
                    Tên phòng
                  </th>
                  <th
                    colSpan={activeKhungGios.length}
                    className="sticky top-0 z-10 border-b border-slate-200 bg-[#f5f5f5] text-xs font-semibold text-slate-700"
                  >
                    {phong ? moTaPhong(phong) : "Phòng mới"}
                  </th>
                </tr>
                <tr>
                  <th className="sticky top-8 z-10 w-16 border-b border-r border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-600">
                    Thứ
                  </th>
                  <th className="sticky top-8 z-10 w-28 border-b border-r border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-600">
                    Ngày
                  </th>
                  {activeKhungGios.map((kg) => {
                    const slot = describeSlot(kg.kg_checkin, kg.kg_checkout);
                    return (
                      <th
                        key={kg.kg_ma}
                        className="sticky top-8 z-10 border-b border-slate-200 bg-white px-2 py-2 text-[11px] font-medium leading-tight text-slate-700"
                      >
                        <div>
                          {fmtTimeShort(kg.kg_checkin)} -{" "}
                          {fmtTimeShort(kg.kg_checkout)}
                        </div>
                        <div className="mt-0.5 flex items-center justify-center gap-0.5 text-slate-500">
                          {slot.overnight && (
                            <span className="material-symbols-outlined text-[13px]">
                              dark_mode
                            </span>
                          )}
                          {slot.text}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {days.map((d, i) => {
                  const dateStr = ymd(d);

                  const dot = dotRanges.find(
                    (r) => dateStr >= r.start && dateStr <= r.end,
                  );

                  const macDinhRange = defaultRanges.find(
                    (r) => dateStr >= r.start && dateStr <= r.end,
                  );

                  return (
                    <tr key={dateStr} className="h-11">
                      <td className="border-r border-slate-100 px-2 text-xs">
                        {i === 0 ? (
                          <span className="text-blue-600 font-semibold">
                            Hôm nay
                          </span>
                        ) : (
                          THU[d.getDay()]
                        )}
                      </td>
                      <td className="border-r border-slate-100 px-2 text-xs text-slate-700">
                        <div
                          className={i === 0 ? "text-blue-600 font-medium" : ""}
                        >
                          {dmy(d)}
                        </div>
                        {dot && (
                          <div
                            className="truncate text-[10px] text-amber-600"
                            title={dot.gp_ten_dot}
                          >
                            {dot.gp_ten_dot}
                          </div>
                        )}
                      </td>
                      {activeKhungGios.map((kg) => {
                        const macDinh = macDinhRange
                          ? Number(getDotPrice(macDinhRange, kg.kg_ma)) || 0
                          : 0;

                        const dotPrice = dot
                          ? Number(getDotPrice(dot, kg.kg_ma)) || 0
                          : 0;

                        const priceHotel = dotPrice || macDinh;

                        // Giá khách trả do BE tính sẵn (`gp_giakhachtra`, đã gồm phí sàn) để
                        // khớp đúng số khách thấy ở trang khách — FE **không** tự cộng phí
                        // (UC-KH-GIA-01, FE-CP-01). `|| priceHotel` chỉ là lưới an toàn khi
                        // API cũ chưa trả trường này.
                        const khachTraMacDinh = macDinhRange
                          ? Number(getDotKhachTra(macDinhRange, kg.kg_ma)) || 0
                          : 0;
                        const khachTraDot = dot
                          ? Number(getDotKhachTra(dot, kg.kg_ma)) || 0
                          : 0;
                        const priceKhachTra =
                          khachTraDot || khachTraMacDinh || priceHotel;
                        // Phần sàn thu = đúng chênh lệch khách trả − khách sạn nhận.
                        const tienChiecKhau = priceKhachTra - priceHotel;

                        return (
                          <td
                            key={kg.kg_ma}
                            className="px-2 py-1 relative group"
                          >
                            {priceHotel > 0 ? (
                              <>
                                {dot ? (
                                  <div
                                    className={`rounded-full p-[2px] ${RAINBOW}`}
                                    title={dot.gp_ten_dot}
                                  >
                                    <div className="flex items-center justify-center gap-1 rounded-full bg-white py-[3px] text-xs font-semibold text-blue-600 cursor-help">
                                      {formatVnd(priceKhachTra)}
                                      {i === 0 && (
                                        <span className="bg-blue-100 text-blue-700 text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                                          Nay
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center gap-1 rounded-full border border-blue-500 bg-white py-[3px] text-xs font-semibold text-blue-600 cursor-help">
                                    {formatVnd(priceKhachTra)}
                                    {i === 0 && (
                                      <span className="bg-blue-100 text-blue-700 text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                                        Nay
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* ✅ TOOLTIP HIỂN THỊ 3 LOẠI GIÁ KHI HOVER */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50">
                                  <div className="bg-slate-800 text-white text-[11px] rounded-lg p-2 shadow-xl whitespace-nowrap">
                                    <div className="flex justify-between gap-4 mb-1">
                                      <span className="text-slate-300">
                                        Hotel nhận:
                                      </span>
                                      <span className="font-semibold">
                                        {formatVnd(priceHotel)} đ
                                      </span>
                                    </div>
                                    <div className="flex justify-between gap-4 mb-1 text-orange-300">
                                      <span className="text-slate-300">
                                        Sàn thu ({chiecKhauPhanTram}%):
                                      </span>
                                      <span className="font-semibold">
                                        +{formatVnd(tienChiecKhau)} đ
                                      </span>
                                    </div>
                                    <div className="h-px bg-slate-600 my-1"></div>
                                    <div className="flex justify-between gap-4 text-emerald-400">
                                      <span className="text-slate-300">
                                        Khách trả:
                                      </span>
                                      <span className="font-bold">
                                        {formatVnd(priceKhachTra)} đ
                                      </span>
                                    </div>
                                  </div>
                                  {/* Mũi tên nhỏ chỉ xuống */}
                                  <div className="w-2 h-2 bg-slate-800 rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2"></div>
                                </div>
                              </>
                            ) : (
                              <div className="rounded-full border border-dashed border-slate-300 py-[3px] text-xs text-slate-300">
                                —
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex justify-end">
            <div className="w-full max-w-[320px] rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-800">
                  Có giá hiệu lực hôm nay
                </span>
                <span className="text-lg font-bold text-blue-600">
                  {soGiaHieuLuc}/{activeKhungGios.length} khung giờ
                </span>
              </div>
              {tongHopGia.soChoApDung > 0 && (
                <p className="mt-1 text-xs font-medium text-amber-600">
                  {tongHopGia.soChoApDung}/{activeKhungGios.length} khung giờ
                  chờ áp dụng từ {ngayVn(tongHopGia.ngayChoApDung)}
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default PhongLichGia;
