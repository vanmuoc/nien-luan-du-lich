// src/hooks/useKhachHangProfile.js
import { useCallback, useEffect, useState } from 'react';
import { accountService } from '../services/khachhang/accountService';
import { toApiError } from '../config/http';

/**
 * Hồ sơ khách hàng đang đăng nhập + 3 thao tác ghi (UC-KH-TAIKHOAN-02).
 * Page chỉ đọc state/hàm ở đây, không gọi axios (FE-HK-01).
 */
export function useKhachHangProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setProfile(await accountService.getProfile());
    } catch (err) {
      setProfile(null);
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Không gọi `reload()` trong effect vì nó setLoading đồng bộ → cascading render
    // (react-hooks/set-state-in-effect). Ở đây chỉ set state sau khi await xong.
    let ignore = false;
    const load = async () => {
      try {
        const data = await accountService.getProfile();
        if (ignore) return;
        setProfile(data);
        setError('');
      } catch (err) {
        if (ignore) return;
        setProfile(null);
        setError(toApiError(err).message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  /** Lưu thông tin cá nhân, trả payload mới để page cập nhật AuthContext. */
  const saveProfile = useCallback(async (payload) => {
    const data = await accountService.updateProfile(payload);
    setProfile(data);
    return data;
  }, []);

  /** Lưu địa chỉ, ghép lại vào profile đang giữ (không tải lại cả trang). */
  const saveAddress = useCallback(async (payload) => {
    const diaChi = await accountService.updateAddress(payload);
    setProfile((current) => (current ? { ...current, diaChi } : current));
    return diaChi;
  }, []);

  const changePassword = useCallback(async (payload) => {
    return accountService.changePassword(payload);
  }, []);

  return { profile, loading, error, reload, saveProfile, saveAddress, changePassword };
}
