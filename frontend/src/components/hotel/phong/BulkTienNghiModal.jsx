// src/components/hotel/phong/BulkTienNghiModal.jsx
import { useEffect, useMemo, useState } from "react";
import { tienNghiService } from "../../../services/san/tienNghiService";
import { tienNghiPhongService } from "../../../services/khachsan/tienNghiPhongService";
import { phongService } from "../../../services/khachsan/phongService";
import TienNghiPickerModal from "./TienNghiPickerModal";

/**
 * Thêm tiện nghi cho **nhiều phòng đang chọn** (UC-KS-PHONG-02).
 * Dùng chung hộp thoại chọn tiện nghi với luồng tạo phòng; tiện nghi đã có ở
 * một phần phòng vẫn chọn được và chỉ chèn cho phòng còn thiếu.
 */
const BulkTienNghiModal = ({
  onClose,
  selectedMas = [],
  showToast,
  onSaved,
}) => {
  const [options, setOptions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Chỉ gắn khi mở hộp thoại: tải danh mục tiện nghi + số phòng đã có.
  useEffect(() => {
    let active = true;
    Promise.all([
      tienNghiService.lookup(),
      tienNghiPhongService.getSummaryByRooms(selectedMas),
    ])
      .then(([list, data]) => {
        if (!active) return;
        setOptions(list);
        setSummary(data);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error.response?.data?.message ||
            "Không tải được danh sách tiện nghi. Vui lòng thử lại.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMas, reloadKey]);

  const retry = () => {
    setLoading(true);
    setLoadError("");
    setReloadKey((value) => value + 1);
  };

  /** `{ [tn_ma]: số phòng đã có }` cho nhãn "x/N phòng". */
  const existingCounts = useMemo(() => {
    const map = {};
    (summary?.tien_nghi || []).forEach((row) => {
      map[row.tn_ma] = row.so_phong;
    });
    return map;
  }, [summary]);

  /** `{ [tn_ma]: [mã phòng đã có] }` cho popup chi tiết "Đã có / Chưa có". */
  const existingRooms = useMemo(() => {
    const map = {};
    (summary?.tien_nghi || []).forEach((row) => {
      map[row.tn_ma] = row.phong_mas || [];
    });
    return map;
  }, [summary]);

  const handleSave = async (picked) => {
    try {
      // Upload ảnh trước rồi ghi tất cả phòng trong một transaction.
      const amenities = [];
      for (const item of picked) {
        const images = [];
        for (const image of item.images) {
          const formData = new FormData();
          formData.append("image", image.file);
          const uploaded = await phongService.uploadImage(formData);
          images.push({
            link: uploaded.url,
            mota: image.mota,
            anhchinh: image.isMain,
          });
        }
        amenities.push({ tn_ma: item.tn_ma, images });
      }

      const result = await tienNghiPhongService.bulkAddRooms({
        phongMas: selectedMas,
        amenities,
      });

      if (result.them_moi === 0) {
        showToast?.(
          `Cả ${result.tong_phong} phòng đã có ${result.tong_tien_nghi} tiện nghi này.`,
        );
      } else {
        const daCo = result.da_co
          ? `, ${result.da_co} phòng đã có sẵn`
          : "";
        showToast?.(
          `Đã thêm cho ${result.them_moi}/${result.tong_phong} phòng${daCo}.`,
        );
      }
      onSaved?.(result);
      onClose();
    } catch (e) {
      showToast?.(
        e.response?.data?.message || e.message || "Lỗi khi thêm tiện nghi",
        "error",
      );
      throw e;
    }
  };

  return (
    <TienNghiPickerModal
      onClose={onClose}
      mode="bulk"
      title="Thêm tiện nghi hàng loạt"
      subtitle={`Áp dụng cho ${selectedMas.length} phòng đang chọn`}
      options={options}
      existingCounts={existingCounts}
      existingRooms={existingRooms}
      rooms={summary?.phong || []}
      totalRooms={selectedMas.length}
      shareNote={`Chế độ Hàng loạt: bộ tiện nghi này áp dụng cho cả ${selectedMas.length} phòng đang chọn. Tiện nghi đã có ở một phần phòng chỉ được thêm cho phòng còn thiếu.`}
      loading={loading}
      loadError={loadError}
      onReload={retry}
      onSave={handleSave}
      showToast={showToast}
    />
  );
};

export default BulkTienNghiModal;
