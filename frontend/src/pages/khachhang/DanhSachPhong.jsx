// src/pages/khachhang/DanhSachPhong.jsx
import { useCallback, useContext, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Pagination from "../../components/common/Pagination";
import PhongCard from "../../components/khachhang/PhongCard";
import ThanhTimKiemPhong from "../../components/khachhang/ThanhTimKiemPhong";
import { AuthContext } from "../../contexts/AuthContext";
import { useDiemDenGoiY } from "../../hooks/useDiemDenGoiY";
import { usePagedList } from "../../hooks/usePagedList";
import { phongCongKhaiService } from "../../services/khachhang/congKhaiService";
import { homNayYmd, ngayVn } from "../../utils/giaHieuLuc";

/** Lưới thẻ phòng: tăng số cột theo bề rộng, không đổi cỡ chữ (FE-RSP-04). */
const gridCls =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5";

/** Khoảng ngày tối đa của một lần tìm — khớp `SO_NGAY_TIM_KIEM_MAX` của backend. */
const SO_NGAY_TOI_DA = 30;

/** Tham số bộ lọc nằm trên URL; đổi bất kỳ tham số nào cũng quay về trang 1. */
const KHOA_LOC = ["q", "ks", "tinh", "dmp", "nhan", "tra", "soPhong", "soNguoi"];

/** Số nguyên dương đọc từ URL; thiếu/sai ⇒ chuỗi rỗng (không lọc). */
const docSo = (value) => {
  const text = String(value ?? "").trim();
  return /^\d+$/.test(text) ? Number(text) : "";
};

/** Số ngày giữa hai mốc `YYYY-MM-DD`, tính theo UTC để không lệch vì giờ mùa hè. */
const soNgayGiua = (nhan, tra) =>
  Math.round(
    (Date.parse(`${tra}T00:00:00Z`) - Date.parse(`${nhan}T00:00:00Z`)) / 86400000
  );

const CardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest">
    <div className="aspect-[16/10] w-full bg-surface-container-low" />
    <div className="space-y-2 p-4">
      <div className="h-3 w-1/3 rounded bg-surface-container-low" />
      <div className="h-4 w-3/4 rounded bg-surface-container-low" />
      <div className="h-3 w-1/2 rounded bg-surface-container-low" />
      <div className="h-6 w-2/5 rounded bg-surface-container-low" />
    </div>
  </div>
);

