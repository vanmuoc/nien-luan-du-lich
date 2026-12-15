import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import { khuService } from "../../services/khachsan/khuService";
import { tangService } from "../../services/khachsan/tangService";
import { phongService } from "../../services/khachsan/phongService";
import TienNghiPhongPanel from "../../components/hotel/TienNghiPhongPanel";
import Pagination from "../../components/common/Pagination";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { moTaPhong } from "../../utils/nhanPhong";

const QuanLyTienNghiPhong = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const [khuList, setKhuList] = useState([]);
  const [selectedKhu, setSelectedKhu] = useState(null);
  const [tangList, setTangList] = useState([]);
  const [selectedTang, setSelectedTang] = useState(null);
  const [selectedPhong, setSelectedPhong] = useState(null);
  const [search, setSearch] = useState("");

  const q = useDebouncedValue(search);

  // Danh sách phòng của tầng: phân trang phía server (FE-PAG-01/02).
  // Chỉ phòng đại diện (hoặc phòng độc lập) có tiện nghi riêng; phòng vật lý đọc ké.
  const roomList = usePagedList(phongService.getPage, {
    q,
    paramKey: "phongPage",
    pageSizeKey: "phongPageSize",
    enabled: !!ksMa && !!selectedTang,
    params: { tangStt: selectedTang?.tang_stt || "", chiChon: "true" },
  });

  // Tải danh sách Khu (bảng tra cứu cho selector, trần 1000 dòng)
  useEffect(() => {
    if (!ksMa) return;
    let active = true;
    khuService.getAllByKs().then((list) => {
      if (!active) return;
      const rows = list || [];
      setKhuList(rows);
      setSelectedKhu(rows[0] || null);
    });
    return () => {
      active = false;
    };
  }, [ksMa]);

  // Đổi Khu → tải Tầng và chọn tầng đầu tiên
  useEffect(() => {
    setSelectedTang(null);
    setTangList([]);
    if (!selectedKhu) return;
    let active = true;
    tangService.getAllByKhu(selectedKhu.khu_ma).then((list) => {
      if (!active) return;
      const rows = list || [];
      setTangList(rows);
      setSelectedTang(rows[0] || null);
    });
    return () => {
      active = false;
    };
  }, [selectedKhu]);

  // Đổi Tầng → đóng bảng tiện nghi cũ, xoá từ khoá, về trang 1
  const handleSelectTang = (tang) => {
    setSelectedPhong(null);
    setSearch("");
    setSelectedTang(tang);
    if (roomList.page !== 1) roomList.setPage(1);
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    if (roomList.page !== 1) roomList.setPage(1);
  };

  const rooms = roomList.items;
  const hasPanel = !!selectedPhong;
  const gridCols = hasPanel
    ? "xl:grid-cols-[240px_minmax(0,1fr)_380px]"
    : "xl:grid-cols-[240px_minmax(0,1fr)]";

  return (
    <div className="mx-auto w-full max-w-content space-y-6 p-4 sm:p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Quản lý hạ tầng
        </p>
        <h1 className="text-2xl font-bold text-slate-900">Tiện nghi phòng</h1>
        <p className="text-sm text-slate-500">
          Chọn khu và tầng bên trái, sau đó bấm vào phòng để quản lý tiện nghi.
        </p>
      </div>

      {khuList.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <span className="material-symbols-outlined mb-2 text-[40px] text-slate-300">
            domain_disabled
          </span>
          <p className="font-medium text-slate-700">Chưa có khu nào</p>
          <p className="mt-1 text-sm text-slate-500">
            Hãy tạo khu và tầng ở mục Khu &amp; Tầng trước.
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)] ${gridCols}`}
        >
          {/* Cột trái: Khu → Tầng */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-6">
            <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Khu &amp; Tầng
            </p>
            <div className="space-y-1">
              {khuList.map((khu) => {
                const active = selectedKhu?.khu_ma === khu.khu_ma;
                return (
                  <div key={khu.khu_ma}>
                    <button
                      onClick={() => setSelectedKhu(khu)}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        domain
                      </span>
                      <span className="truncate">{khu.khu_ten}</span>
                    </button>

                    {active && (
                      <div className="ml-5 mt-1 space-y-0.5 border-l border-slate-200 pl-3">
                        {tangList.length === 0 ? (
                          <p className="py-1.5 text-xs italic text-slate-400">
                            Khu này chưa có tầng
                          </p>
                        ) : (
                          tangList.map((t) => {
                            const activeTang =
                              selectedTang?.tang_stt === t.tang_stt;
                            return (
                              <button
                                key={t.tang_stt}
                                onClick={() => handleSelectTang(t)}
                                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
                                  activeTang
                                    ? "bg-primary text-white font-semibold"
                                    : "text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                Tầng {t.tang_ten}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Cột giữa: danh sách phòng */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {selectedTang
                    ? `Tầng ${selectedTang.tang_ten}`
                    : "Chưa chọn tầng"}
                </h2>
                <p className="text-xs text-slate-500">
                  {roomList.total} phòng đại diện · phòng vật lý dùng chung tiện nghi
                </p>
              </div>
              <div className="relative sm:w-64">
                <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400">
                  search
                </span>
                <input
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Tìm tên hoặc mã phòng"
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>

            {roomList.error && (
              <p
                className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                role="alert"
              >
                {roomList.error}
              </p>
            )}

            {roomList.loading && rooms.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Đang tải phòng...
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <span className="material-symbols-outlined text-[28px]">
                    {search ? "search_off" : "meeting_room"}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  {search
                    ? "Không tìm thấy phòng phù hợp"
                    : "Tầng này chưa có phòng"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {search
                    ? "Thử tìm với từ khóa khác."
                    : "Thêm phòng ở mục Khu & Tầng trước."}
                </p>
              </div>
            ) : (
              <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {roomList.loading && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center bg-white/60 pt-6">
                    <span className="material-symbols-outlined animate-spin text-[24px] text-primary">
                      progress_activity
                    </span>
                  </div>
                )}
                {rooms.map((p) => {
                  const active = selectedPhong?.phong_ma === p.phong_ma;
                  return (
                    <button
                      key={p.phong_ma}
                      onClick={() => setSelectedPhong(p)}
                      className={`flex flex-col rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                        active
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-slate-200 bg-slate-50/60 hover:border-primary/30 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${
                          active
                            ? "bg-primary text-white"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          bed
                        </span>
                      </span>
                      <span className="font-bold text-slate-900">
                        {moTaPhong(p)}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {p.phong_ma}
                      </span>
                      <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary">
                        Quản lý tiện nghi
                        <span className="material-symbols-outlined text-[14px]">
                          arrow_forward
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <Pagination
              page={roomList.page}
              pageSize={roomList.pageSize}
              total={roomList.total}
              totalPages={roomList.totalPages}
              onPageChange={roomList.setPage}
              onPageSizeChange={roomList.setPageSize}
              disabled={roomList.loading}
            />
          </section>

          {/* Cột phải: tiện nghi của phòng đang chọn */}
          {hasPanel && (
            <div className="lg:col-span-2 xl:col-span-1 xl:sticky xl:top-6">
              <TienNghiPhongPanel
                key={selectedPhong.phong_ma}
                phong={selectedPhong}
                onClose={() => setSelectedPhong(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuanLyTienNghiPhong;
