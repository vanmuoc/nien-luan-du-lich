import { useState, useEffect, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import { khuService } from "../../services/khachsan/khuService";
import { tangService } from "../../services/khachsan/tangService";
import { phongService } from "../../services/khachsan/phongService";
import { danhMucPhongService } from "../../services/khachsan/danhMucPhongService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import KhuTangSidebar from "../../components/hotel/phong/KhuTangSidebar";
import PhongGrid from "../../components/hotel/phong/PhongGrid";
import PhongScopeHeader from "../../components/hotel/phong/PhongScopeHeader";
import PhongBulkBar from "../../components/hotel/phong/PhongBulkBar";
import { floorLabel } from "../../components/hotel/phong/phongText";

import BulkGiaModal from "../../components/hotel/phong/BulkGiaModal";
import BulkTienNghiModal from "../../components/hotel/phong/BulkTienNghiModal";

const QuanLyTatCaPhong = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;
  const navigate = useNavigate();

  const [khuList, setKhuList] = useState([]);
  const [dmpList, setDmpList] = useState([]);
  const [lookupLoaded, setLookupLoaded] = useState(false);
  const [lookupError, setLookupError] = useState("");

  // Số đếm phòng theo khu + tầng (trạng thái hiệu lực). `statsKey` để tải lại.
  const [treeStats, setTreeStats] = useState([]);
  const [statsError, setStatsError] = useState("");
  const [statsKey, setStatsKey] = useState(0);

  // Tầng của khu đang chọn: giữ kèm `khuMa` để suy ra đang tải (không setState đồng bộ).
  const [tangState, setTangState] = useState({ khuMa: "", rows: [] });

  // Bộ lọc
  const [filterKhu, setFilterKhu] = useState("");
  const [filterTang, setFilterTang] = useState("");
  const [filterDmp, setFilterDmp] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const q = useDebouncedValue(search);

  const tangList = tangState.khuMa === filterKhu ? tangState.rows : [];
  const tangLoading = !!filterKhu && tangState.khuMa !== filterKhu;

  // Danh sách phòng: phân trang phía server theo **mục** (nhóm đại diện +
  // phòng con, hoặc phòng độc lập) để nhóm không bị cắt ngang trang
  // (FE-PAG-01/02/03, UC-KS-PHONG-02).
  const list = usePagedList(phongService.getPage, {
    q,
    enabled: !!ksMa && (lookupLoaded || !!lookupError),
    params: { khuMa: filterKhu, tangStt: filterTang, dmpMa: filterDmp, gomNhom: true },
  });

  // Chọn nhiều để sửa hàng loạt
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

  const [giaModalOpen, setGiaModalOpen] = useState(false);
  const [tnModalOpen, setTnModalOpen] = useState(false);

  // Khu + hạng phòng cho bộ lọc; lần đầu tự chọn khu đầu tiên.
  useEffect(() => {
    if (!ksMa) return;
    let active = true;
    Promise.all([khuService.getAllByKs(), danhMucPhongService.getAllByKs()])
      .then(([khu, dmp]) => {
        if (!active) return;
        const khuRows = khu || [];
        setKhuList(khuRows);
        setDmpList(dmp || []);
        setLookupLoaded(true);
        setLookupError("");
        setFilterKhu((current) => current || khuRows[0]?.khu_ma || "");
      })
      .catch((error) => {
        if (!active) return;
        setLookupLoaded(true);
        setLookupError(error?.message || "Không tải được danh sách khu");
      });
    return () => {
      active = false;
    };
  }, [ksMa]);

  // Số đếm phòng theo cây khu → tầng (UC-KS-PHONG-02).
  useEffect(() => {
    if (!ksMa) return;
    let active = true;
    phongService
      .getTreeStats()
      .then((rows) => {
        if (!active) return;
        setTreeStats(rows || []);
        setStatsError("");
      })
      .catch((error) => {
        if (!active) return;
        setStatsError(
          error?.message || "Không tải được số đếm phòng theo khu/tầng",
        );
      });
    return () => {
      active = false;
    };
  }, [ksMa, statsKey]);

  // Tầng của khu đang chọn; tự chọn tầng đầu tiên khi vừa đổi khu.
  useEffect(() => {
    if (!filterKhu) return;
    let active = true;
    tangService
      .getAllByKhu(filterKhu)
      .then((rows) => {
        if (!active) return;
        const listTang = rows || [];
        setTangState({ khuMa: filterKhu, rows: listTang });
        setFilterTang((current) => current || listTang[0]?.tang_stt || "");
      })
      .catch(() => {
        if (active) setTangState({ khuMa: filterKhu, rows: [] });
      });
    return () => {
      active = false;
    };
  }, [filterKhu]);

  const reload = list.reload;

  const goFirstPage = () => {
    // Đổi bộ lọc ⇒ về trang 1 (FE-PAG-05)
    if (list.page !== 1) list.setPage(1);
  };

  const handleSelectKhu = (khuMa) => {
    setSelectedMas([]);
    setFilterTang("");
    setFilterKhu(khuMa);
    if (!khuMa) {
      setTangState({ khuMa: "", rows: [] });
      setSidebarOpen(false);
    }
    goFirstPage();
  };

  const handleSelectTang = (tangStt) => {
    setSelectedMas([]);
    setFilterTang(tangStt);
    setSidebarOpen(false);
    goFirstPage();
  };

  const handleDmpChange = (event) => {
    setSelectedMas([]);
    setFilterDmp(event.target.value);
    goFirstPage();
  };

  const handleSearchChange = (event) => {
    setSelectedMas([]);
    setSearch(event.target.value);
    goFirstPage();
  };

  const clearFilters = () => {
    setSelectedMas([]);
    setFilterDmp("");
    setSearch("");
    goFirstPage();
  };

  const toggleSelect = (phongMa) => {
    setSelectedMas((prev) =>
      prev.includes(phongMa)
        ? prev.filter((id) => id !== phongMa)
        : [...prev, phongMa],
    );
  };

  const refreshAfterBulk = () => {
    setSelectedMas([]);
    reload();
    setStatsKey((value) => value + 1);
  };

  const handleBulkGia = async (payload) => {
    const data = await phongService.bulkUpdateGia(payload);
    const soPhong = data?.so_phong || payload.phongMas.length;
    const soCapNhat = data?.so_cap_nhat || 0;
    const soGiuNguyen = data?.so_giu_nguyen || 0;
    const soChenTruoc = data?.so_chen_truoc || 0;
    const message =
      soCapNhat === 0
        ? `Không có thay đổi: ${soGiuNguyen} phòng đã có đúng giá này.`
        : `Đã cập nhật ${soCapNhat}/${soPhong} phòng` +
          (soChenTruoc > 0
            ? `, ${soChenTruoc} phòng được thêm giá bán trước`
            : "") +
          (soGiuNguyen > 0 ? `, ${soGiuNguyen} phòng đã có giá này` : "") +
          ".";
    showToast(message, soCapNhat > 0 ? "success" : "info");
    refreshAfterBulk();
    return data;
  };

  // Popup đã tự hiện toast chi tiết (X/N phòng, Y phòng đã có sẵn); ở đây chỉ
  // bỏ tick + tải lại danh sách & số đếm để không ghi đè thông báo đó.
  const handleBulkTienNghiSaved = () => {
    refreshAfterBulk();
  };

  const openRoom = (phong) => {
    navigate(`/hotel/khu-tang/tang/${phong.tang_stt}?phong=${phong.phong_ma}`);
  };

  // Số đếm theo khu/tầng + phạm vi đang chọn
  const countByKhu = useMemo(() => {
    const map = {};
    treeStats.forEach((row) => {
      map[row.khuMa] = (map[row.khuMa] || 0) + row.tong;
    });
    return map;
  }, [treeStats]);

  const countByTang = useMemo(() => {
    const map = {};
    treeStats.forEach((row) => {
      map[row.tangStt] = row;
    });
    return map;
  }, [treeStats]);

  const totalRooms = useMemo(
    () => treeStats.reduce((sum, row) => sum + row.tong, 0),
    [treeStats],
  );

  const scopeStats = useMemo(() => {
    return treeStats
      .filter(
        (row) =>
          (!filterKhu || row.khuMa === filterKhu) &&
          (!filterTang || row.tangStt === filterTang),
      )
      .reduce(
        (acc, row) => ({
          tong: acc.tong + row.tong,
          choDuyet: acc.choDuyet + row.choDuyet,
          daDuyet: acc.daDuyet + row.daDuyet,
        }),
        { tong: 0, choDuyet: 0, daDuyet: 0 },
      );
  }, [treeStats, filterKhu, filterTang]);

  const selectedKhu = khuList.find((khu) => khu.khu_ma === filterKhu);
  const selectedTang = tangList.find(
    (tang) => tang.tang_stt === filterTang,
  );

  const scopeTitle = selectedTang
    ? floorLabel(selectedTang.tang_ten)
    : selectedKhu
      ? `${selectedKhu.khu_ten} · tất cả tầng`
      : "Tất cả phòng";

  const scopeSubtitle = selectedKhu?.khu_ten || "Toàn bộ khách sạn";

  const hasFilter = !!(filterDmp || search);

  const isEmpty = !list.loading && list.total === 0;

  return (
    <div className="mx-auto w-full max-w-content space-y-5 p-4 pb-24 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý Tất cả Phòng
          </h1>
          <p className="text-sm text-slate-500">
            Chọn Khu → Tầng ở cột trái; tick phòng đại diện (hoặc độc lập) để
            sửa hàng loạt.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)] 3xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* CỘT TRÁI: KHU → TẦNG */}
        <aside className="min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
          <button
            type="button"
            onClick={() => setSidebarOpen((value) => !value)}
            aria-expanded={sidebarOpen}
            aria-controls="khu-tang-panel"
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm lg:hidden"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-blue-600">
                account_tree
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-slate-500">
                  Khu &amp; Tầng
                </span>
                <span className="block truncate text-sm font-semibold text-slate-800">
                  {scopeTitle}
                </span>
              </span>
            </span>
            <span
              className={`material-symbols-outlined text-[20px] text-slate-400 transition-transform ${sidebarOpen ? "rotate-180" : ""}`}
            >
              expand_more
            </span>
          </button>

          <div
            id="khu-tang-panel"
            className={`${sidebarOpen ? "mt-3 block" : "hidden"} lg:mt-0 lg:block`}
          >
            <KhuTangSidebar
              khuList={khuList}
              tangList={tangList}
              countByKhu={countByKhu}
              countByTang={countByTang}
              totalRooms={totalRooms}
              filterKhu={filterKhu}
              filterTang={filterTang}
              loading={!lookupLoaded && !lookupError}
              tangLoading={tangLoading}
              error={lookupError}
              onSelectKhu={handleSelectKhu}
              onSelectTang={handleSelectTang}
            />
          </div>
        </aside>

        {/* CỘT PHẢI: DANH SÁCH PHÒNG CỦA PHẠM VI ĐANG CHỌN */}
        <section className="min-w-0 space-y-4">
          <PhongScopeHeader
            scopeTitle={scopeTitle}
            scopeSubtitle={scopeSubtitle}
            stats={scopeStats}
            statsError={statsError}
            dmpList={dmpList}
            filterDmp={filterDmp}
            search={search}
            hasFilter={hasFilter}
            onDmpChange={handleDmpChange}
            onSearchChange={handleSearchChange}
            onClearFilters={clearFilters}
          />

          {list.error && (
            <p
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
              role="alert"
            >
              {list.error}
            </p>
          )}

          {list.loading && list.items.length === 0 ? (
            <div className="flex justify-center py-20">
              <span className="material-symbols-outlined animate-spin text-[32px] text-blue-500">
                progress_activity
              </span>
            </div>
          ) : isEmpty ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-20 text-center">
              <span className="material-symbols-outlined mb-2 text-[48px] text-slate-300">
                bed
              </span>
              <p className="text-slate-500">
                {hasFilter
                  ? "Không tìm thấy phòng nào phù hợp."
                  : "Khu/tầng này chưa có phòng nào."}
              </p>
            </div>
          ) : (
            <PhongGrid
              items={list.items}
              selectedMas={selectedMas}
              loading={list.loading}
              scopeKhuMa={filterKhu}
              scopeTangStt={filterTang}
              onToggle={toggleSelect}
              onOpen={openRoom}
            />
          )}

          <Pagination
            page={list.page}
            pageSize={list.pageSize}
            total={list.total}
            totalPages={list.totalPages}
            totalLabel="nhóm/phòng"
            onPageChange={list.setPage}
            onPageSizeChange={list.setPageSize}
            disabled={list.loading}
          />
        </section>
      </div>

      <PhongBulkBar
        count={selectedMas.length}
        onOpenGia={() => setGiaModalOpen(true)}
        onOpenTienNghi={() => setTnModalOpen(true)}
      />

      {giaModalOpen && (
        <BulkGiaModal
          isOpen={giaModalOpen}
          onClose={() => setGiaModalOpen(false)}
          selectedMas={selectedMas}
          ksMa={ksMa}
          onSuccess={handleBulkGia}
          showToast={showToast}
        />
      )}
      {tnModalOpen && (
        <BulkTienNghiModal
          onClose={() => setTnModalOpen(false)}
          selectedMas={selectedMas}
          showToast={showToast}
          onSaved={handleBulkTienNghiSaved}
        />
      )}
      <ToastNotification toast={toast} />
    </div>
  );
};

export default QuanLyTatCaPhong;
