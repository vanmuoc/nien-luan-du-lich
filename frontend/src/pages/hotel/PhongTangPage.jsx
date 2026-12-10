import { useState, useEffect, useContext, useMemo } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import khuService from "../../services/khachsan/khuService";
import tangService from "../../services/khachsan/tangService";
import phongService from "../../services/khachsan/phongService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import usePhongGia from "../../hooks/usePhongGia";
import usePhongTienNghi from "../../hooks/usePhongTienNghi";
import PhongGallery from "../../components/hotel/phong/PhongGallery";
import PhongTienNghiSection from "../../components/hotel/phong/PhongTienNghiSection";
import PhongBangGiaSection from "../../components/hotel/phong/PhongBangGiaSection";
import PhongLichGia from "../../components/hotel/phong/PhongLichGia";
import PhongThongTinPanel from "../../components/hotel/phong/PhongThongTinPanel";
import ThemPhongPanel from "../../components/hotel/phong/ThemPhongPanel";
import SuaPhongPanel from "../../components/hotel/phong/SuaPhongPanel";
import {
  useToast,
  getImageUrl,
  getStatusStyle,
} from "../../components/hotel/phong/phongShared";

const PhongTangPage = () => {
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
  const [phongs, setPhongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewTitle, setPreviewTitle] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [toast, showToast] = useToast();

  const [draftRates, setDraftRates] = useState({});
  const [draftDots, setDraftDots] = useState([]);
  const [draftAmenities, setDraftAmenities] = useState([]);
  const [creationMode, setCreationMode] = useState("bulk");

  // ✅ THÊM STATE NÀY ĐỂ LƯU TỒN KHO NHÁP
  const [draftQuantity, setDraftQuantity] = useState(1);

  useEffect(() => {
    if (tang && String(tang.tang_stt) === String(tangStt)) return;
    if (!ksMa) return;
    let active = true;
    (async () => {
      try {
        const khuRes = await khuService.getAllByKs(ksMa);
        for (const khu of khuRes.data || []) {
          const tRes = await tangService.getAllByKhu(khu.khu_ma);
          const found = (tRes.data || []).find(
            (t) => String(t.tang_stt) === String(tangStt),
          );
          if (found) {
            if (active) {
              setTang(found);
              setKhuTen(khu.khu_ten);
            }
            return;
          }
        }
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      active = false;
    };
  }, [tangStt, ksMa]);

  const fetchPhong = async () => {
    try {
      const res = await phongService.getAllByTang(tangSttValue);
      const list = res.data || [];
      setPhongs(list);
      return list;
    } catch (error) {
      showToast("Lỗi tải danh sách phòng", "error");
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setPhongs([]);
    setIsEditing(false);
    setDraftRates({});
    setDraftDots([]);
    setDraftAmenities([]);
    fetchPhong();
  }, [tangStt]);

  const phongParam = searchParams.get("phong");
  const isCreating = phongParam === "new" || (!loading && phongs.length === 0);

  const selectedPhong = isCreating
    ? null
    : phongs.find((p) => String(p.phong_ma) === phongParam) ||
      phongs[0] ||
      null;

  const selectPhong = (ma) => {
    setIsEditing(false);
    if (ma == null) setSearchParams({}, { replace: true });
    else setSearchParams({ phong: String(ma) }, { replace: true });

    if (ma !== "new") {
      setDraftRates({});
      setDraftDots([]);
      setDraftAmenities([]);
    } else {
      // ✅ RESET TỒN KHO KHI BẤM THÊM PHÒNG
      setDraftQuantity(1);
    }
  };

  useEffect(() => {
    if (!isCreating) setPreviewTitle("");
  }, [isCreating]);

  const gia = usePhongGia(selectedPhong?.phong_ma, ksMa);
  const tn = usePhongTienNghi(selectedPhong?.phong_ma);

  useEffect(() => {
    if (tn.error) showToast(tn.error, "error");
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
      currentTnData
        .filter((i) => i.pha_link || i.images?.[0]?.link)
        .map((i) => {
          const imgObj = i.pha_link
            ? i
            : i.images.find((img) => img.anhchinh) || i.images[0];
          return {
            key: i.pha_ma || i.tn_ma + Math.random(),
            src: getImageUrl(imgObj.pha_link || imgObj.link),
            alt: imgObj.pha_mota || imgObj.mota || i.tn_ten,
            caption: i.tn_ten,
          };
        }),
    [currentTnData],
  );

  const progress = {
    anh: galleryImages.length > 0,
    tienNghi: currentTnData.length > 0,
    gia: Object.values(currentGia.giaMacDinh).some(
      (v) => Number(v?.gp_giathue) > 0,
    ),
  };

  const handleCreate = async (baseInfo) => {
    const before = new Set(phongs.map((p) => String(p.phong_ma)));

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
      amenities: draftAmenities.map((item) => ({
        tn_ma: item.tn_ma,
        images: item.images.map((img) => ({
          link: img.link,
          mota: img.mota,
          anhchinh: img.anhchinh,
        })),
      })),
    };

    await phongService.create(payload);
    showToast("Thêm phòng thành công!");

    setDraftRates({});
    setDraftDots([]);
    setDraftAmenities([]);

    const list = await fetchPhong();
    if (list && list.length > 0) {
      const fresh = list.find((p) => !before.has(String(p.phong_ma)));
      selectPhong((fresh || list[0]).phong_ma);
    }
  };

  const handleEditSuccess = async () => {
    setIsEditing(false);
    showToast("Cập nhật phòng thành công!");
    await fetchPhong();
  };

  const handleDelete = async (p) => {
    const confirmMsg = `Bạn có chắc chắn muốn xóa phòng "${p.phong_ten}"?\nHành động này không thể hoàn tác.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      await phongService.delete(p.phong_ma);
      showToast(`Đã xóa phòng ${p.phong_ten}!`, "success");
      const list = await fetchPhong();
      if (list && list.length > 0) {
        selectPhong(list[0].phong_ma);
      } else {
        selectPhong("new");
      }
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi xóa phòng", "error");
    }
  };

  const handleSubmitApproval = async (phongMa, yeuCau) => {
    try {
      await phongService.submitForApproval(phongMa, yeuCau);
      showToast("Đã gửi yêu cầu duyệt!");
      await fetchPhong();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi", "error");
    }
  };

  const tongSo = phongs.length;
  const choDuyet = phongs.filter((p) => p.ttdp_ma === "TTDP02").length;
  const daDuyet = phongs.filter((p) => p.ttdp_ma === "TTDP03").length;

  const title = isCreating
    ? previewTitle || "Phòng mới"
    : selectedPhong?.phong_ten || "";

  const isDaiDien = isCreating
    ? creationMode === "representative"
    : selectedPhong?.is_dai_dien;

  const childRooms = useMemo(() => {
    if (selectedPhong?.is_dai_dien && selectedPhong?.nhom_phong_ma) {
      return phongs.filter(
        (p) =>
          p.nhom_phong_ma === selectedPhong.nhom_phong_ma && !p.is_dai_dien,
      );
    }
    return [];
  }, [phongs, selectedPhong]);

  const parentRoom = useMemo(() => {
    if (
      selectedPhong &&
      !selectedPhong.is_dai_dien &&
      selectedPhong.nhom_phong_ma
    ) {
      return phongs.find(
        (p) => p.nhom_phong_ma === selectedPhong.nhom_phong_ma && p.is_dai_dien,
      );
    }
    return null;
  }, [phongs, selectedPhong]);

  const displayedTabRooms = phongs.filter(
    (p) => p.is_dai_dien || !p.nhom_phong_ma,
  );

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto max-w-[1180px] px-6 py-6 text-slate-800">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <button
              type="button"
              onClick={() => navigate("/hotel/khu-tang")}
              className="inline-flex items-center gap-1 transition hover:text-blue-600"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_back
              </span>
              Khu & Tầng
            </button>
            {khuTen && (
              <>
                <span>/</span>
                <span>{khuTen}</span>
              </>
            )}
            <span>/</span>
            <span className="font-semibold text-slate-800">
              Tầng {tang?.tang_ten ?? ""}
            </span>
          </div>

          <div className="flex gap-2 text-xs">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
              Tổng phòng: {tongSo}
            </span>
            <span className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700">
              Chờ duyệt: {choDuyet}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
              Đã duyệt: {daDuyet}
            </span>
          </div>
        </div>

        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
          {displayedTabRooms.map((p) => {
            const active =
              !isCreating && selectedPhong?.phong_ma === p.phong_ma;
            return (
              <button
                key={p.phong_ma}
                type="button"
                onClick={() => selectPhong(p.phong_ma)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-blue-500 bg-blue-500 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-500/60"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ring-1 ring-white ${getStatusStyle(p.ttdp_ma).dot}`}
                />
                {p.phong_ten}
                {p.is_dai_dien && (
                  <span className="material-symbols-outlined text-[14px]">
                    domain
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => selectPhong("new")}
            className={`flex shrink-0 items-center gap-1 rounded-full border border-dashed px-4 py-1.5 text-sm font-semibold transition ${
              isCreating
                ? "border-blue-500 bg-blue-500 text-white"
                : "border-blue-500/60 text-blue-600 hover:bg-blue-50"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm phòng
          </button>
        </div>

        {loading && phongs.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
            <span className="material-symbols-outlined animate-spin text-[18px]">
              progress_activity
            </span>
            Đang tải...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div
              key={selectedPhong?.phong_ma ?? "new"}
              className="min-w-0 space-y-10"
            >
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">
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
                    Thuộc: {parentRoom.phong_ten}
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
                    ? "Thêm tiện nghi kèm ảnh ở bên dưới để xem trước."
                    : undefined
                }
              />

              <PhongTienNghiSection
                phong={isCreating ? { phong_ten: "Phòng mới" } : selectedPhong}
                isCreating={isCreating}
                isReadOnly={!!parentRoom}
                data={currentTnData}
                loading={isCreating ? false : tn.loading}
                reload={isCreating ? () => {} : tn.reload}
                draftAmenities={draftAmenities}
                setDraftAmenities={setDraftAmenities}
                showToast={showToast}
                reloadPhong={fetchPhong} // ✅ THÊM DÒNG NÀY
              />

              <PhongBangGiaSection
                phong={isCreating ? { phong_ten: "Phòng mới" } : selectedPhong}
                isCreating={isCreating}
                isDaiDien={isDaiDien}
                isReadOnly={!!parentRoom}
                gia={currentGia}
                showToast={showToast}
                expectedQuantity={draftQuantity} // ✅ TRUYỀN PROP NÀY XUỐNG
              />

              <PhongLichGia
                phong={isCreating ? null : selectedPhong}
                gia={currentGia}
              />
            </div>

            <aside className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
              {isCreating ? (
                <ThemPhongPanel
                  tang={tang}
                  khuTen={khuTen}
                  tangStt={tangSttValue}
                  ksMa={ksMa}
                  onSubmit={handleCreate}
                  onCancel={
                    phongs.length > 0
                      ? () => selectPhong(phongs[0].phong_ma)
                      : null
                  }
                  onPreview={setPreviewTitle}
                  onModeChange={setCreationMode}
                  onQuantityChange={setDraftQuantity} // ✅ BẮT SỰ KIỆN THAY ĐỔI SỐ LƯỢNG
                />
              ) : isEditing ? (
                <SuaPhongPanel
                  phong={selectedPhong}
                  ksMa={ksMa}
                  onSuccess={handleEditSuccess}
                  onCancel={() => setIsEditing(false)}
                />
              ) : (
                selectedPhong && (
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
                )
              )}
            </aside>
          </div>
        )}
      </div>
      <ToastNotification toast={toast} />
    </div>
  );
};

export default PhongTangPage;
