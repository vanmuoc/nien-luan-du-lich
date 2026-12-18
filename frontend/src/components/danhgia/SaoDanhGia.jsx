// src/components/danhgia/SaoDanhGia.jsx
import { useState } from 'react';

const DS_SAO = [1, 2, 3, 4, 5];

/**
 * Một ngôi sao SVG nội tuyến — không phụ thuộc font icon (Material Symbols dùng chung
 * một mã `star`/`star_border` nên không phân biệt được sao đầy và sao rỗng).
 *
 * `day` ⇒ sao đầy; ngược lại sao mờ (cùng hình, giảm độ đậm bằng class màu).
 */
function NgoiSao({ day, className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill={day ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="M12 3.2l2.72 5.51 6.08.88-4.4 4.29 1.04 6.05L12 17l-5.44 2.93 1.04-6.05-4.4-4.29 6.08-.88L12 3.2z" />
    </svg>
  );
}

/**
 * Hiển thị / chọn số sao 1–5 (UC-KH-DANHGIA-01, UC-KS-DANHGIA-02).
 *
 * `onChange` có ⇒ nút bấm chọn sao (ô chạm ≥ 44px trên mobile); không có ⇒ chỉ đọc.
 * Sao đã chọn hiện **đầy, màu hổ phách**; sao chưa chọn hiện **mờ** để thấy ngay đã chọn
 * mấy sao. Component chỉ nhận props, không gọi API (FE-CP-01).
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
          <NgoiSao
            key={sao}
            day={sao <= daChon}
            className={`h-[18px] w-[18px] ${
              sao <= daChon ? 'text-amber-500' : 'text-amber-500/40'
            }`}
          />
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
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg transition-colors hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-9 sm:min-w-9"
        >
          <NgoiSao
            day={sao <= hienThi}
            className={`h-6 w-6 ${sao <= hienThi ? 'text-amber-500' : 'text-amber-500/40'}`}
          />
        </button>
      ))}
      <span className="ml-1 text-sm font-medium text-on-surface-variant">
        {daChon ? `${daChon}/5` : 'Chưa chọn'}
      </span>
    </div>
  );
};

export default SaoDanhGia;
