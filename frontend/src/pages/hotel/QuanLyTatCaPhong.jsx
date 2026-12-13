import { useState, useEffect, useContext, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import { khuService } from "../../services/khachsan/khuService";
import { tangService } from "../../services/khachsan/tangService";
import { phongService } from "../../services/khachsan/phongService";
import { danhMucPhongService } from "../../services/khachsan/danhMucPhongService";
import { getStatusStyle } from "../../components/hotel/phong/phongShared";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

import BulkGiaModal from "../../components/hotel/phong/BulkGiaModal";
import BulkTienNghiModal from "../../components/hotel/phong/BulkTienNghiModal";

const QuanLyTatCaPhong = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;
  const navigate = useNavigate();

  const [khuList, setKhuList] = useState([]);
  const [tangList, setTangList] = useState([]);
  const [dmpList, setDmpList] = useState([]);

  // State bộ lọc
  const [filterKhu, setFilterKhu] = useState("");
  const [filterTang, setFilterTang] = useState("");
  const [filterDmp, setFilterDmp] = useState("");
  const [search, setSearch] = useState("");

  const q = useDebouncedValue(search);

  // Danh sách phòng lấy phân trang từ server (FE-PAG-01/02/03)
  const list = usePagedList(phongService.getPage, {
    q,
    enabled: !!ksMa,
    params: { khuMa: filterKhu, tangStt: filterTang, dmpMa: filterDmp },
  });

  // State Chọn nhiều (Bulk Edit)
  const [selectedMas, setSelectedMas] = useState([]);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  // State Modals
  const [giaModalOpen, setGiaModalOpen] = useState(false);
  const [tnModalOpen, setTnModalOpen] = useState(false);

  // Chỉ tải bảng tra cứu cho dropdown (không phân trang, trần 1000 dòng)
  useEffect(() => {
    if (!ksMa) return;
    let active = true;
    Promise.all([
      khuService.getAllByKs(),
      danhMucPhongService.getAllByKs(),
    ])
      .then(([khu, dmp]) => {
        if (!active) return;
        setKhuList(khu || []);
        setDmpList(dmp || []);
      })
      .catch((error) => console.error("Lỗi tải dữ liệu", error));
    return () => {
      active = false;
    };
  }, [ksMa]);

  useEffect(() => {
    if (!filterKhu) return;
    let active = true;
    tangService.getAllByKhu(filterKhu).then((rows) => {
      if (!active) return;
      setTangList(rows || []);
    });
    return () => {
      active = false;
    };
  }, [filterKhu]);

  const reload = list.reload;

  const handleFilterChange = useCallback(
    (setter) => (event) => {
      setter(event.target.value);
      // Đổi bộ lọc ⇒ về trang 1 (FE-PAG-05)
      if (list.page !== 1) list.setPage(1);
    },
    [list],
  );

  const handleKhuChange = (event) => {
    const value = event.target.value;
    setFilterKhu(value);
    // Đổi khu ⇒ bỏ tầng đang chọn và danh sách tầng của khu cũ
    setFilterTang("");
    if (!value) setTangList([]);
    if (list.page !== 1) list.setPage(1);
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    if (list.page !== 1) list.setPage(1);
  };

  // Tách phòng độc lập và các nhóm (đại diện + con) trong trang hiện tại
  const { independentRooms, roomGroups } = useMemo(() => {
    const groups = {};
    const independents = [];

    list.items.forEach((r) => {
      if (r.nhom_phong_ma) {
        if (!groups[r.nhom_phong_ma]) groups[r.nhom_phong_ma] = [];
        groups[r.nhom_phong_ma].push(r);
      } else {
        independents.push(r);
      }
    });

    // Mỗi nhóm: đại diện lên đầu, các phòng con sắp theo tên
    const sortedGroups = Object.entries(groups).map(([nhomMa, members]) => {
      const sorted = [...members].sort((a, b) => {
        if (a.is_dai_dien) return -1;
        if (b.is_dai_dien) return 1;
        return a.phong_ten.localeCompare(b.phong_ten);
      });
      const daiDien = sorted.find((m) => m.is_dai_dien) || null;
      const children = sorted.filter((m) => !m.is_dai_dien);
      return { nhomMa, daiDien, children, all: sorted };
    });

    return { independentRooms: independents, roomGroups: sortedGroups };
  }, [list.items]);

  // Tạo map để tra cứu tên Đại diện từ mã nhóm (trong trang hiện tại)
  const groupNames = useMemo(() => {
    const map = {};
    list.items.forEach((r) => {
      if (r.is_dai_dien && r.nhom_phong_ma) {
        map[r.nhom_phong_ma] = r.phong_ten;
      }
    });
    return map;
  }, [list.items]);

  const toggleSelect = (phongMa) => {
    setSelectedMas((prev) =>
      prev.includes(phongMa)
        ? prev.filter((id) => id !== phongMa)
        : [...prev, phongMa],
    );
  };

  const handleBulkGia = async (payload) => {
    await phongService.bulkUpdateGia(payload);
    showToast("Cập nhật bảng giá hàng loạt thành công!");
    setSelectedMas([]);
    reload();
  };

  const handleBulkTienNghi = async (formData) => {
    await phongService.bulkUpdateTienNghi(formData);
    showToast("Cập nhật tiện nghi hàng loạt thành công!");
    setSelectedMas([]);
    reload();
  };

  // Render 1 card phòng (giữ nguyên logic, chỉ tách thành hàm để tái sử dụng)
  const renderRoomCard = (p, { isChild = false, groupLabel = null } = {}) => {
    const isSelected = selectedMas.includes(p.phong_ma);

    return (
      <div
        key={p.phong_ma}
        className={`bg-white rounded-2xl border p-5 shadow-sm transition-all group flex flex-col justify-between relative overflow-hidden
          ${isSelected ? "border-blue-500 ring-2 ring-blue-500/20" : "border-slate-200 hover:shadow-md"}
          ${isChild ? "bg-slate-50/60 border-dashed border-slate-300" : ""}
        `}
      >
        {isSelected && (
          <div className="absolute top-0 left-0 w-full h-1 bg-blue-500" />
        )}

        <div className="pl-2">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {/* CHECKBOX HOẶC Ổ KHÓA */}
              {!isChild ? (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSelect(p.phong_ma)}
                  className="w-5 h-5 accent-blue-500 cursor-pointer mt-1"
                />
              ) : (
                <div
                  className="w-5 h-5 mt-1"
                  title="Phòng vật lý thuộc phòng đại diện, không thể chọn"
                >
                  <span className="material-symbols-outlined text-slate-300 text-[20px]">
                    lock
                  </span>
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h3
                  className={`break-words font-bold text-lg leading-snug ${isChild ? "text-slate-600" : "text-slate-800"}`}
                  title={p.phong_ten}
                >
                  {p.phong_ten}
                </h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5 break-words">
                  {p.phong_ma}
                </p>
              </div>
            </div>
            {p.dmp_ten && (
              <div className="order-last basis-full">
                <span
                  className="inline-block max-w-full whitespace-normal break-words rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-600"
                  title={p.dmp_ten}
                >
                  {p.dmp_ten}
                </span>
              </div>
            )}
          </div>

          {/* BADGE PHÂN LOẠI */}
          <div className="mb-3 flex flex-wrap gap-2">
            {p.is_dai_dien && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                <span className="material-symbols-outlined text-[14px]">
                  stars
                </span>{" "}
                Đại diện nhóm
              </span>
            )}
            {isChild && (
              <span className="inline-flex max-w-full items-start gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">
                <span className="material-symbols-outlined shrink-0 text-[14px]">
                  subdirectory_arrow_right
                </span>
                <span className="min-w-0 break-words">
                  Thuộc: {groupLabel || "Nhóm"}
                </span>
              </span>
            )}
            {!p.nhom_phong_ma && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="material-symbols-outlined text-[14px]">
                  meeting_room
                </span>
                Phòng độc lập
              </span>
            )}
          </div>

          <div className="space-y-2 text-sm text-slate-600 mb-4">
            <p className="flex items-start gap-2">
              <span className="material-symbols-outlined shrink-0 text-[16px] text-slate-400">
                domain
              </span>
              <span className="min-w-0 break-words">{p.khu_ten}</span>
            </p>
            <p className="flex items-start gap-2">
              <span className="material-symbols-outlined shrink-0 text-[16px] text-slate-400">
                layers
              </span>
              <span className="min-w-0 break-words">Tầng {p.tang_ten}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2 pt-4 border-t border-slate-100 pl-2">
          <span
            className={`min-w-0 break-words px-2.5 py-1 rounded-full text-[11px] font-semibold ${getStatusStyle(p.ttdp_ma).badge}`}
            title={p.ttdp_ten || "Chưa duyệt"}
          >
            {p.ttdp_ten || "Chưa duyệt"}
          </span>
          <button
            onClick={() =>
              navigate(`/hotel/khu-tang/tang/${p.tang_stt}?phong=${p.phong_ma}`)
            }
            className="shrink-0 text-blue-600 font-semibold text-sm hover:underline flex items-center gap-1 opacity-80 group-hover:opacity-100"
          >
            Chi tiết{" "}
            <span className="material-symbols-outlined text-[16px]">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    );
  };

  const isEmpty = !list.loading && list.total === 0;

  return (
    <div className="mx-auto w-full max-w-content space-y-6 p-4 pb-24 sm:p-6">
      <div className="flex flex-wrap justify-between items-end gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý Tất cả Phòng
          </h1>
          <p className="text-sm text-slate-500">
            Tick chọn Phòng Đại Diện (hoặc Độc lập) để sửa hàng loạt
          </p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <select
          value={filterKhu}
          onChange={handleKhuChange}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none w-full sm:w-40"
          aria-label="Lọc theo khu"
        >
          <option value="">Tất cả Khu</option>
          {khuList.map((k) => (
            <option key={k.khu_ma} value={k.khu_ma}>
              {k.khu_ten}
            </option>
          ))}
        </select>
        <select
          value={filterTang}
          onChange={handleFilterChange(setFilterTang)}
          disabled={!filterKhu}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none w-full sm:w-40 disabled:bg-slate-50"
          aria-label="Lọc theo tầng"
        >
          <option value="">Tất cả Tầng</option>
          {tangList.map((t) => (
            <option key={t.tang_stt} value={t.tang_stt}>
              Tầng {t.tang_ten}
            </option>
          ))}
        </select>
        <select
          value={filterDmp}
          onChange={handleFilterChange(setFilterDmp)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none w-full sm:w-48"
          aria-label="Lọc theo hạng phòng"
        >
          <option value="">Tất cả Hạng phòng</option>
          {dmpList.map((d) => (
            <option key={d.dmp_ma} value={d.dmp_ma}>
              {d.dmp_ten}
            </option>
          ))}
        </select>
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Tìm mã hoặc tên phòng..."
            value={search}
            onChange={handleSearchChange}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none"
          />
        </div>
      </div>

      {list.error && (
        <p
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
          role="alert"
        >
          {list.error}
        </p>
      )}

      {/* HIỂN THỊ */}
      {list.loading && list.items.length === 0 ? (
        <div className="flex justify-center py-20">
          <span className="material-symbols-outlined animate-spin text-[32px] text-blue-500">
            progress_activity
          </span>
        </div>
      ) : isEmpty ? (
        <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-300">
          <span className="material-symbols-outlined text-[48px] text-slate-300 mb-2">
            bed
          </span>
          <p className="text-slate-500">Không tìm thấy phòng nào phù hợp.</p>
        </div>
      ) : (
        <div className="relative space-y-8">
          {list.loading && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center rounded-xl bg-white/50 pt-10">
              <span className="material-symbols-outlined animate-spin text-[28px] text-blue-500">
                progress_activity
              </span>
            </div>
          )}

          {/* KHỐI 1: PHÒNG ĐỘC LẬP */}
          {independentRooms.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-emerald-600">
                  meeting_room
                </span>
                <h2 className="text-base font-bold text-slate-800">
                  Phòng độc lập
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {independentRooms.length}
                </span>
                <div className="flex-1 h-px bg-slate-200 ml-2" />
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6 items-start">
                {independentRooms.map((p) => renderRoomCard(p))}
              </div>
            </section>
          )}

          {/* KHỐI 2: CÁC NHÓM PHÒNG ĐẠI DIỆN */}
          {roomGroups.map((group) => {
            const groupLabel =
              group.daiDien?.phong_ten || groupNames[group.nhomMa] || "Nhóm";
            return (
              <section
                key={group.nhomMa}
                className="rounded-2xl border border-blue-200 bg-blue-50/30 p-4 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-blue-600">
                    stars
                  </span>
                  <h2 className="text-base font-bold text-slate-800">
                    Nhóm: {groupLabel}
                  </h2>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {group.all.length} phòng
                  </span>
                  <div className="flex-1 h-px bg-blue-200 ml-2" />
                </div>

                {/* Phòng đại diện nổi bật */}
                {group.daiDien && (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6 items-start">
                    {renderRoomCard(group.daiDien)}
                  </div>
                )}

                {/* Phòng con: lồng vào bên dưới với đường kẻ dẫn */}
                {group.children.length > 0 && (
                  <div className="relative pl-4 md:pl-6 ml-2 border-l-2 border-dashed border-blue-300">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                      Phòng vật lý ({group.children.length})
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6 items-start">
                      {group.children.map((p) =>
                        renderRoomCard(p, { isChild: true, groupLabel }),
                      )}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
        disabled={list.loading}
      />

      {/* FLOATING TOOLBAR */}
      {selectedMas.length > 0 && (
        <div className="fixed bottom-8 left-1/2 z-40 flex max-w-[90vw] -translate-x-1/2 items-center gap-4 overflow-x-auto rounded-full bg-slate-900 px-5 py-3 text-white shadow-2xl">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
              {selectedMas.length}
            </span>
            <span className="text-sm font-medium">phòng được chọn</span>
          </div>
          <div className="w-px h-6 bg-slate-700" />
          <div className="flex gap-2">
            <button
              onClick={() => setGiaModalOpen(true)}
              className="flex items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-white/20"
            >
              <span className="material-symbols-outlined text-[18px]">
                payments
              </span>{" "}
              Bảng giá
            </button>
            <button
              onClick={() => setTnModalOpen(true)}
              className="flex items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-white/20"
            >
              <span className="material-symbols-outlined text-[18px]">
                wifi
              </span>{" "}
              Tiện nghi
            </button>
          </div>
        </div>
      )}

      <BulkGiaModal
        isOpen={giaModalOpen}
        onClose={() => setGiaModalOpen(false)}
        selectedMas={selectedMas}
        ksMa={ksMa}
        onSuccess={handleBulkGia}
      />
      <BulkTienNghiModal
        isOpen={tnModalOpen}
        onClose={() => setTnModalOpen(false)}
        selectedMas={selectedMas}
        onSuccess={handleBulkTienNghi}
      />
      <ToastNotification toast={toast} />
    </div>
  );
};

export default QuanLyTatCaPhong;
