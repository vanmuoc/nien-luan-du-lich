// src/hooks/useChiTietDichVuKS.js
import { useEffect, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

/**
 * Cache chi tiết + bảng giá của một dịch vụ trong phiên.
 *
 * Thẻ xem trước và hộp thoại chi tiết dùng chung một Promise để rê qua lại hoặc
 * mở lại cùng dịch vụ không gọi lại API; lỗi thì xoá cache để lần sau thử lại thật.
 */
const cacheChiTiet = new Map();

const taiChiTiet = (dvksMa) => {
  if (cacheChiTiet.has(dvksMa)) return cacheChiTiet.get(dvksMa);

  const yeuCau = Promise.all([
    dichVuKSService.getById(dvksMa),
    dichVuKSService.gia.list(dvksMa),
  ])
    .then(([chiTiet, gia]) => ({
      chiTiet: chiTiet || null,
      gia: Array.isArray(gia) ? gia : [],
    }))
    .catch((error) => {
      cacheChiTiet.delete(dvksMa);
      throw error;
    });

  cacheChiTiet.set(dvksMa, yeuCau);
  return yeuCau;
};

const RONG = { key: '', chiTiet: null, gia: [], error: null };

/**
 * Thẻ xem trước dịch vụ (UC-KS-TRACUU-01 §6 — `TON-30`).
 *
 * Chỉ tải chi tiết + bảng giá (`GET /api/dich-vu-ks/:id`, `/:id/gia`) của **một**
 * dịch vụ đang rê/bấm; dữ liệu bảng tồn (`GET /api/ton-dich-vu-ks`) không đổi.
 * Component không tự gọi axios: mọi request đi qua service hotel-only hiện có.
 *
 * @param {string} dvksMa
 */
export function useXemTruocDichVu(dvksMa) {
  const [token, setToken] = useState(0);
  const requestKey = dvksMa ? `${dvksMa}|${token}` : '';
  const [state, setState] = useState(RONG);

  useEffect(() => {
    if (!dvksMa) return undefined;
    let ignore = false;

    taiChiTiet(dvksMa)
      .then((data) => {
        if (ignore) return;
        setState({ key: requestKey, ...data, error: null });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ key: requestKey, chiTiet: null, gia: [], error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [dvksMa, requestKey]);

  const loading = Boolean(dvksMa) && state.key !== requestKey;

  return {
    chiTiet: loading ? null : state.chiTiet,
    gia: loading ? [] : state.gia,
    loading,
    error: loading ? null : state.error,
    reload: () => setToken((value) => value + 1),
  };
}

const RONG_DAY_DU = {
  key: '',
  chiTiet: null,
  gia: [],
  anh: [],
  ton: null,
  loiAnh: '',
  loiTon: '',
  error: null,
};

/**
 * Chi tiết đầy đủ của một dịch vụ khi mở **hộp thoại** (`TON-30`).
 *
 * Dùng lại cache chi tiết/giá của thẻ xem trước, gọi thêm thư viện ảnh
 * (`GET /api/dich-vu-ks/:id/hinh-anh`) và tồn 7 ngày (`/:id/ton?soNgay=7`).
 * Ảnh/tồn lỗi riêng lẻ thì vẫn hiện phần còn lại, kèm câu lỗi đúng mục.
 *
 * @param {string} dvksMa
 * @param {boolean} enabled chỉ tải khi hộp thoại đang mở
 */
export function useChiTietDichVuKS(dvksMa, enabled = true) {
  const [token, setToken] = useState(0);
  const active = Boolean(enabled && dvksMa);
  const requestKey = active ? `${dvksMa}|${token}` : '';
  const [state, setState] = useState(RONG_DAY_DU);

  useEffect(() => {
    if (!active) return undefined;
    let ignore = false;

    const taiAnh = dichVuKSService.hinhAnh.list(dvksMa).then(
      (rows) => ({ ok: true, rows: Array.isArray(rows) ? rows : [], message: '' }),
      (error) => ({ ok: false, rows: [], message: toApiError(error).message })
    );
    const taiTon = dichVuKSService.getTon(dvksMa, 7).then(
      (data) => ({ ok: true, data: data || null, message: '' }),
      (error) => ({ ok: false, data: null, message: toApiError(error).message })
    );

    Promise.all([taiChiTiet(dvksMa), taiAnh, taiTon])
      .then(([coSo, anh, ton]) => {
        if (ignore) return;
        setState({
          key: requestKey,
          chiTiet: coSo.chiTiet,
          gia: coSo.gia,
          anh: anh.rows,
          loiAnh: anh.message,
          ton: ton.data,
          loiTon: ton.message,
          error: null,
        });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ ...RONG_DAY_DU, key: requestKey, error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [active, dvksMa, requestKey]);

  const loading = active && state.key !== requestKey;

  return {
    chiTiet: active && !loading ? state.chiTiet : null,
    gia: active && !loading ? state.gia : [],
    anh: active && !loading ? state.anh : [],
    ton: active && !loading ? state.ton : null,
    loiAnh: active && !loading ? state.loiAnh : '',
    loiTon: active && !loading ? state.loiTon : '',
    loading,
    error: active && !loading ? state.error : null,
    reload: () => setToken((value) => value + 1),
  };
}
