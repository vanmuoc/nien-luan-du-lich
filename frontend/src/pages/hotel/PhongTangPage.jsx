import { useState, useEffect, useContext, useMemo, useCallback } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import { tangService } from "../../services/khachsan/tangService";
import { phongService } from "../../services/khachsan/phongService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import usePhongGia from "../../hooks/usePhongGia";
import usePhongTienNghi from "../../hooks/usePhongTienNghi";
import usePhongHinhAnh from "../../hooks/usePhongHinhAnh";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useColumnResize } from "../../hooks/useColumnResize";
import PhongGallery from "../../components/hotel/phong/PhongGallery";
import PhongHinhAnhSection from "../../components/hotel/phong/PhongHinhAnhSection";
import PhongTienNghiSection from "../../components/hotel/phong/PhongTienNghiSection";
import PhongBangGiaSection from "../../components/hotel/phong/PhongBangGiaSection";
import PhongLichGia from "../../components/hotel/phong/PhongLichGia";
import PhongThongTinPanel from "../../components/hotel/phong/PhongThongTinPanel";
import ThemPhongPanel from "../../components/hotel/phong/ThemPhongPanel";
import SuaPhongPanel from "../../components/hotel/phong/SuaPhongPanel";
import PhongChonDanhSach from "../../components/hotel/phong/PhongChonDanhSach";
import PhongChonDrawer from "../../components/hotel/phong/PhongChonDrawer";
import {
  useToast,
  buildGalleryImages,
  getStatusStyle,
} from "../../components/hotel/phong/phongShared";
import { useConfirm } from "../../contexts/ConfirmContext";
import { moTaPhong } from "../../utils/nhanPhong";
import { soGiaHieuLucHomNay, tongHopGiaMacDinh } from "../../utils/giaHieuLuc";

const EMPTY_STATS = { tong: 0, choDuyet: 0, daDuyet: 0 };

