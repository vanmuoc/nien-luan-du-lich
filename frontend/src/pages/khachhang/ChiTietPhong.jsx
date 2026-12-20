// src/pages/khachhang/ChiTietPhong.jsx
import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PhongGallery from "../../components/khachhang/PhongGallery";
import KhoiDatPhong from "../../components/khachhang/KhoiDatPhong";
import ChonDichVu from "../../components/khachhang/ChonDichVu";
import TienNghiPhongCongKhai from "../../components/khachhang/TienNghiPhongCongKhai";
import KhoiDanhGiaPhong, {
  TAB_PHONG,
} from "../../components/danhgia/KhoiDanhGiaPhong";
import {
  chuanHoaSoLuong,
  chuanHoaSoLuongPhong,
  khoaDichVu,
  soLuongPhongToiDa,
  tapNgayPhongHopLe,
} from "../../components/khachhang/datPhong";
import useChiTietPhongCongKhai from "../../hooks/useChiTietPhongCongKhai";
import { useDanhGiaCongKhai } from "../../hooks/useDanhGiaCongKhai";
import {
  describeSlot,
  fmtTimeShort,
  formatVnd,
} from "../../components/hotel/phong/phongShared";
import { formatDienTich } from "../../components/hotel/phong/phongText";

const SO_NGAY_CHON = [7, 14, 30];

const ChiTietSkeleton = () => (
  <div className="animate-pulse space-y-4" aria-hidden="true">
    <div className="h-24 rounded-2xl bg-surface-container-low" />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7 2xl:col-span-6">
        <div className="h-8 w-2/3 rounded bg-surface-container-low" />
        <div className="h-6 w-1/2 rounded bg-surface-container-low" />
        <div className="aspect-[16/10] w-full rounded-2xl bg-surface-container-low" />
      </div>
      <div className="space-y-4 lg:col-span-5 2xl:col-span-6">
        <div className="h-28 rounded-xl bg-surface-container-low" />
        <div className="h-32 rounded-xl bg-surface-container-low" />
        <div className="h-28 rounded-xl bg-surface-container-low" />
      </div>
    </div>
  </div>
);

/** Khối "chưa có dữ liệu" dùng chung trong trang. */
const HopRong = ({ icon, children }) => (
  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
    <span className="material-symbols-outlined text-3xl text-outline-variant">{icon}</span>
    <p className="mt-1">{children}</p>
  </div>
);

/**
 * Header phụ của trang chi tiết phòng (UC-KH-PHONG-01 §5).
 *
 * Ghim ngay dưới thanh menu: `top` lấy từ biến CSS `--app-header-h` (chiều cao **thật** của
 * header, `CustomerLayout` đo bằng `ResizeObserver`), nên menu xuống hai hàng trên mobile thì
 * khối này vẫn ghim sát, không bị menu che.
 *
 * Nội dung là **toàn bộ** ô “Giá thấp nhất hôm nay” trước đây nằm ở cột phải (chốt 17/12/2026:
 * bỏ ô đó, đưa lên thành header phụ). Chỉ nhận props, không gọi API (FE-CP-01).
 */
