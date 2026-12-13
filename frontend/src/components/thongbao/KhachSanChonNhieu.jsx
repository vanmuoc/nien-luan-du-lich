// src/components/thongbao/KhachSanChonNhieu.jsx
import { useState } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useKhachSanChon } from '../../hooks/useKhachSanChon';

/**
 * Chọn nhiều khách sạn nhận thông báo.
 * Danh sách tải phân trang phía server; đã chọn giữ nguyên khi đổi từ khoá/trang.
 *
 * @param {{ks_ma:string, ks_ten:string}[]} props.selected
 * @param {(next:{ks_ma:string, ks_ten:string}[])=>void} props.onChange
 */
const KhachSanChonNhieu = ({ selected, onChange }) => {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const list = useKhachSanChon(q);

  const isSelected = (ksMa) => selected.some((item) => item.ks_ma === ksMa);

  const toggle = (hotel) => {
    if (isSelected(hotel.ks_ma)) {
      onChange(selected.filter((item) => item.ks_ma !== hotel.ks_ma));
    } else {
      onChange([...selected, { ks_ma: hotel.ks_ma, ks_ten: hotel.ks_ten }]);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="text-label-md font-label-md text-on-surface">Khách sạn nhận</span>
        <span className="text-label-sm font-label-sm text-outline">
          Đã chọn {selected.length}
        </span>
      </div>

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((hotel) => (
            <li key={hotel.ks_ma}>
              <button
                type="button"
                onClick={() => toggle(hotel)}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary-container/15 px-2.5 py-1 text-label-sm font-label-sm text-primary hover:bg-primary-container/25"
                title={`Bỏ chọn ${hotel.ks_ten}`}
              >
                <span className="truncate">{hotel.ks_ten}</span>
                <span className="material-symbols-outlined text-[15px]">close</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Tìm khách sạn theo tên, mã hoặc email..."
        className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
      />

      <div className="max-h-60 overflow-y-auto rounded-lg border border-outline-variant/60">
        {list.loading && list.items.length === 0 ? (
          <p className="p-3 text-body-sm text-outline">Đang tải danh sách khách sạn...</p>
        ) : list.error ? (
          <p className="p-3 text-body-sm text-error">{list.error}</p>
        ) : list.items.length === 0 ? (
          <p className="p-3 text-body-sm text-outline">Không tìm thấy khách sạn phù hợp.</p>
        ) : (
          <ul className="divide-y divide-outline-variant/40">
            {list.items.map((hotel) => (
              <li key={hotel.ks_ma}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-surface-container-low/60">
                  <input
                    type="checkbox"
                    checked={isSelected(hotel.ks_ma)}
                    onChange={() => toggle(hotel)}
                    className="h-4 w-4 shrink-0 rounded border-outline-variant text-primary focus:ring-primary-container"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-md text-on-surface">
                      {hotel.ks_ten}
                    </span>
                    <span className="block truncate text-label-sm text-outline">
                      {hotel.ks_ma} · {hotel.ks_email || 'Chưa có email'}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label-sm font-label-sm text-outline">
          Hiển thị {list.items.length}/{list.total} khách sạn
        </span>
        {list.hasMore && (
          <button
            type="button"
            onClick={list.loadMore}
            disabled={list.loading}
            className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-60 sm:min-h-9"
          >
            {list.loading ? 'Đang tải...' : 'Tải thêm'}
          </button>
        )}
      </div>
    </div>
  );
};

export default KhachSanChonNhieu;
