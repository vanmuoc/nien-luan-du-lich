import { useState, useEffect, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import { khuService } from "../../services/khachsan/khuService";
import { tangService } from "../../services/khachsan/tangService";
import { phongService } from "../../services/khachsan/phongService";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import ThemTangModal from "../../components/hotel/ThemTangModal";
import StatusCountBadges from "../../components/hotel/khu/StatusCountBadges";
import { useConfirm } from "../../contexts/ConfirmContext";
import { usePagedList } from "../../hooks/usePagedList";

const KhuTangCRUD = () => {
  const confirm = useConfirm();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const [selectedKhu, setSelectedKhu] = useState(null);

  // Hai danh sách phân trang độc lập trên cùng trang → khác paramKey (FE-PAG-10)
  const khuList = usePagedList(khuService.getPage, {
    paramKey: "khuPage",
    pageSizeKey: "khuPageSize",
    enabled: !!ksMa,
    removeItem: khuService.remove,
  });

  const tangList = usePagedList(tangService.getPage, {
    paramKey: "tangPage",
    pageSizeKey: "tangPageSize",
    enabled: !!selectedKhu,
    params: { khuMa: selectedKhu?.khu_ma || "" },
    removeItem: tangService.remove,
  });

  // Số phòng theo trạng thái của từng tầng (UC-KS-KHUTANG-01). Một request
  // cho cả khách sạn nên số đếm không phụ thuộc trang khu/tầng đang xem.
  const [treeStats, setTreeStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [statsToken, setStatsToken] = useState(0);

  useEffect(() => {
    if (!ksMa) return undefined;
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
          error?.message || "Không tải được số phòng theo khu/tầng",
        );
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ksMa, statsToken]);

  const statsPending = statsLoading && treeStats.length === 0;

  // `theoTang[tang_stt]`: số phòng 4 trạng thái của tầng.
  const statsTheoTang = useMemo(() => {
    const map = {};
    treeStats.forEach((row) => {
      map[row.tangStt] = {
        tong: row.tong || 0,
        chuaGui: row.chuaGui || 0,
        choDuyet: row.choDuyet || 0,
        daDuyet: row.daDuyet || 0,
        dinhChi: row.dinhChi || 0,
      };
    });
    return map;
  }, [treeStats]);

  // `theoKhu[khu_ma]`: cộng toàn bộ tầng của khu (không cắt theo trang tầng).
  const statsTheoKhu = useMemo(() => {
    const map = {};
    treeStats.forEach((row) => {
      const item = map[row.khuMa] || {
        tong: 0,
        chuaGui: 0,
        choDuyet: 0,
        daDuyet: 0,
        dinhChi: 0,
      };
      item.tong += row.tong || 0;
      item.chuaGui += row.chuaGui || 0;
      item.choDuyet += row.choDuyet || 0;
      item.daDuyet += row.daDuyet || 0;
      item.dinhChi += row.dinhChi || 0;
      map[row.khuMa] = item;
    });
    return map;
  }, [treeStats]);

  const reloadStats = () => {
    setStatsLoading(true);
    setStatsToken((value) => value + 1);
  };

  // State Drawer Khu
  const [isKhuDrawerOpen, setIsKhuDrawerOpen] = useState(false);
  const [editingKhu, setEditingKhu] = useState(null);
  const [khuForm, setKhuForm] = useState({ khu_ten: "", khu_mota: "" });
  const [khuError, setKhuError] = useState("");

  // State Tầng
  const [isTangModalOpen, setIsTangModalOpen] = useState(false);

  // State Edit Tầng
  const [editingTang, setEditingTang] = useState(null);
  const [editTangForm, setEditTangForm] = useState({ tang_ten: "" });

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  // Chọn khu đầu tiên khi trang vừa tải xong
  useEffect(() => {
    if (!selectedKhu && khuList.items.length > 0) {
      setSelectedKhu(khuList.items[0]);
    }
  }, [khuList.items, selectedKhu]);

  /* ================= KHU ACTIONS ================= */
  // Đổi khu ⇒ danh sách tầng quay về trang 1 (FE-PAG-05)
  const selectKhu = (khu) => {
    setSelectedKhu(khu);
    if (tangList.page !== 1) tangList.setPage(1);
  };

  const handleOpenAddKhu = () => {
    setEditingKhu(null);
    setKhuForm({ khu_ten: "", khu_mota: "" });
    setKhuError("");
    setIsKhuDrawerOpen(true);
  };

  const handleOpenEditKhu = (khu) => {
    setEditingKhu(khu);
    setKhuForm({ khu_ten: khu.khu_ten || "", khu_mota: khu.khu_mota || "" });
    setKhuError("");
    setIsKhuDrawerOpen(true);
  };

  const handleSaveKhu = async (e) => {
    e.preventDefault();
    if (!khuForm.khu_ten.trim()) return setKhuError("Vui lòng nhập tên Khu.");
    try {
      if (editingKhu) {
        await khuService.update(editingKhu.khu_ma, khuForm);
        showToast("Cập nhật Khu thành công!");
        if (selectedKhu?.khu_ma === editingKhu.khu_ma) {
          setSelectedKhu({ ...selectedKhu, ...khuForm });
        }
      } else {
        await khuService.create(khuForm);
        showToast("Thêm Khu thành công!");
      }
      setIsKhuDrawerOpen(false);
      khuList.reload();
    } catch (error) {
      setKhuError(error.response?.data?.message || "Lỗi khi lưu Khu");
    }
  };

  const handleDeleteKhu = async (id, name) => {
    const ok = await confirm(
      `CẢNH BÁO: Xóa Khu "${name}" sẽ XÓA TOÀN BỘ TẦNG và PHÒNG bên trong. Bạn chắc chắn chứ?`,
      { title: "Xác nhận xoá", confirmText: "Xoá", danger: true },
    );
    if (!ok) return;

    try {
      if (selectedKhu?.khu_ma === id) setSelectedKhu(null);
      await khuList.remove(id);
      showToast("Đã xóa Khu!");
    } catch (error) {
      showToast("Lỗi khi xóa Khu", "error");
    }
  };

  /* ================= TẦNG ACTIONS ================= */
  const handleOpenThemTang = () => {
    if (!selectedKhu) return;
    setIsTangModalOpen(true);
  };

  const handleSubmitThemTang = async (data) => {
    if (!selectedKhu) return;
    const khuMa = selectedKhu.khu_ma;
    try {
      if (data.mode === "single") {
        await tangService.create({ tang_ten: data.tang_ten, khu_ma: khuMa });
      } else {
        // ✅ Truyền thêm tiền tố và hậu tố xuống API
        await tangService.createBulk({
          tu_tang: data.tu_tang,
          den_tang: data.den_tang,
          khu_ma: khuMa,
          tien_to: data.tien_to,
          hau_to: data.hau_to,
        });
      }
      showToast("Thêm Tầng thành công!");
      setIsTangModalOpen(false);
      tangList.reload();
      khuList.reload();
      reloadStats();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi thêm tầng", "error");
    }
  };

  const handleOpenEditTang = (tang) => {
    setEditingTang(tang);
    setEditTangForm({ tang_ten: tang.tang_ten });
  };

  const handleSaveEditTang = async (e) => {
    e.preventDefault();
    if (!editTangForm.tang_ten || String(editTangForm.tang_ten).trim() === "")
      return;
    try {
      await tangService.update(editingTang.tang_stt, editTangForm);
      showToast("Cập nhật Tầng thành công!");
      setEditingTang(null);
      tangList.reload();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi sửa Tầng", "error");
    }
  };

  const handleDeleteTang = async (tang) => {
    const ok = await confirm(
      `Xóa Tầng ${tang.tang_ten}? (Sẽ xóa toàn bộ phòng bên trong)`,
      { title: "Xác nhận xoá", confirmText: "Xoá", danger: true },
    );
    if (!ok) return;

    try {
      await tangList.remove(tang.tang_stt);
      showToast("Đã xóa Tầng!");
      khuList.reload();
      reloadStats();
    } catch (error) {
      showToast("Lỗi khi xóa Tầng", "error");
    }
  };

  // ✅ Đổi thứ tự tầng bằng cách hoán đổi `thu_tu` của 2 tầng liền kề trong trang
  const handleMoveOrder = async (currentIndex, direction) => {
    const rows = tangList.items;
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= rows.length) return;

    const currentTang = rows[currentIndex];
    const targetTang = rows[targetIndex];
    const offset = (tangList.page - 1) * tangList.pageSize;
    let currentOrder = targetTang.thu_tu;
    let targetOrder = currentTang.thu_tu;
    // Dữ liệu cũ có thể trùng/thiếu `thu_tu` ⇒ dùng vị trí trong trang
    if (
      currentOrder == null ||
      targetOrder == null ||
      Number(currentOrder) === Number(targetOrder)
    ) {
      currentOrder = offset + targetIndex + 1;
      targetOrder = offset + currentIndex + 1;
    }

    try {
      await Promise.all([
        tangService.updateOrder(currentTang.tang_stt, currentOrder),
        tangService.updateOrder(targetTang.tang_stt, targetOrder),
      ]);
      tangList.reload();
    } catch (error) {
      showToast("Lỗi khi cập nhật thứ tự", "error");
      tangList.reload();
    }
  };

  const handleOpenPhongPage = (khu, tang) => {
    navigate(`/hotel/khu-tang/tang/${tang.tang_stt}`, {
      state: { tang, khuTen: khu.khu_ten },
    });
  };

  /* ================= RENDER ================= */
  const currentTangs = selectedKhu ? tangList.items : [];

  return (
    <div className="flex min-h-[calc(100dvh-80px)] flex-col gap-4 bg-slate-50 p-4 md:flex-row md:gap-6 md:p-6 lg:h-[calc(100dvh-80px)] lg:overflow-hidden">
      {/* ===== CỘT TRÁI: DANH SÁCH KHU ===== */}
      <div className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:w-[320px]">
        <div className="z-10 flex items-center justify-between border-b border-slate-100 bg-white p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Danh sách Khu</h2>
            <p className="text-xs text-slate-500 mt-1">
              {khuList.total} khu vực
            </p>
          </div>
          <button
            onClick={handleOpenAddKhu}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm transition hover:bg-blue-600"
            title="Thêm Khu mới"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          {khuList.error && (
            <p className="px-2 py-3 text-sm text-red-600" role="alert">
              {khuList.error}
            </p>
          )}
          {khuList.loading && khuList.items.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              Đang tải...
            </div>
          ) : khuList.items.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              Chưa có khu nào. Hãy tạo mới.
            </div>
          ) : (
            khuList.items.map((khu) => {
              const isActive = selectedKhu?.khu_ma === khu.khu_ma;
              return (
                <div
                  key={khu.khu_ma}
                  onClick={() => selectKhu(khu)}
                  className={`group flex cursor-pointer items-center justify-between rounded-xl p-3 transition-all ${
                    isActive
                      ? "bg-blue-50 border border-blue-500/30 shadow-sm"
                      : "hover:bg-slate-50 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        isActive
                          ? "bg-blue-500 text-white"
                          : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        domain
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`font-semibold truncate ${
                          isActive ? "text-blue-600" : "text-slate-700"
                        }`}
                      >
                        {khu.khu_ten}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {khu.so_tang || 0} tầng ·{" "}
                        {statsPending || statsError
                          ? "—"
                          : statsTheoKhu[khu.khu_ma]?.tong || 0}{" "}
                        phòng
                      </p>
                      <StatusCountBadges
                        variant="inline"
                        counts={statsTheoKhu[khu.khu_ma]}
                        loading={statsPending}
                        error={statsError}
                      />
                    </div>
                  </div>

                  {/* Nút Edit/Delete hiện khi hover */}
                  <div
                    className={`flex items-center gap-1 ${
                      isActive
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditKhu(khu);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-500/10 rounded-md transition"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        edit
                      </span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteKhu(khu.khu_ma, khu.khu_ten);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-slate-100 px-3 py-2">
          <Pagination
            page={khuList.page}
            pageSize={khuList.pageSize}
            total={khuList.total}
            totalPages={khuList.totalPages}
            onPageChange={khuList.setPage}
            onPageSizeChange={khuList.setPageSize}
            disabled={khuList.loading}
            className="!mt-0"
          />
        </div>
      </div>

      {/* ===== CỘT PHẢI: CHI TIẾT TẦNG ===== */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {!selectedKhu ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-slate-400">
            <span className="material-symbols-outlined text-[64px] mb-4 text-slate-200">
              domain_disabled
            </span>
            <h3 className="text-lg font-semibold text-slate-600 mb-1">
              Chưa chọn Khu vực
            </h3>
            <p className="text-sm">
              Vui lòng chọn một Khu bên trái để xem danh sách Tầng.
            </p>
          </div>
        ) : (
          <>
            {/* Header Cột Phải */}
            <div className="z-10 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-white p-4 sm:p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-slate-800">
                    {selectedKhu.khu_ten}
                  </h2>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                    {tangList.total} tầng
                    {!statsPending &&
                    !statsError &&
                    selectedKhu
                      ? ` · ${statsTheoKhu[selectedKhu.khu_ma]?.tong || 0} phòng`
                      : ""}
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {selectedKhu.khu_mota || "Chưa có mô tả cho khu này."}
                </p>
              </div>
              <button
                onClick={handleOpenThemTang}
                className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-600 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  add
                </span>
                Thêm Tầng
              </button>
            </div>

            {/* Danh sách Tầng */}
            <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 sm:p-6">
              {statsError && (
                <div
                  className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700"
                  role="status"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    error
                  </span>
                  <span className="min-w-0 flex-1">
                    Không tải được số phòng theo trạng thái. Danh sách khu/tầng
                    vẫn dùng bình thường.
                  </span>
                  <button
                    type="button"
                    onClick={reloadStats}
                    className="font-semibold underline"
                  >
                    Thử lại
                  </button>
                </div>
              )}
              {tangList.error && (
                <p
                  className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                  role="alert"
                >
                  {tangList.error}
                </p>
              )}
              {tangList.loading && currentTangs.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-20 text-slate-500 text-sm">
                  <span className="material-symbols-outlined animate-spin text-[20px]">
                    progress_activity
                  </span>
                  Đang tải danh sách tầng...
                </div>
              ) : currentTangs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <span className="material-symbols-outlined text-[32px]">
                      layers_clear
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-700">
                    Khu này chưa có tầng nào
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 mb-4">
                    Bấm nút "Thêm Tầng" ở góc trên để bắt đầu thiết lập.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6">
                    {currentTangs.map((tang, index) => (
                      <div
                        key={tang.tang_stt}
                        onClick={() => handleOpenPhongPage(selectedKhu, tang)}
                        className="group relative flex min-h-[172px] cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-500/50 hover:shadow-md"
                      >
                        <div>
                          <span className="material-symbols-outlined text-[28px] text-blue-500 mb-2">
                            layers
                          </span>
                          {/* ✅ Hiển thị Tên Tầng trực tiếp (không tự động ghép chữ "Tầng") */}
                          <h4
                            className="font-bold text-slate-800 text-lg line-clamp-2"
                            title={tang.tang_ten}
                          >
                            {tang.tang_ten}
                          </h4>
                          <p className="mt-1 text-xs font-medium tabular-nums text-slate-500">
                            {statsPending
                              ? "Đang đếm phòng…"
                              : statsError
                                ? "— phòng"
                                : `${statsTheoTang[tang.tang_stt]?.tong || 0} phòng`}
                          </p>
                          <StatusCountBadges
                            className="mt-2"
                            counts={statsTheoTang[tang.tang_stt]}
                            loading={statsPending}
                            error={statsError}
                          />
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          <span className="text-xs font-semibold text-blue-600 flex items-center gap-1 group-hover:underline">
                            Xem phòng{" "}
                            <span className="material-symbols-outlined text-[14px]">
                              arrow_forward
                            </span>
                          </span>

                          {/* Action Buttons (Hover) */}
                          <div className="absolute top-2 right-2 flex items-center gap-1 rounded-md border border-slate-100 bg-white/90 p-1 opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                            {/* ✅ NÚT DI CHUYỂN LÊN/XUỐNG */}
                            <div className="flex flex-col mr-1 border-r border-slate-200 pr-1">
                              <button
                                disabled={index === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveOrder(index, "up");
                                }}
                                className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-slate-400"
                                title="Di chuyển lên"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  keyboard_arrow_up
                                </span>
                              </button>
                              <button
                                disabled={index === currentTangs.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveOrder(index, "down");
                                }}
                                className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-slate-400"
                                title="Di chuyển xuống"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  keyboard_arrow_down
                                </span>
                              </button>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditTang(tang);
                              }}
                              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 transition"
                              title="Sửa tên tầng"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                edit
                              </span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTang(tang);
                              }}
                              className="p-1.5 rounded-md text-slate-500 hover:text-red-500 transition"
                              title="Xóa tầng"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Pagination
                    page={tangList.page}
                    pageSize={tangList.pageSize}
                    total={tangList.total}
                    totalPages={tangList.totalPages}
                    onPageChange={tangList.setPage}
                    onPageSizeChange={tangList.setPageSize}
                    disabled={tangList.loading}
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* ===== CÁC MODAL / DRAWER ===== */}

      {/* 1. Drawer Thêm/Sửa Khu */}
      <CrudDrawer
        isOpen={isKhuDrawerOpen}
        onClose={() => setIsKhuDrawerOpen(false)}
        title={editingKhu ? "Sửa Khu" : "Thêm Khu Mới"}
        description="Thông tin Khu vực"
        isEditing={!!editingKhu}
        onSubmit={handleSaveKhu}
        error={khuError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold block mb-1.5 text-slate-700">
              Tên Khu <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={khuForm.khu_ten}
              onChange={(e) =>
                setKhuForm({ ...khuForm, khu_ten: e.target.value })
              }
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              placeholder="VD: Khu A, Khu VIP..."
            />
          </div>
          <div>
            <label className="text-sm font-semibold block mb-1.5 text-slate-700">
              Mô tả
            </label>
            <textarea
              value={khuForm.khu_mota}
              onChange={(e) =>
                setKhuForm({ ...khuForm, khu_mota: e.target.value })
              }
              rows="3"
              className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              placeholder="Mô tả chi tiết về khu vực này..."
            />
          </div>
        </div>
      </CrudDrawer>

      {/* 2. Modal Thêm Tầng */}
      <ThemTangModal
        isOpen={isTangModalOpen}
        onClose={() => setIsTangModalOpen(false)}
        onSubmit={handleSubmitThemTang}
        khuTen={selectedKhu?.khu_ten}
      />

      {/* 3. Drawer Sửa Tầng */}
      <CrudDrawer
        isOpen={!!editingTang}
        onClose={() => setEditingTang(null)}
        title="Sửa Tên Tầng"
        description={`Cập nhật tên tầng của Khu ${selectedKhu?.khu_ten}`}
        isEditing={true}
        onSubmit={handleSaveEditTang}
        error={""}
      >
        <div>
          <label className="text-sm font-semibold block mb-1.5 text-slate-700">
            Tên Tầng <span className="text-red-500">*</span>
          </label>
          <input
            required
            type="text" // ✅ Đã đổi thành text để cho phép nhập chữ
            value={editTangForm.tang_ten}
            onChange={(e) => setEditTangForm({ tang_ten: e.target.value })}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>
      </CrudDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default KhuTangCRUD;
