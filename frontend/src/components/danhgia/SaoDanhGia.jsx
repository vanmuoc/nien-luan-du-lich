// src/components/danhgia/SaoDanhGia.jsx
import { useState } from 'react';

const DS_SAO = [1, 2, 3, 4, 5];

/**
 * Hiển thị / chọn số sao 1–5 (UC-KH-DANHGIA-01, UC-KS-DANHGIA-02).
 *
 * `onChange` có ⇒ nút bấm chọn sao (ô chạm ≥ 44px trên mobile); không có ⇒ chỉ đọc.
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{giaTri?:number, onChange?:(sao:number)=>void, nhan?:string, className?:string}} props
 */
const SaoDanhGia = ({ giaTri = 0, onChange = null, nhan = 'Số sao', className = '' }) => {
  const [dangRe, setDangRe] = useState(0);
  const daChon = Math.min(5, Math.max(0, Number(giaTri) || 0));

  if (!onChange) {
    return (
      <span className={`inline-flex items-center gap-0.5 ${className}`} title={`${daChon}/5`}>
        {DS_SAO.map((sao) => (
          <span
            key={sao}
            aria-hidden="true"
            className={`material-symbols-outlined text-[18px] ${
              sao <= daChon ? 'text-amber-500' : 'text-outline-variant'
            }`}
          >
            star
          </span>
        ))}
        <span className="sr-only">{`${nhan}: ${daChon}/5`}</span>
      </span>
    );
  }

  const hienThi = dangRe || daChon;

  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`} role="group" aria-label={nhan}>
      {DS_SAO.map((sao) => (
        <button
          key={sao}
          type="button"
          onClick={() => onChange(sao)}
          onMouseEnter={() => setDangRe(sao)}
          onMouseLeave={() => setDangRe(0)}
          onFocus={() => setDangRe(sao)}
          onBlur={() => setDangRe(0)}
          aria-pressed={daChon === sao}
          aria-label={`${sao} sao`}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-amber-500 transition-colors hover:bg-surface-container-low sm:min-h-9 sm:min-w-9"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            {sao <= hienThi ? 'star' : 'star_border'}
          </span>
        </button>
      ))}
      <span className="ml-1 text-sm font-medium text-on-surface-variant">
        {daChon ? `${daChon}/5` : 'Chưa chọn'}
      </span>
    </div>
  );
};

export default SaoDanhGia;