const DanhSachPhong = () => {
  const { user } = useContext(AuthContext);
  const daDangNhap = user?.role?.toLowerCase() === "customer";

  // Toàn bộ bộ lọc đọc từ URL để link chia sẻ được và F5 giữ nguyên kết quả.
  const [searchParams, setSearchParams] = useSearchParams();
  const locQ = (searchParams.get("q") || "").trim();
  const locKs = (searchParams.get("ks") || "").trim();
  const locTinh = (searchParams.get("tinh") || "").trim();
  const locDmp = (searchParams.get("dmp") || "").trim();
  const locNhan = (searchParams.get("nhan") || "").trim();
  const locTra = (searchParams.get("tra") || "").trim();
  const locSoPhong = docSo(searchParams.get("soPhong"));
  const locSoNguoi = docSo(searchParams.get("soNguoi"));

  const coLocNgay = Boolean(locNhan && locTra);
  const coLocSoLuong = locSoPhong !== "" || locSoNguoi !== "";
  const coLocDiemDen = Boolean(locQ || locKs || locTinh);
  const coLoc = coLocDiemDen || coLocNgay || coLocSoLuong || Boolean(locDmp);

  // `usePagedList` nhận `q` riêng; các bộ lọc còn lại đi qua `params` (một object ổn định
  // theo nội dung nên không gây tải lại vô hạn).
  const boLoc = useMemo(() => {
    const params = {};
    if (locQ) params.q = locQ;
    if (locKs) params.ks = locKs;
    if (locTinh) params.tinh = locTinh;
    if (locDmp) params.dmp = locDmp;
    if (coLocNgay) {
      params.nhan = locNhan;
      params.tra = locTra;
    }
    if (locSoPhong !== "") params.soPhong = locSoPhong;
    if (locSoNguoi !== "") params.soNguoi = locSoNguoi;
    return params;
  }, [locQ, locKs, locTinh, locDmp, coLocNgay, locNhan, locTra, locSoPhong, locSoNguoi]);

  const list = usePagedList(phongCongKhaiService.getDanhSach, { params: boLoc });

  // ---- Trạng thái form tìm kiếm (chỉ ghi vào URL khi bấm “Tìm kiếm”) ----
  // `khoa` là ảnh chụp bộ lọc trên URL: URL đổi (bấm Tìm kiếm, back/forward, mở link chia sẻ)
  // thì dựng lại form ngay trong lượt render này — không `setState` trong effect, nhưng vẫn
  // giữ nhãn đã chọn khi mã không đổi để ô điểm đến không trống lúc danh sách đang tải.
  const khoaUrl = JSON.stringify([
    locQ,
    locKs,
    locTinh,
    locNhan,
    locTra,
    locSoPhong,
    locSoNguoi,
  ]);

  const dungForm = (truoc) => ({
    khoa: khoaUrl,
    diemDen: locQ,
    chon: locKs
      ? { loai: "khach_san", ma: locKs, ten: truoc?.chon?.ma === locKs ? truoc.chon.ten : "" }
      : locTinh
        ? { loai: "tinh", ma: locTinh, ten: truoc?.chon?.ma === locTinh ? truoc.chon.ten : "" }
        : null,
    nhan: locNhan,
    tra: locTra,
    soPhong: locSoPhong === "" ? "" : String(locSoPhong),
    soNguoi: locSoNguoi === "" ? "" : String(locSoNguoi),
  });

  const [form, setForm] = useState(() => dungForm());
  const [loiNhap, setLoiNhap] = useState("");

  if (form.khoa !== khoaUrl) {
    setForm(dungForm(form));
  }

  const { items: goiY, loading: dangTaiGoiY, error: loiGoiY } = useDiemDenGoiY(form.diemDen);

  const capNhatLoc = useCallback(
    (patch) => {
      setSearchParams(
        (truoc) => {
          const sau = new URLSearchParams(truoc);
          Object.entries(patch).forEach(([khoa, giaTri]) => {
            if (giaTri === "" || giaTri === null || giaTri === undefined) sau.delete(khoa);
            else sau.set(khoa, String(giaTri));
          });
          sau.set("page", "1");
          return sau;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const xoaKhoa = useCallback(
    (...khoaList) => {
      setLoiNhap("");
      capNhatLoc(Object.fromEntries(khoaList.map((khoa) => [khoa, ""])));
    },
    [capNhatLoc]
  );

  const xoaTatCa = () => xoaKhoa(...KHOA_LOC);

  const xuLyDoi = (patch) => {
    setLoiNhap("");
    setForm((truoc) => ({ ...truoc, ...patch }));
  };

  const xuLyChonGoiY = (item) => {
    setLoiNhap("");
    setForm((truoc) => ({
      ...truoc,
      diemDen: item.ten,
      chon: { loai: item.loai, ma: item.ma, ten: item.ten },
    }));
  };

  const xuLyTimKiem = () => {
    const patch = Object.fromEntries(KHOA_LOC.map((khoa) => [khoa, ""]));
    const diemDen = form.diemDen.trim();

    if (form.chon?.loai === "khach_san") patch.ks = form.chon.ma;
    else if (form.chon?.loai === "tinh") patch.tinh = form.chon.ma;
    else if (diemDen) patch.q = diemDen;

    // Danh mục phòng đến từ nút “Xem tất cả” của trang khách sạn; vẫn lọc đúng khách sạn đó
    // thì giữ danh mục, đổi điểm đến thì bỏ (danh mục chỉ có nghĩa trong một khách sạn).
    if (patch.ks && patch.ks === locKs && locDmp) patch.dmp = locDmp;

    const nhan = form.nhan;
    const tra = form.tra;

    if (nhan || tra) {
      if (!nhan) {
        setLoiNhap("Chọn ngày nhận phòng.");
        return;
      }
      if (!tra) {
        setLoiNhap("Chọn ngày trả phòng.");
        return;
      }
      if (nhan < homNayYmd()) {
        setLoiNhap("Ngày nhận phòng không được trước hôm nay.");
        return;
      }
      if (tra < nhan) {
        setLoiNhap("Ngày trả phòng phải sau hoặc bằng ngày nhận.");
        return;
      }
      if (soNgayGiua(nhan, tra) > SO_NGAY_TOI_DA) {
        setLoiNhap(`Khoảng ngày tối đa ${SO_NGAY_TOI_DA} ngày.`);
        return;
      }
      patch.nhan = nhan;
      patch.tra = tra;
    }

    if (form.soPhong !== "") {
      const soPhong = Number(form.soPhong);
      if (!Number.isInteger(soPhong) || soPhong < 1 || soPhong > 10) {
        setLoiNhap("Số phòng phải từ 1 đến 10.");
        return;
      }
      patch.soPhong = String(soPhong);
    }

    if (form.soNguoi !== "") {
      const soNguoi = Number(form.soNguoi);
      if (!Number.isInteger(soNguoi) || soNguoi < 1 || soNguoi > 50) {
        setLoiNhap("Số người phải từ 1 đến 50.");
        return;
      }
      patch.soNguoi = String(soNguoi);
    }

    setLoiNhap("");
    capNhatLoc(patch);
  };

  // ---- Nhãn hiển thị: lấy từ chính kết quả đang có để không hở mã cho khách ----
  const nhanKhachSan = form.chon?.ten || list.items[0]?.ks_ten;
  const nhanTinh = form.chon?.ten || list.items[0]?.th_ten;
  const nhanDanhMuc = list.items[0]?.dmp_ten;

  const giaTriForm = {
    diemDen: form.chon ? nhanKhachSan || nhanTinh || form.diemDen : form.diemDen,
    nhan: form.nhan,
    tra: form.tra,
    soPhong: form.soPhong,
    soNguoi: form.soNguoi,
  };

  const chips = [];
  // Đang tải mà chưa biết tên thì ghi “Đang tải bộ lọc…” thay vì hở mã `KS…`/`DMP…` cho khách
  // (giữ như bản trước); tải xong mà rỗng thì vẫn hiện mã để khách biết đang lọc gì.
  const tenKs = list.loading && !nhanKhachSan ? "Đang tải bộ lọc…" : nhanKhachSan || locKs;
  const tenTinh = list.loading && !nhanTinh ? "Đang tải bộ lọc…" : nhanTinh || locTinh;
  const tenDmp = list.loading && !nhanDanhMuc ? "Đang tải bộ lọc…" : nhanDanhMuc || locDmp;
  if (locKs) chips.push({ khoa: ["ks"], nhan: `Khách sạn: ${tenKs}` });
  if (locTinh) chips.push({ khoa: ["tinh"], nhan: `Tỉnh/Thành: ${tenTinh}` });
  if (locDmp) chips.push({ khoa: ["dmp"], nhan: `Danh mục: ${tenDmp}` });
  if (locQ) chips.push({ khoa: ["q"], nhan: `Từ khoá: ${locQ}` });
  if (coLocNgay) {
    chips.push({
      khoa: ["nhan", "tra"],
      nhan:
        locNhan === locTra
          ? `Ngày: ${ngayVn(locNhan)}`
          : `Ngày: ${ngayVn(locNhan)} – ${ngayVn(locTra)}`,
    });
  }
  if (coLocSoLuong) {
    const soPhong = locSoPhong === "" ? 1 : locSoPhong;
    const soNguoi = locSoNguoi === "" ? 1 : locSoNguoi;
    chips.push({
      khoa: ["soPhong", "soNguoi"],
      nhan: `${soPhong} phòng · ${soNguoi} khách`,
    });
  }

  const dangTimKiem = Boolean(locQ);
  const hienThiKetQua = !list.loading && !list.error && list.items.length > 0;
  const hienThiRong = !list.loading && !list.error && list.items.length === 0;
  const hienThiLoi = !list.loading && Boolean(list.error);

  let trong = {
    tieuDe: "Chưa có phòng nào được mở bán",
    moTa: "Phòng chỉ hiện ở đây sau khi khách sạn gửi duyệt và quản trị sàn phê duyệt.",
  };
  if (coLocNgay) {
    trong = {
      tieuDe: "Không còn phòng trống cho khoảng ngày đã chọn",
      moTa:
        locNhan === locTra
          ? `Không có phòng nào còn suất trống trong ngày ${ngayVn(locNhan)}. Thử đổi ngày hoặc bỏ lọc.`
          : `Không có phòng nào còn suất trống cho mọi ngày từ ${ngayVn(locNhan)} đến ${ngayVn(locTra)}. Thử đổi ngày hoặc bỏ lọc.`,
    };
  } else if (dangTimKiem) {
    trong = {
      tieuDe: "Không tìm thấy phòng phù hợp",
      moTa: `Không có phòng hoặc khách sạn nào khớp với “${locQ}”.`,
    };
  } else if (coLoc) {
    trong = {
      tieuDe: "Không có phòng phù hợp với bộ lọc",
      moTa: "Điểm đến hoặc danh mục này chưa có phòng nào đang bán. Bỏ lọc để xem toàn bộ phòng.",
    };
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Hero + thanh tìm kiếm (UC-KH-TIMKIEM-01) */}
      <section className="rounded-3xl bg-gradient-to-br from-primary to-primary-container px-4 py-6 text-on-primary sm:px-6 sm:py-8">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-on-primary/80">
            Travel Hub
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl">Tìm phòng cho chuyến đi của bạn</h1>
          <p className="max-w-reading text-sm text-on-primary/90">
            Chọn điểm đến, ngày nhận – trả phòng và số phòng, số người. Giá hiển thị là giá
            khách trả, đã gồm phí sàn.
          </p>
        </div>

        <div className="mt-4 rounded-2xl bg-surface-container-lowest p-3 text-on-surface shadow-lg sm:p-4">
          <ThanhTimKiemPhong
            giaTri={giaTriForm}
            goiY={goiY}
            dangTaiGoiY={dangTaiGoiY}
            loiGoiY={loiGoiY}
            loiNhap={loiNhap}
            coLoc={coLoc}
            onDoi={xuLyDoi}
            onChonGoiY={xuLyChonGoiY}
            onSubmit={xuLyTimKiem}
            onXoa={xoaTatCa}
          />
        </div>

        <p className="mt-3 max-w-reading text-xs text-on-primary/85">
          Lọc theo ngày chỉ đảm bảo mỗi ngày còn ít nhất một khung giờ trống; khách chọn khung
          giờ cụ thể ở trang chi tiết phòng.
        </p>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-on-surface sm:text-2xl">Phòng đang mở bán</h2>
          <p className="text-sm text-on-surface-variant">
            {list.loading
              ? "Đang tải danh sách phòng…"
              : list.error
                ? "Không tải được danh sách phòng"
                : `${list.total} phòng${coLoc ? " phù hợp" : ""}`}
          </p>
        </div>
        {locSoPhong !== "" && locSoPhong > 1 && (
          <p className="text-xs text-outline">Giá trên thẻ là giá cho 1 phòng.</p>
        )}
      </div>

      {/* Chip bộ lọc đang áp dụng — mỗi chip xoá được, xoá xong về trang 1 */}
      {coLoc && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
          <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
            filter_alt
          </span>
          {chips.map((chip) => (
            <span
              key={chip.khoa.join("-")}
              className="inline-flex min-w-0 items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest py-1 pl-3 pr-1 text-sm text-on-surface"
            >
              <span className="min-w-0 break-words">{chip.nhan}</span>
              <button
                type="button"
                onClick={() => xoaKhoa(...chip.khoa)}
                aria-label={`Bỏ lọc ${chip.nhan}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-low hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={xoaTatCa}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">filter_alt_off</span>
            Xoá tất cả
          </button>
        </div>
      )}

      {hienThiLoi && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span className="min-w-0 flex-1 break-words">{list.error}</span>
          <button
            type="button"
            onClick={() => list.reload()}
            className="shrink-0 rounded-lg border border-error/40 px-3 py-1.5 font-semibold transition hover:bg-error/10"
          >
            Thử lại
          </button>
        </div>
      )}

      {list.loading && (
        <div className={gridCls} aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <CardSkeleton key={`phong-skeleton-${index}`} />
          ))}
        </div>
      )}

      {hienThiKetQua && (
        <div className={gridCls}>
          {list.items.map((phong) => (
            <PhongCard key={phong.phong_ma} phong={phong} />
          ))}
        </div>
      )}

      {hienThiRong && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-12 text-center">
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            search_off
          </span>
          <p className="text-base font-semibold text-on-surface">{trong.tieuDe}</p>
          <p className="max-w-reading text-sm text-on-surface-variant">{trong.moTa}</p>
          {coLoc && (
            <button
              type="button"
              onClick={xoaTatCa}
              className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Xoá bộ lọc
            </button>
          )}
        </div>
      )}

      {!list.loading && !list.error && list.total > 0 && (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      )}

      {daDangNhap ? (
        <p className="text-xs text-outline">
          Chọn một phòng để xem lịch giá, chọn khung giờ rồi đặt phòng. Bạn đang
          đăng nhập với tên{" "}
          <span className="font-medium text-on-surface">
            {user?.KH_Ten || "khách hàng"}
          </span>
          .
        </p>
      ) : (
        <p className="text-xs text-outline">
          Chọn một phòng để xem lịch giá và khung giờ.{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Đăng nhập
          </Link>{" "}
          để đặt phòng và xem thông tin tài khoản của bạn.
        </p>
      )}
    </div>
  );
};

export default DanhSachPhong;
