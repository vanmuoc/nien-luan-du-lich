// src/components/khachhang/PhongLichGiaCongKhai.jsx
import { formatVnd, fmtTimeShort } from "../hotel/phong/phongShared";

const THU = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const pad = (n) => String(n).padStart(2, "0");

/** `YYYY-MM-DD` → `DD/MM`. */
const dm = (ngay) => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;

/** Thứ theo lịch địa phương, không qua UTC (tránh lệch 1 ngày). */
const thuCua = (ngay) => {
  const [year, month, day] = ngay.split("-").map(Number);
  return THU[new Date(year, month - 1, day).getDay()];
};

const homNay = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/**
 * Lịch giá chỉ đọc: mỗi dòng là một ngày, mỗi cột là một khung giờ của khách sạn.
 *
 * Chỉ hiện giá, KHÔNG hiện "còn trống / đã đặt": `chitiethd_phong` chưa có cột
 * ngày sử dụng nên chưa xác định được ô giờ đã bán (UC-KH-PHONG-01 §11).
 */
const PhongLichGiaCongKhai = ({ lichGia = [], khungGio = [] }) => {
  if (!khungGio.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        Khách sạn chưa thiết lập khung giờ cho phòng này.
      </div>
    );
  }

  if (!lichGia.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        Chưa có lịch giá cho khoảng ngày này.
      </div>
    );
  }

  const ngayHomNay = homNay();

  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant/70">
      <table className="w-full min-w-[560px] border-collapse text-center text-sm">
        <caption className="sr-only">
          Lịch giá theo ngày và khung giờ
        </caption>
        <thead>
          <tr className="bg-surface-container-low text-on-surface">
            <th
              scope="col"
              className="sticky left-0 z-10 min-w-[6.5rem] border-b border-outline-variant/70 bg-surface-container-low px-2 py-2 text-left font-semibold"
            >
              Ngày
            </th>
            {khungGio.map((kg) => (
              <th
                key={kg.kg_ma}
                scope="col"
                className="border-b border-l border-outline-variant/50 px-2 py-2 font-semibold"
              >
                <span className="block">{kg.kg_ten}</span>
                <span className="block text-xs font-normal text-on-surface-variant">
                  {fmtTimeShort(kg.kg_checkin)} – {fmtTimeShort(kg.kg_checkout)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lichGia.map((ngay) => {
            const laHomNay = ngay.ngay === ngayHomNay;
            return (
              <tr
                key={ngay.ngay}
                className={laHomNay ? "bg-primary/5" : "odd:bg-surface-container-lowest"}
              >
                <th
                  scope="row"
                  className={`sticky left-0 z-10 border-b border-outline-variant/40 px-2 py-2 text-left font-medium ${
                    laHomNay ? "bg-primary/5 text-primary" : "bg-surface-container-lowest"
                  }`}
                >
                  <span className="block">{dm(ngay.ngay)}</span>
                  <span className="block text-xs font-normal text-on-surface-variant">
                    {laHomNay ? "Hôm nay" : thuCua(ngay.ngay)}
                  </span>
                </th>
                {khungGio.map((kg) => {
                  const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
                  return (
                    <td
                      key={kg.kg_ma}
                      className="border-b border-l border-outline-variant/40 px-2 py-2"
                    >
                      {muc && muc.gia !== null && muc.gia !== undefined ? (
                        <span className="font-semibold text-primary">
                          {formatVnd(muc.gia)} đ
                        </span>
                      ) : (
                        <span className="text-outline">—</span>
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
  );
};

export default PhongLichGiaCongKhai;