const PhongTangPage = () => {
  const confirm = useConfirm();
  const { tangStt } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const tangSttValue = Number.isNaN(Number(tangStt))
    ? tangStt
    : Number(tangStt);

  const [tang, setTang] = useState(location.state?.tang || null);
  const [khuTen, setKhuTen] = useState(location.state?.khuTen || "");
  const [previewTitle, setPreviewTitle] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [toast, showToast] = useToast();

  const [draftRates, setDraftRates] = useState({});
  const [draftDots, setDraftDots] = useState([]);
  const [draftAmenities, setDraftAmenities] = useState([]);
  const [draftImages, setDraftImages] = useState([]);
  const [creationMode, setCreationMode] = useState("bulk");
  const [draftQuantity, setDraftQuantity] = useState(1);

  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const column = useColumnResize();

  // Số liệu tầng: `key` cho biết dữ liệu ứng với lần tải nào (không setState trong effect)
  const [statsToken, setStatsToken] = useState(0);
  const [statsState, setStatsState] = useState({
    key: null,
    data: EMPTY_STATS,
    error: "",
  });

  // Chi tiết phòng đang chọn (kèm phòng cha/con) — cùng cơ chế `key`
  const [detailToken, setDetailToken] = useState(0);
  const [detailState, setDetailState] = useState({
    ma: null,
    data: null,
    error: "",
  });

  const phongParam = searchParams.get("phong");

  // Danh sách chọn phòng phân trang server, chỉ đại diện/độc lập (FE-PAG-01)
  const roomList = usePagedList(phongService.getPage, {
    q,
    paramKey: "phongPage",
    pageSizeKey: "phongPageSize",
    enabled: !!tang,
    params: { tangStt: tangSttValue, chiChon: "true" },
    removeItem: phongService.remove,
  });

  const tangLoaded = !!tang && String(tang.tang_stt) === String(tangStt);
  const tangLoading = !tangLoaded && !!ksMa;
  const firstRoomMa = roomList.items[0]?.phong_ma ?? null;

  const statsKey = `${tangSttValue}:${statsToken}`;
  const stats = statsState.key === statsKey ? statsState.data : EMPTY_STATS;
  const statsLoading = !!tang && statsState.key !== statsKey;
  const statsError = statsState.key === statsKey ? statsState.error : "";
  const floorEmpty = !!tang && !statsLoading && stats.tong === 0;

  const selectedMa = phongParam
    ? phongParam === "new"
      ? null
      : phongParam
    : firstRoomMa;
  const isCreating = phongParam === "new" || (!phongParam && floorEmpty);

  const detailReady = !!selectedMa && detailState.ma === selectedMa;
  const detail = detailReady ? detailState.data : null;
  const detailError = detailReady ? detailState.error : "";
  const detailLoading = !!selectedMa && !detailReady;

  // Đổi phòng ⇒ chỉ đổi `phong`, giữ nguyên tham số phân trang/tìm kiếm
  const selectPhong = useCallback(
    (ma) => {
      setIsEditing(false);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (ma == null) next.delete("phong");
          else next.set("phong", String(ma));
          return next;
        },
        { replace: true },
      );
      setPreviewTitle("");
      setDraftImages([]);
      if (ma === "new") {
        setDraftQuantity(1);
      } else {
        setDraftRates({});
        setDraftDots([]);
        setDraftAmenities([]);
      }
      setIsDrawerOpen(false);
    },
    [setSearchParams],
  );

  const handleSearchChange = (value) => {
    setSearch(value);
    // Đổi từ khoá ⇒ về trang 1 (FE-PAG-05)
    if (roomList.page !== 1) roomList.setPage(1);
  };

  // Tải tầng khi vào thẳng URL (không có state điều hướng)
  useEffect(() => {
    if (tangLoaded || !ksMa) return undefined;
    let active = true;
    tangService
      .getById(tangSttValue)
      .then((row) => {
        if (!active || !row) return;
        setTang(row);
        setKhuTen(row.khu_ten || "");
      })
      .catch(() => {
        if (active) showToast("Không tìm thấy tầng", "error");
      });
    return () => {
      active = false;
    };
  }, [tangLoaded, ksMa, tangSttValue, showToast]);

  // Đếm phòng theo trạng thái (3 badge dashboard)
  useEffect(() => {
    if (!tang) return undefined;
    let active = true;
    phongService
      .getStatsByTang(tangSttValue)
      .then((data) => {
        if (!active) return;
        setStatsState({
          key: `${tangSttValue}:${statsToken}`,
          data: {
            tong: data?.tong ?? 0,
            choDuyet: data?.choDuyet ?? 0,
            daDuyet: data?.daDuyet ?? 0,
          },
          error: "",
        });
      })
      .catch((error) => {
        if (!active) return;
        setStatsState({
          key: `${tangSttValue}:${statsToken}`,
          data: EMPTY_STATS,
          error:
            error.response?.data?.message || "Không tải được số liệu của tầng",
        });
      });
    return () => {
      active = false;
    };
  }, [tang, tangSttValue, statsToken]);

  // Chi tiết phòng đang chọn
  useEffect(() => {
    if (!selectedMa) return undefined;
    let active = true;
    phongService
      .getById(selectedMa)
      .then((data) => {
        if (!active) return;
        setDetailState({ ma: selectedMa, data, error: "" });
      })
      .catch((error) => {
        if (!active) return;
        setDetailState({
          ma: selectedMa,
          data: null,
          error:
            error.response?.data?.message || "Không tải được thông tin phòng",
        });
      });
    return () => {
      active = false;
    };
  }, [selectedMa, detailToken]);

  // Xoá hết phòng của trang hiện tại ⇒ lùi 1 trang (FE-PAG-06)
  useEffect(() => {
    if (roomList.loading) return;
    if (roomList.page > 1 && roomList.total > 0 && roomList.items.length === 0) {
      roomList.setPage(roomList.page - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomList.loading, roomList.items.length, roomList.page, roomList.total]);

  const listSelected =
    roomList.items.find((p) => p.phong_ma === selectedMa) || null;
  const selectedPhong = detail?.phong || listSelected || null;
  const parentRoom = detail?.parent || null;
  const childRooms = detail?.children || [];
  const pinnedRoom =
    selectedPhong && selectedMa && !listSelected ? selectedPhong : null;
  const pinnedNote = parentRoom ? `Thuộc: ${moTaPhong(parentRoom)}` : "";

  const gia = usePhongGia(selectedPhong?.phong_ma, ksMa);
  const tn = usePhongTienNghi(selectedPhong?.phong_ma);
  const hinhAnh = usePhongHinhAnh(selectedPhong?.phong_ma);

  useEffect(() => {
    if (tn.error) showToast(tn.error, "error");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tn.error]);

  const currentGia = isCreating
    ? {
        ...gia,
        giaMacDinh: draftRates,
        setGiaMacDinh: setDraftRates,
        cacDotGia: draftDots,
        setCacDotGia: setDraftDots,
        refreshDotGia: async () => {},
      }
    : gia;

  const currentTnData = isCreating ? draftAmenities : tn.data;

  const galleryImages = useMemo(
    () =>
      buildGalleryImages({
        roomImages: isCreating ? draftImages : hinhAnh.data,
        amenityRows: currentTnData,
      }),
    [currentTnData, draftImages, hinhAnh.data, isCreating],
  );

  // Backend chỉ coi "đã có bảng giá" khi có dòng MẶC ĐỊNH hiệu lực **hôm nay**; dòng hẹn
  // áp dụng tương lai không tính (UC-KS-PHONG-01 §3 mục 6) — checklist phải theo đúng luật đó.
  // Đếm trên `lichSuGia`: `giaMacDinh` chỉ giữ dòng đang mở của mỗi khung giờ nên dòng hẹn
  // áp dụng tương lai sẽ che mất dòng còn hiệu lực hôm nay.
  const tongHopGia = tongHopGiaMacDinh(currentGia.giaMacDinh);
  const soGiaHieuLuc = soGiaHieuLucHomNay(currentGia.lichSuGia);

  const progress = {
    danhMuc: Boolean(selectedPhong?.dmp_ma),
    nganhDichVu: Boolean(selectedPhong?.ndv_ma),
    loaiPhong: Boolean(selectedPhong?.lp_ma),
    anh: galleryImages.length > 0,
    tienNghi: currentTnData.length > 0,
    gia: soGiaHieuLuc > 0,
    giaChoApDung: tongHopGia.ngayChoApDung,
  };

  const title = isCreating
    ? previewTitle || "Phòng mới"
    : moTaPhong(selectedPhong);

  const isDaiDien = isCreating
    ? creationMode === "representative"
    : selectedPhong?.is_dai_dien;

  const reloadStats = () => setStatsToken((value) => value + 1);

  const refreshDetail = () => {
    if (!selectedMa) return;
    setDetailState({ ma: null, data: null, error: "" });
    setDetailToken((value) => value + 1);
  };

  const handleCreate = async (baseInfo) => {
    const ratesPayload = Object.keys(draftRates)
      .map((kg_ma) => ({
        kg_ma,
        gp_giathue: Number(draftRates[kg_ma]?.gp_giathue || 0),
        so_luong: Number(draftRates[kg_ma]?.so_luong || 1),
      }))
      .filter((r) => r.gp_giathue > 0);

    const payload = {
      ...baseInfo,
      rates: ratesPayload,
      dots: draftDots,
      images: draftImages.map((img) => ({
        link: img.haphong_link,
        mota: img.haphong_mota,
        anhchinh: img.haphong_anhchinh,
      })),
      amenities: draftAmenities.map((item) => ({
        tn_ma: item.tn_ma,
        images: item.images.map((img) => ({
          link: img.link,
          mota: img.mota,
          anhchinh: img.anhchinh,
        })),
      })),
    };

    const created = await phongService.create(payload);
    showToast("Thêm phòng thành công!");

    setDraftRates({});
    setDraftDots([]);
    setDraftAmenities([]);
    setDraftImages([]);

    roomList.reload();
    reloadStats();

    const fresh = Array.isArray(created)
      ? created.find((p) => p.is_dai_dien) || created[0]
      : created;
    if (fresh?.phong_ma) selectPhong(fresh.phong_ma);
  };

  const handleEditSuccess = async () => {
    setIsEditing(false);
    showToast("Cập nhật phòng thành công!");
    refreshDetail();
    roomList.reload();
    reloadStats();
  };

  // Tiện nghi đổi (thêm/gỡ) ⇒ làm mới phòng đang xem + danh sách
  const handleReloadPhong = async () => {
    refreshDetail();
    roomList.reload();
    reloadStats();
  };

  const handleDelete = async (p) => {
    const confirmMsg = `Bạn có chắc chắn muốn xóa phòng "${moTaPhong(p)}"?\nHành động này không thể hoàn tác.`;
    if (
      !(await confirm(confirmMsg, {
        title: "Xác nhận xoá",
        confirmText: "Xoá",
        danger: true,
      }))
    )
      return;

    try {
      selectPhong(null);
      await roomList.remove(p.phong_ma);
      reloadStats();
      showToast(`Đã xóa phòng ${moTaPhong(p)}!`, "success");
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi xóa phòng", "error");
    }
  };

  const handleSubmitApproval = async (phongMa, yeuCau) => {
    try {
      await phongService.submitForApproval(phongMa, yeuCau);
      showToast("Đã gửi yêu cầu duyệt!");
      refreshDetail();
      roomList.reload();
      reloadStats();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi", "error");
    }
  };

  const dangTaiLanDau =
    !isCreating &&
    !selectedPhong &&
    (tangLoading ||
      roomList.loading ||
      detailLoading ||
      (statsLoading && !phongParam));

  const listProps = {
    list: roomList,
    selectedMa,
    isCreating,
    search,
    onSearchChange: handleSearchChange,
    onSelect: selectPhong,
    onCreate: () => selectPhong("new"),
    pinned: pinnedRoom,
    pinnedNote,
    onRetry: roomList.reload,
  };

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-content px-4 py-4 text-slate-800 sm:px-6 sm:py-6">
        {/* ===== BREADCRUMB + THỐNG KÊ ===== */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-500">
            <button
              type="button"
              onClick={() => navigate("/hotel/khu-tang")}
              className="inline-flex items-center gap-1 transition hover:text-blue-600"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_back
              </span>
              Khu &amp; Tầng
            </button>
            {khuTen && (
              <>
                <span>/</span>
                <span className="min-w-0 break-words">{khuTen}</span>
              </>
            )}
            <span>/</span>
            <span className="font-semibold text-slate-800">
              Tầng {tang?.tang_ten ?? ""}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
              Tổng phòng: {statsLoading ? "…" : stats.tong}
            </span>
            <span className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700">
              Chờ duyệt: {statsLoading ? "…" : stats.choDuyet}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
              Đã duyệt: {statsLoading ? "…" : stats.daDuyet}
            </span>
          </div>
        </div>

        {statsError && (
          <p
            className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
            role="alert"
          >
            {statsError}
            <button
              type="button"
              onClick={reloadStats}
              className="rounded-full border border-red-300 px-2 py-0.5 font-semibold hover:bg-red-100"
            >
              Thử lại
            </button>
          </p>
        )}

        {/* ===== THANH CHỌN PHÒNG (MOBILE) ===== */}
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-800">
              {isCreating ? title : selectedPhong?.phong_ten || "Chưa có phòng"}
            </p>
            {!isCreating && selectedPhong && (
              <span
                className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusStyle(selectedPhong.ttdp_ma).badge}`}
              >
                {selectedPhong.ttdp_ten || "Chưa duyệt"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
          >
            <span className="material-symbols-outlined text-[18px]">
              format_list_bulleted
            </span>
            Đổi phòng ({roomList.total})
          </button>
        </div>

        {/* ===== 3 CỘT: PHÒNG | DASHBOARD | THÔNG TIN ===== */}
        <div className="lg:flex lg:items-start lg:gap-3 xl:gap-6">
          <aside
            aria-label="Danh sách phòng"
            style={{ width: column.width }}
            className="hidden shrink-0 lg:sticky lg:top-4 lg:flex lg:h-[calc(100dvh-2rem)] lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:shadow-sm"
          >
            <PhongChonDanhSach {...listProps} />
          </aside>

          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Kéo để đổi độ rộng danh sách phòng"
            aria-valuemin={column.min}
            aria-valuemax={column.max}
            aria-valuenow={column.width}
            tabIndex={0}
            {...column.separatorProps}
            className={`sticky top-4 hidden h-[calc(100dvh-2rem)] w-1.5 shrink-0 cursor-col-resize rounded-full bg-slate-200 transition-colors hover:bg-blue-500/50 focus:bg-blue-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:block ${
              column.dragging ? "bg-blue-500/60" : ""
            }`}
          />

          <div className="min-w-0 flex-1">
            {detailError && (
              <div
                className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                role="alert"
              >
                {detailError}
                <button
                  type="button"
                  onClick={refreshDetail}
                  className="rounded-full border border-red-300 px-2 py-0.5 text-xs font-semibold hover:bg-red-100"
                >
                  Thử lại
                </button>
              </div>
            )}

            {dangTaiLanDau ? (
              <div className="space-y-4" aria-label="Đang tải phòng">
                <div className="h-9 w-2/3 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-56 animate-pulse rounded-2xl bg-slate-100" />
                <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
              </div>
            ) : isCreating || selectedPhong ? (
              <div
                key={selectedPhong?.phong_ma ?? "new"}
                className="min-w-0 space-y-8"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="break-words text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                    {title}
                  </h1>
                  {selectedPhong && (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(selectedPhong.ttdp_ma).badge}`}
                    >
                      {selectedPhong.ttdp_ten || "Chưa gửi duyệt"}
                    </span>
                  )}
                  {isDaiDien && (
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                      Phòng đại diện
                    </span>
                  )}
                  {parentRoom && (
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
                      Thuộc: {moTaPhong(parentRoom)}
                    </span>
                  )}
                </div>

                <PhongGallery
                  images={galleryImages}
                  emptyTitle={
                    isCreating ? "Ảnh phòng sẽ hiển thị tại đây" : undefined
                  }
                  emptyHint={
                    isCreating
                      ? "Thêm ảnh phòng hoặc tiện nghi kèm ảnh ở bên dưới để xem trước."
                      : undefined
                  }
                />

                <PhongHinhAnhSection
                  phong={isCreating ? null : selectedPhong}
                  isCreating={isCreating}
                  isReadOnly={!!parentRoom}
                  shareNote={
                    isCreating && creationMode === "bulk"
                      ? `Chế độ Hàng loạt: bộ ảnh này áp dụng cho cả ${draftQuantity} phòng trong dải.`
                      : ""
                  }
                  data={isCreating ? [] : hinhAnh.data}
                  loading={isCreating ? false : hinhAnh.loading}
                  error={isCreating ? "" : hinhAnh.error}
                  reload={isCreating ? async () => {} : hinhAnh.reload}
                  draftImages={draftImages}
                  setDraftImages={setDraftImages}
                  showToast={showToast}
                  reloadPhong={handleReloadPhong}
                />

                <PhongTienNghiSection
                  phong={isCreating ? { phong_ten: "Phòng mới" } : selectedPhong}
                  isCreating={isCreating}
                  isReadOnly={!!parentRoom}
                  shareNote={
                    isCreating && creationMode === "bulk"
                      ? `Chế độ Hàng loạt: bộ tiện nghi này áp dụng cho cả ${draftQuantity} phòng trong dải.`
                      : ""
                  }
                  data={currentTnData}
                  loading={isCreating ? false : tn.loading}
                  reload={isCreating ? () => {} : tn.reload}
                  draftAmenities={draftAmenities}
                  setDraftAmenities={setDraftAmenities}
                  showToast={showToast}
                  reloadPhong={handleReloadPhong}
                />

                <PhongBangGiaSection
                  phong={isCreating ? { phong_ten: "Phòng mới" } : selectedPhong}
                  isCreating={isCreating}
                  isDaiDien={isDaiDien}
                  isReadOnly={!!parentRoom}
                  gia={currentGia}
                  showToast={showToast}
                  expectedQuantity={draftQuantity}
                  soPhongVatLy={childRooms.length}
                />

                <PhongLichGia
                  phong={isCreating ? null : selectedPhong}
                  gia={currentGia}
                />
              </div>
            ) : null}
          </div>

          <aside className="mt-6 w-full lg:mt-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:w-[320px] lg:shrink-0 lg:self-start lg:overflow-y-auto lg:pr-1 xl:w-[380px]">
            {isCreating ? (
              <ThemPhongPanel
                tang={tang}
                khuTen={khuTen}
                tangStt={tangSttValue}
                ksMa={ksMa}
                onSubmit={handleCreate}
                onCancel={firstRoomMa ? () => selectPhong(firstRoomMa) : null}
                onPreview={setPreviewTitle}
                onModeChange={setCreationMode}
                onQuantityChange={setDraftQuantity}
              />
            ) : isEditing && selectedPhong ? (
              <SuaPhongPanel
                phong={selectedPhong}
                ksMa={ksMa}
                onSuccess={handleEditSuccess}
                onCancel={() => setIsEditing(false)}
              />
            ) : selectedPhong ? (
              <PhongThongTinPanel
                key={selectedPhong.phong_ma}
                phong={selectedPhong}
                parentRoom={parentRoom}
                childRooms={childRooms}
                onSelectPhong={selectPhong}
                tang={tang}
                khuTen={khuTen}
                progress={progress}
                onSubmitApproval={handleSubmitApproval}
                onDelete={handleDelete}
                onEdit={() => setIsEditing(true)}
              />
            ) : null}
          </aside>
        </div>
      </div>

      <PhongChonDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      >
        <PhongChonDanhSach {...listProps} />
      </PhongChonDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default PhongTangPage;
