// src/components/hotel/phong/PhongGrid.jsx
import { useMemo } from "react";
import PhongCard from "./PhongCard";
import { moTaPhong } from "../../../utils/nhanPhong";

/**
 * Lưới phòng của trang hiện tại: tách phòng độc lập và nhóm đại diện → vật lý
 * (UC-KS-PHONG-02). Chỉ nhận props, không gọi API.
 */
const PhongGrid = ({
  items = [],
  selectedMas = [],
  loading = false,
  onToggle,
  onOpen,
}) => {
  const { independentRooms, roomGroups } = useMemo(() => {
    const groups = new Map();
    const independents = [];

    items.forEach((room) => {
      // Chỉ gom nhóm khi nhóm thực sự có phòng đại diện. Nhóm mất đại diện
      // (dữ liệu cũ) được coi là phòng độc lập, không khoá tick.
      if (room.nhom_phong_ma && room.dai_dien_ma) {
        if (!groups.has(room.nhom_phong_ma)) groups.set(room.nhom_phong_ma, []);
        groups.get(room.nhom_phong_ma).push(room);
      } else {
        independents.push(room);
      }
    });

    const sortedGroups = [...groups.entries()].map(([nhomMa, members]) => {
      const sorted = [...members].sort((a, b) => {
        if (a.is_dai_dien !== b.is_dai_dien) return a.is_dai_dien ? -1 : 1;
        return (a.phong_so || a.phong_ten).localeCompare(b.phong_so || b.phong_ten);
      });
      const inPageRep = sorted.find((member) => member.is_dai_dien) || null;
      const sample = sorted[0];

      // Đại diện không nằm trong trang hiện tại: ghim thẻ đại diện từ dữ liệu
      // `dai_dien_*` của API để người dùng vẫn tick/sửa được cả nhóm.
      const pinnedRep =
        !inPageRep && sample?.dai_dien_ma
          ? {
              phong_ma: sample.dai_dien_ma,
              phong_ten: sample.dai_dien_ten,
              phong_so: sample.dai_dien_so,
              is_dai_dien: true,
              nhom_phong_ma: nhomMa,
              dai_dien_ma: sample.dai_dien_ma,
              tang_stt: sample.dai_dien_tang_stt,
              tang_ten: sample.dai_dien_tang_ten,
              khu_ma: sample.khu_ma,
              khu_ten: sample.khu_ten,
              dmp_ten: sample.dmp_ten,
              ttdp_ma: sample.ttdp_ma,
              ttdp_ten: sample.ttdp_ten,
              so_phong_con: sample.so_phong_con,
            }
          : null;

      return {
        nhomMa,
        daiDien: inPageRep || pinnedRep,
        pinned: Boolean(pinnedRep),
        children: sorted.filter((member) => !member.is_dai_dien),
        all: sorted,
        groupSize: Number(sample?.so_phong_con || 0) + 1,
      };
    });

    return { independentRooms: independents, roomGroups: sortedGroups };
  }, [items]);

  const gridClass =
    "grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5";

  return (
    <div className="relative space-y-8">
      {loading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center rounded-xl bg-white/50 pt-10">
          <span className="material-symbols-outlined animate-spin text-[28px] text-blue-500">
            progress_activity
          </span>
        </div>
      )}

      {independentRooms.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-emerald-600">
              meeting_room
            </span>
            <h2 className="text-base font-bold text-slate-800">
              Phòng độc lập
            </h2>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              {independentRooms.length}
            </span>
            <div className="ml-2 h-px flex-1 bg-slate-200" />
          </div>
          <div className={gridClass}>
            {independentRooms.map((room) => (
              <PhongCard
                key={room.phong_ma}
                phong={room}
                isSelected={selectedMas.includes(room.phong_ma)}
                onToggle={onToggle}
                onOpen={onOpen}
              />
            ))}
          </div>
        </section>
      )}

      {roomGroups.map((group) => {
        const groupLabel = group.daiDien
          ? moTaPhong(group.daiDien)
          : group.all[0]?.dai_dien_ten || "Nhóm";
        // Thẻ đại diện ghim ngoài trang vẫn được vẽ nên phải tính vào số hiển thị.
        const visibleCount = group.all.length + (group.pinned ? 1 : 0);
        const countText =
          visibleCount >= group.groupSize
            ? `${group.groupSize} phòng`
            : `${visibleCount}/${group.groupSize} phòng`;
        return (
          <section
            key={group.nhomMa}
            className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/30 p-4"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-blue-600">
                stars
              </span>
              <h2 className="text-base font-bold text-slate-800">
                Nhóm: {groupLabel}
              </h2>
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                {countText}
              </span>
              <div className="ml-2 h-px flex-1 bg-blue-200" />
            </div>

            {group.daiDien && (
              <div className={gridClass}>
                <PhongCard
                  phong={group.daiDien}
                  isPinned={group.pinned}
                  isSelected={selectedMas.includes(group.daiDien.phong_ma)}
                  onToggle={onToggle}
                  onOpen={onOpen}
                />
              </div>
            )}

            {group.children.length > 0 && (
              <div className="relative ml-2 border-l-2 border-dashed border-blue-300 pl-4 md:pl-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Phòng vật lý ({group.children.length})
                </p>
                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
                  {group.children.map((room) => (
                    <PhongCard
                      key={room.phong_ma}
                      phong={room}
                      isChild
                      groupLabel={groupLabel}
                      isSelected={selectedMas.includes(room.phong_ma)}
                      onToggle={onToggle}
                      onOpen={onOpen}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};

export default PhongGrid;