const ThanhGiaLienHe = ({ giaTu, khachSan, diaChi, domRef }) => (
  <section
    ref={domRef}
    aria-label="Giá và liên hệ khách sạn"
    className="sticky z-30 overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest/95 shadow-sm backdrop-blur"
    style={{ top: "var(--app-header-h, 60px)" }}
  >
    <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4 lg:flex-row lg:items-start lg:gap-6">
      {/* Giá thấp nhất — phần khách cần thấy nhất khi cuộn */}
      <div className="shrink-0 lg:border-r lg:border-outline-variant/60 lg:pr-6">
        <p className="text-[11px] uppercase tracking-wide text-outline">
          Giá thấp nhất hôm nay
        </p>
        {giaTu ? (
          <p className="text-xl font-bold leading-tight text-primary sm:text-2xl">
            {formatVnd(giaTu)} đ
          </p>
        ) : (
          <p className="text-base font-semibold text-outline">Chưa có giá</p>
        )}
        <p className="text-[11px] text-on-surface-variant">
          Giá khách trả theo từng khung giờ (đã gồm phí sàn), chưa gồm phụ thu và giảm giá.
        </p>
      </div>

      {/* Liên hệ khách sạn — nhãn và giá trị cùng dòng để khối ghim không cao quá */}
      <dl className="grid min-w-0 flex-1 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2 sm:text-sm lg:grid-cols-4 lg:gap-x-6">
        <div className="flex min-w-0 items-baseline gap-1">
          <dt className="shrink-0 text-on-surface-variant">Khách sạn:</dt>
          <dd className="min-w-0 break-words font-medium text-on-surface">
            {/* Tên khách sạn mở trang khách sạn (UC-KH-KHACHSAN-01 §6). */}
            {khachSan.ks_ma ? (
              <Link
                to={`/khachsan/${encodeURIComponent(khachSan.ks_ma)}`}
                className="hover:text-primary hover:underline"
              >
                {khachSan.ks_ten}
              </Link>
            ) : (
              khachSan.ks_ten
            )}
            {/* Đánh giá khách sạn (chốt 16/12/2026: chuyển từ khối dưới tên phòng lên đây) */}
            <span className="ml-2 inline-flex items-baseline gap-0.5 align-baseline text-xs sm:text-sm">
              <span
                className="material-symbols-outlined text-[16px] text-amber-500"
                aria-hidden="true"
              >
                star
              </span>
              <span className="sr-only">Đánh giá </span>
              {Number(khachSan.ks_danhgia) > 0 ? (
                <span className="font-semibold text-on-surface">
                  {Number(khachSan.ks_danhgia).toFixed(1)}/5
                </span>
              ) : (
                <span className="text-on-surface-variant">Chưa có đánh giá</span>
              )}
            </span>
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-1">
          <dt className="shrink-0 text-on-surface-variant">Điện thoại:</dt>
          <dd className="min-w-0 break-words font-medium text-on-surface">
            {khachSan.ks_sdt ? (
              <a href={`tel:${khachSan.ks_sdt}`} className="hover:text-primary">
                {khachSan.ks_sdt}
              </a>
            ) : (
              "Chưa cập nhật"
            )}
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-1 sm:col-span-2 lg:col-span-1">
          <dt className="shrink-0 text-on-surface-variant">Địa chỉ:</dt>
          <dd className="min-w-0 break-words font-medium text-on-surface">
            {diaChi || "Chưa cập nhật"}
          </dd>
        </div>
        {khachSan.map_url ? (
          <div className="flex min-w-0 items-baseline gap-1 sm:col-span-2 lg:col-span-1">
            <dt className="shrink-0 text-on-surface-variant">Bản đồ:</dt>
            <dd className="min-w-0 break-words font-medium">
              <a
                href={khachSan.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[18px]">location_on</span>
                Xem bản đồ
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>

    <p className="border-t border-outline-variant/60 bg-surface-container-low px-3 py-1.5 text-[11px] text-on-surface-variant sm:px-4">
      Chọn khung giờ (và dịch vụ nếu cần) rồi bấm “Đặt phòng”. Đơn đặt phòng hiện lại trong mục
      “Tài khoản của tôi”; giá đã gồm phí sàn, chưa gồm phụ thu và giảm giá.
    </p>
  </section>
);

const ChiTietPhongNoiDung = ({ phongMa, soNgay, onDoiSoNgay }) => {
  /**
   * Trang giữ lựa chọn (không phải `KhoiDatPhong`) vì khối `ChonDichVu` nằm riêng, ngay dưới
   * tiện nghi, mà dòng tạm tính ở cuối vẫn phải cộng chung (UC-KH-DATPHONG-01). Đổi phòng hoặc
   * đổi “Số ngày xem” thì khối này được dựng lại từ `key` ở `ChiTietPhong` (A6, A12).
   */
  const [daChon, setDaChon] = useState(() => new Set());
  /**
   * Số phòng khách chọn cho từng ô `ngay|kg_ma`. Không có khoá ⇒ 1 phòng (bấm ô là chọn 1).
   * Giữ riêng khỏi `daChon` để bỏ chọn rồi chọn lại vẫn về 1 (UC-KH-DATPHONG-03).
   */
  const [soLuongTheoO, setSoLuongTheoO] = useState(() => ({}));
  const [soLuongTheoNgay, setSoLuongTheoNgay] = useState(() => ({}));
  const { data, loading, error, reload } = useChiTietPhongCongKhai(phongMa, soNgay);
  const danhGiaPhong = useDanhGiaCongKhai("phong", phongMa);
  /**
   * Khối đánh giá có hai phạm vi (chốt 20/12/2026): “Phòng này” và “Toàn khách sạn”.
   * Tóm tắt 4 tiêu chí của khách sạn cần dữ liệu ngay khi mở trang nên tải **cả hai**
   * danh sách một lần (mỗi danh sách một request phân trang); đổi tab chỉ đổi nguồn hiện.
   * Bấm một thẻ tiêu chí ⇒ `loaiNhanXet` đổi ⇒ lọc danh sách khách sạn **phía server**
   * (`?loai=…`), tránh phải tải hết rồi tự lọc.
   */
  const [tabDanhGia, setTabDanhGia] = useState(TAB_PHONG);
  const [loaiNhanXet, setLoaiNhanXet] = useState("");
  const ksMa = data?.khachSan?.ks_ma || "";
  const danhGiaKhachSan = useDanhGiaCongKhai("khachsan", ksMa, loaiNhanXet);

  /**
   * Ngày mà khách **được mua dịch vụ**: đúng những ngày có ô phòng đã chọn — khung qua đêm
   * **không** mở thêm ngày trả phòng (L5, chốt 18/12/2026). Cùng quy tắc với BE
   * (`ngayDichVu.js`) để FE khoá chip và BE chặn `422` không lệch nhau.
   */
  const ngayPhongDaChon = useMemo(
    () => tapNgayPhongHopLe({ daChon }),
    [daChon],
  );

  /**
   * Có ô **qua đêm** trong lựa chọn ⇒ hiện ghi chú "chỉ mua được dịch vụ của ngày nhận
   * phòng" ngay trong khối dịch vụ (chốt 18/12/2026). `describeSlot` đã có cờ `overnight`.
   */
  const coOQuaDem = useMemo(() => {
    if (!daChon?.size) return false;
    const kgTheoMa = new Map((data?.khungGio || []).map((kg) => [kg.kg_ma, kg]));
    for (const khoa of daChon) {
      const kg = kgTheoMa.get(String(khoa).split("|")[1]);
      if (kg && describeSlot(kg.kg_checkin, kg.kg_checkout).overnight) return true;
    }
    return false;
  }, [daChon, data]);

  /**
   * Thư viện ảnh gộp (chốt 15/12/2026): ảnh phòng + ảnh của **mọi** tiện nghi, bỏ ảnh trùng
   * đường dẫn. Bấm một tiện nghi có ảnh (`tnDangXem`) thì thư viện chỉ hiện bộ ảnh của tiện nghi
   * đó; bấm lại chip đang chọn hoặc nút “Xem tất cả ảnh phòng” thì về bộ ảnh đầy đủ.
   */
  const [tnDangXem, setTnDangXem] = useState(null);
  const galleryRef = useRef(null);
  const headerPhuRef = useRef(null);

  const anhPhongApi = data?.anhPhong;
  const tienNghiApi = data?.tienNghi;

  const tienNghiDangXem = useMemo(() => {
    if (!tnDangXem || !Array.isArray(tienNghiApi)) return null;
    return tienNghiApi.find((item) => item.tn_ma === tnDangXem) || null;
  }, [tnDangXem, tienNghiApi]);

  const thuVienAnh = useMemo(() => {
    const daCo = new Set();
    const danhSach = [];
    const them = (anh) => {
      if (!anh || !anh.link || daCo.has(anh.link)) return;
      daCo.add(anh.link);
      danhSach.push(anh);
    };

    (Array.isArray(anhPhongApi) ? anhPhongApi : []).forEach((anh, index) => {
      them({
        key: anh.haphong_ma || anh.link || index,
        link: anh.link,
        mota: anh.mota || null,
        anhchinh: Boolean(anh.anhchinh),
        nhan: "",
      });
    });

    (Array.isArray(tienNghiApi) ? tienNghiApi : []).forEach((item) => {
      (Array.isArray(item.anh_list) ? item.anh_list : []).forEach((anh, index) => {
        them({
          key: anh.pha_ma || `${item.tn_ma}-${index}`,
          link: anh.link,
          mota: anh.mota || null,
          anhchinh: Boolean(anh.anhchinh),
          nhan: `Tiện nghi: ${item.tn_ten}`,
        });
      });
    });

    return danhSach;
  }, [anhPhongApi, tienNghiApi]);

  const anhTienNghiDangXem = useMemo(() => {
    if (!tienNghiDangXem) return [];
    const daCo = new Set();
    return (Array.isArray(tienNghiDangXem.anh_list) ? tienNghiDangXem.anh_list : [])
      .filter((anh) => {
        if (!anh || !anh.link || daCo.has(anh.link)) return false;
        daCo.add(anh.link);
        return true;
      })
      .map((anh, index) => ({
        key: anh.pha_ma || `${tienNghiDangXem.tn_ma}-${index}`,
        link: anh.link,
        mota: anh.mota || null,
        anhchinh: Boolean(anh.anhchinh),
        nhan: `Tiện nghi: ${tienNghiDangXem.tn_ten}`,
      }));
  }, [tienNghiDangXem]);

  const chonTienNghi = (tnMa) => {
    setTnDangXem((cu) => (cu === tnMa ? null : tnMa));

    // Màn hẹp: chip nằm dưới thư viện ảnh ⇒ cuộn thư viện lên ngay dưới **hai** khối ghim
    // (thanh menu + header phụ giá/liên hệ). `scrollIntoView` chỉ tính `--app-header-h` nên thanh
    // nhãn “Ảnh tiện nghi: …” bị header phụ che ⇒ tự tính `window.scrollTo` theo chiều cao thật
    // của header phụ (`headerPhuRef`).
    const khung = galleryRef.current;
    if (!khung) return;

    const menu = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--app-header-h"),
    );
    const chiemCho = (Number.isFinite(menu) ? menu : 60) +
      (headerPhuRef.current ? headerPhuRef.current.getBoundingClientRect().height : 0);
    const rect = khung.getBoundingClientRect();

    if (rect.top < chiemCho || rect.bottom > window.innerHeight) {
      window.scrollTo({
        top: Math.max(0, rect.top + window.scrollY - chiemCho - 12),
        behavior: "smooth",
      });
    }
  };

  const doiChonO = (khoa) => {
    setDaChon((truoc) => {
      const sau = new Set(truoc);
      if (sau.has(khoa)) sau.delete(khoa);
      else sau.add(khoa);
      return sau;
    });

    // Bỏ chọn ⇒ quên số phòng đã chọn, lần sau bấm lại mặc định 1 phòng.
    setSoLuongTheoO((truoc) => {
      if (!(khoa in truoc)) return truoc;
      const sau = { ...truoc };
      delete sau[khoa];
      return sau;
    });
  };

  /** Một ô của lịch giá (dùng chung cho "đổi số phòng" và "bỏ ô"). */
  const timMucCuaO = (khoa) => {
    const [ngay, kgMa] = String(khoa).split("|");
    const dongNgay = (data?.lichGia || []).find((item) => item.ngay === ngay);
    return (dongNgay?.mucGia || []).find((item) => item.kg_ma === kgMa) || null;
  };

  /** Bỏ hẳn một ô khỏi lựa chọn (nút × trong khối "Khung giờ đã chọn"). */
  const boO = (khoa) => {
    setDaChon((truoc) => {
      if (!truoc.has(khoa)) return truoc;
      const sau = new Set(truoc);
      sau.delete(khoa);
      return sau;
    });
    setSoLuongTheoO((truoc) => {
      if (!(khoa in truoc)) return truoc;
      const sau = { ...truoc };
      delete sau[khoa];
      return sau;
    });
  };

  /** Đổi số phòng của một ô; kẹp theo tồn còn lại của ô, về 0 ⇒ bỏ ô. */
  const doiSoLuongO = (khoa, soLuong) => {
    const muc = timMucCuaO(khoa);
    const chuan = chuanHoaSoLuongPhong(soLuong, soLuongPhongToiDa(muc));

    if (!chuan) {
      boO(khoa);
      return;
    }
    setSoLuongTheoO((truoc) => ({ ...truoc, [khoa]: chuan }));
  };

  const doiSoLuongDichVu = (dvksMa, ngay, soLuong) => {
    setSoLuongTheoNgay((truoc) => {
      const sau = { ...truoc };
      const khoa = khoaDichVu(dvksMa, ngay);
      const chuan = chuanHoaSoLuong(soLuong);
      if (chuan) sau[khoa] = chuan;
      else delete sau[khoa];
      return sau;
    });
  };

  const boChonTatCa = () => {
    setDaChon(new Set());
    setSoLuongTheoO({});
    setSoLuongTheoNgay({});
  };

  /**
   * Đặt phòng xong: xoá lựa chọn + tải lại lịch giá để ô vừa đặt hiện đúng tồn mới
   * (ô có thể chuyển sang “Hết” — UC-KH-DATPHONG-03).
   */
  const xuLyDatXong = () => {
    boChonTatCa();
    reload();
  };

  const quayLai = (
    <Link
      to="/phong"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Danh sách phòng
    </Link>
  );

  if (loading) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <ChiTietSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? "search_off" : "error"}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? "Không tìm thấy phòng" : "Không tải được thông tin phòng"}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {error.status !== 404 && (
              <button
                type="button"
                onClick={reload}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Thử lại
              </button>
            )}
            <Link
              to="/phong"
              className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest"
            >
              Về danh sách phòng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <HopRong icon="info">Chưa có dữ liệu phòng.</HopRong>
      </div>
    );
  }

  const { phong, khachSan, tienNghi, khungGio, lichGia, tuNgay, denNgay } = data;
  const khu = data.khu || null;
  const dichVu = Array.isArray(data.dichVu) ? data.dichVu : [];
  const diaChi = [khachSan.dia_chi, khachSan.xa_ten, khachSan.th_ten].filter(Boolean).join(", ");

  return (
    <div className="flex w-full flex-col gap-4">
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
        {quayLai}
        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        <span className="min-w-0 truncate font-medium text-on-surface">{phong.phong_ten}</span>
      </nav>

      {/* Header phụ: toàn bộ ô giá + liên hệ, ghim dưới thanh menu khi cuộn */}
      <ThanhGiaLienHe
        giaTu={data.gia_tu}
        khachSan={khachSan}
        diaChi={diaChi}
        domRef={headerPhuRef}
      />

      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {/* ===== Cột trái: ảnh + tên phòng (hẹp lại khi có cột phải để thấy đủ nội dung) ===== */}
        {/* `min-w-0`: cột grid mặc định `min-width: auto`, hàng ảnh thu nhỏ (shrink-0)
            sẽ đẩy cả trang rộng ra nếu thiếu (FE-RSP-02). */}
        <div className="min-w-0 space-y-5 lg:col-span-7 2xl:col-span-6">
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {phong.lp_ten && (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {phong.lp_ten}
                </span>
              )}
              {phong.dmp_ten && (
                <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  {phong.dmp_ten}
                </span>
              )}
              {khu?.khu_ten && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">layers</span>
                  {khu.khu_ten}
                </span>
              )}
              {phong.phong_succhua ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">group</span>
                  Tối đa {phong.phong_succhua} khách
                </span>
              ) : null}
              {formatDienTich(phong.phong_dientich) ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">
                    square_foot
                  </span>
                  {formatDienTich(phong.phong_dientich)}
                </span>
              ) : null}
            </div>

            <h1 className="text-2xl font-bold leading-snug text-on-surface sm:text-3xl">
              {phong.phong_ten}
            </h1>
          </header>

          {/* Ảnh nằm **dưới** tên phòng để mở trang là thấy ngay tên phòng (chốt 16/12/2026).
              Thư viện gộp ảnh phòng + ảnh tiện nghi; bấm tiện nghi có ảnh để đổi bộ ảnh. */}
          <div ref={galleryRef}>
            <PhongGallery
              key={tienNghiDangXem ? tienNghiDangXem.tn_ma : "tat-ca-anh"}
              anhPhong={tienNghiDangXem ? anhTienNghiDangXem : thuVienAnh}
              ten={phong.phong_ten}
              nhanDangXem={
                tienNghiDangXem
                  ? `Ảnh tiện nghi: ${tienNghiDangXem.tn_ten} · ${anhTienNghiDangXem.length} ảnh`
                  : ""
              }
              onXemTatCa={tienNghiDangXem ? () => setTnDangXem(null) : null}
            />
          </div>
        </div>

        {/* ===== Cột phải: tiện nghi, dịch vụ, khung giờ ===== */}
        <div className="min-w-0 space-y-5 lg:col-span-5 2xl:col-span-6">

          <section aria-labelledby="tien-nghi-heading" className="space-y-3">
            <h2 id="tien-nghi-heading" className="text-lg font-semibold text-on-surface">
              Tiện nghi
            </h2>

            {tienNghi.length ? (
              <>
                {tienNghi.some((item) =>
                  (Array.isArray(item.anh_list) ? item.anh_list : []).some((anh) => anh?.link),
                ) && (
                  <p className="text-xs text-on-surface-variant">
                    Bấm tiện nghi có biểu tượng ảnh để xem ảnh của tiện nghi đó.
                  </p>
                )}
                <TienNghiPhongCongKhai
                  tienNghi={tienNghi}
                  dangChon={tienNghiDangXem ? tienNghiDangXem.tn_ma : null}
                  onChon={chonTienNghi}
                />
              </>
            ) : (
              <HopRong icon="checklist">Phòng chưa cập nhật tiện nghi.</HopRong>
            )}
          </section>

          {/* Dịch vụ chọn thêm nằm ngay dưới tiện nghi; dòng tạm tính vẫn ở cuối trang. */}
          <ChonDichVu
            khu={khu}
            dichVu={dichVu}
            soLuongTheoNgay={soLuongTheoNgay}
            onDoiSoLuong={doiSoLuongDichVu}
            ngayDaChon={ngayPhongDaChon}
            coQuaDem={coOQuaDem}
          />

          <section aria-labelledby="khung-gio-heading" className="space-y-3">
            <h2 id="khung-gio-heading" className="text-lg font-semibold text-on-surface">
              Khung giờ nhận / trả phòng
            </h2>

            {khungGio.length ? (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                {khungGio.map((kg) => {
                  const moTa = describeSlot(kg.kg_checkin, kg.kg_checkout);
                  return (
                    <li
                      key={kg.kg_ma}
                      className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-2"
                    >
                      <p className="text-sm font-semibold text-on-surface">{kg.kg_ten}</p>
                      <p className="text-xs text-on-surface-variant">
                        Nhận {fmtTimeShort(kg.kg_checkin)} – trả {fmtTimeShort(kg.kg_checkout)}
                        {moTa.text ? ` · ${moTa.text}` : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <HopRong icon="schedule">Khách sạn chưa đặt giá cho khung giờ nào của phòng này.</HopRong>
            )}
          </section>
        </div>
      </div>

      {/* ===== Lịch giá + tạm tính: bảng rộng nên nằm dưới, được phép cuộn ngang trong khung ===== */}
      <section aria-labelledby="lich-gia-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="lich-gia-heading" className="text-lg font-semibold text-on-surface">
              Lịch giá
            </h2>
            <p className="text-xs text-on-surface-variant">
              {tuNgay} → {denNgay} · {soNgay} ngày
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span>Số ngày xem</span>
            <select
              value={soNgay}
              onChange={(event) => onDoiSoNgay(Number(event.target.value))}
              className="min-w-[5rem] rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 pl-2 pr-8 text-sm text-on-surface"
            >
              {SO_NGAY_CHON.map((item) => (
                <option key={item} value={item}>
                  {item} ngày
                </option>
              ))}
            </select>
          </label>
        </div>

        <KhoiDatPhong
          phong={phong}
          lichGia={lichGia}
          khungGio={khungGio}
          dichVu={dichVu}
          daChon={daChon}
          soLuongTheoO={soLuongTheoO}
          onDoiChon={doiChonO}
          onDoiSoLuongO={doiSoLuongO}
          onBoO={boO}
          soLuongTheoNgay={soLuongTheoNgay}
          onBoChonTatCa={boChonTatCa}
          onDatXong={xuLyDatXong}
        />
      </section>

      {/* ===== Đánh giá & nhận xét: 4 tiêu chí khách sạn + 2 tab (chốt 20/12/2026) ===== */}
      <KhoiDanhGiaPhong
        tab={tabDanhGia}
        onDoiTab={setTabDanhGia}
        tomTatKhachSan={danhGiaKhachSan.tomTat}
        tomTatPhong={danhGiaPhong.tomTat}
        phong={danhGiaPhong}
        khachSan={danhGiaKhachSan}
        dangLoc={loaiNhanXet}
        onChonTieuChi={setLoaiNhanXet}
      />
    </div>
  );
};

const ChiTietPhong = () => {
  const { phongMa } = useParams();
  const [soNgay, setSoNgay] = useState(14);

  // `key`: đổi phòng hoặc đổi “Số ngày xem” ⇒ dựng lại khối chọn ⇒ lựa chọn ô/dịch vụ và popup
  // đang mở đều reset (UC-KH-DATPHONG-01 A6, A12).
  return (
    <ChiTietPhongNoiDung
      key={`${phongMa}|${soNgay}`}
      phongMa={phongMa}
      soNgay={soNgay}
      onDoiSoNgay={setSoNgay}
    />
  );
};

export default ChiTietPhong;
