// src/pages/hotel/ChiTietDatPhong.jsx
import { Link, useParams } from 'react-router-dom';
import ChiTietDon from '../../components/datphong/ChiTietDon';
import HopThoaiSuaKhach from '../../components/datphong/HopThoaiSuaKhach';
import { useChiTietDonDatPhong } from '../../hooks/useChiTietDonDatPhong';
import { useSuaKhach } from '../../hooks/useSuaKhach';

/**
 * Chi tiết một đơn khách đặt của khách sạn (UC-KS-DONHANG-01).
 *
 * `cuaKhachSan = true` ⇒ gọi endpoint khách sạn: có **tên/số phòng** và **giá khách sạn nhận**
 * (`giathue`) trên từng dòng để đối soát với phần khách trả (`dongia`), kèm khối
 * **khách lưu trú** của từng suất (UC-KS-CHECKIN-01, `CI-25`).
 * Suất đang ở có nút **Sửa khách** → `PUT .../checkin/:donVi/khach` (`CI-24`),
 * lưu xong tải lại đơn để thấy số khách mới.
 * Đơn của khách sạn khác ⇒ BE trả 404, trang hiện "Không tìm thấy đơn".
 */
const ChiTietDatPhongKS = () => {
  const { hdksMa } = useParams();
  const { data, loading, error, reload } = useChiTietDonDatPhong(hdksMa, {
    cuaKhachSan: true,
  });
  const suaKhach = useSuaKhach(hdksMa, { onSaved: reload });

  const quayLai = (
    <Link
      to="/hotel/dat-phong"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Danh sách đơn
    </Link>
  );

  if (loading) {
    return (
      <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
        {quayLai}
        <div className="animate-pulse space-y-3" aria-hidden="true">
          <div className="h-40 rounded-2xl bg-surface-container" />
          <div className="h-32 rounded-xl bg-surface-container" />
          <div className="h-24 rounded-xl bg-surface-container" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
        {quayLai}
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-lowest px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? 'search_off' : 'error'}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? 'Không tìm thấy đơn' : 'Không tải được chi tiết đơn'}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {error.status !== 404 && (
              <button
                type="button"
                onClick={reload}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Thử lại
              </button>
            )}
            <Link
              to="/hotel/dat-phong"
              className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
            >
              Về danh sách đơn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
        {quayLai}
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-4 py-8 text-center text-sm text-on-surface-variant">
          Chưa có dữ liệu đơn.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
      {quayLai}
      <ChiTietDon don={data} hienPhong onSuaKhach={suaKhach.mo} />

      <HopThoaiSuaKhach
        isOpen={suaKhach.dangMo}
        onClose={suaKhach.dong}
        suat={suaKhach.suat}
        khach={suaKhach.khach}
        dsLoi={suaKhach.dsLoi}
        onThem={suaKhach.them}
        onXoa={suaKhach.xoa}
        onDoi={suaKhach.doi}
        submitting={suaKhach.dangGui}
        error={suaKhach.loi}
        onSubmit={suaKhach.luu}
      />
    </div>
  );
};

export default ChiTietDatPhongKS;
