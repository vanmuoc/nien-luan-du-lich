// src/components/kiennghi/KhachSanLoc.jsx
import { useState } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useKhachSanChon } from '../../hooks/useKhachSanChon';

/**
 * Bộ lọc một khách sạn cho danh sách kiến nghị của quản trị sàn.
 * Danh sách tải phân trang phía server qua `useKhachSanChon`.
 *
 * @param {{ks_ma:string, ks_ten:string}|null} props.value
 * @param {(next:{ks_ma:string, ks_ten:string}|null)=>void} props.onChange
 */
const KhachSanLoc = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const list = useKhachSanChon(open ? q : '');

  const choose = (hotel) => {
    onChange(hotel ? { ks_ma: hotel.ks_ma, ks_ten: hotel.ks_ten } : null);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="relative w-full min-w-0 md:max-w-xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-left text-body-md text-on-surface hover:bg-surface-container-low"
      >
        <span className="min-w-0 truncate">
          {value ? value.ks_ten : 'Tất cả khách sạn'}
        </span>
        <span className="material-symbols-outlined shrink-0 text-[20px] text-outline">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg">
          <div className="border-b border-outline-variant/60 p-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm khách sạn..."
              className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>

          <ul className="max-h-64 overflow-y-auto">
            <li>
              <button
                type="button"
                onClick={() => choose(null)}
                className={`flex min-h-11 w-full items-center px-3 text-left text-body-sm hover:bg-surface-container-low ${
                  value ? 'text-on-surface' : 'font-semibold text-primary'
                }`}
              >
                Tất cả khách sạn
              </button>
            </li>

            {list.loading && list.items.length === 0 ? (
              <li className="px-3 py-2 text-body-sm text-outline">Đang tải...</li>
            ) : list.error ? (
              <li className="px-3 py-2 text-body-sm text-error">{list.error}</li>
            ) : list.items.length === 0 ? (
              <li className="px-3 py-2 text-body-sm text-outline">Không tìm thấy khách sạn.</li>
            ) : (
              list.items.map((hotel) => (
                <li key={hotel.ks_ma}>
                  <button
                    type="button"
                    onClick={() => choose(hotel)}
                    className={`flex min-h-11 w-full min-w-0 items-center gap-2 px-3 py-2 text-left hover:bg-surface-container-low ${
                      value?.ks_ma === hotel.ks_ma ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm">{hotel.ks_ten}</span>
                      <span className="block truncate text-label-sm text-outline">
                        {hotel.ks_ma}
                      </span>
                    </span>
                    {value?.ks_ma === hotel.ks_ma && (
                      <span className="material-symbols-outlined shrink-0 text-[18px]">
                        check
                      </span>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>

          {list.hasMore && (
            <div className="border-t border-outline-variant/60 p-2">
              <button
                type="button"
                onClick={list.loadMore}
                disabled={list.loading}
                className="min-h-11 w-full rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-60"
              >
                {list.loading ? 'Đang tải...' : 'Tải thêm'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default KhachSanLoc;
