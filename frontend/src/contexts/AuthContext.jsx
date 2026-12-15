import { createContext, useState } from "react";
// Import cả 2 service
import { authService as sanAuthService } from "../services/san/authService";
import { authService as hotelAuthService } from "../services/khachsan/authService";
import { authService as khachHangAuthService } from "../services/khachhang/authService";
import { profileService } from "../services/khachsan/profileService"; // <-- THÊM DÒNG NÀY
import { unwrap } from "../config/http";

// Context + Provider cùng file để giữ nguyên đường dẫn import hiện có;
// chỉ cảnh báo Fast Refresh, không ảnh hưởng lúc chạy.
// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Đọc user đã lưu ngay ở lần render đầu (thay cho useEffect + setState,
  // tránh cascading render — react-hooks/set-state-in-effect).
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser || storedUser === "undefined") return null;
    try {
      return JSON.parse(storedUser);
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      return null;
    }
  });
  const loading = false;

  // ==========================================
  // HÀM ĐĂNG NHẬP CHO ADMIN (SÀN)
  // ==========================================
  const loginAdmin = async (email, password) => {
    try {
      const response = await sanAuthService.loginAdmin({
        STMDTL_Email: email,
        password: password,
      });

      const { token, user: userData } = unwrap(response);
      const finalUser = { ...userData, role: "admin" };

      if (token) localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(finalUser));
      setUser(finalUser);

      return finalUser;
    } catch (error) {
      console.error("Lỗi đăng nhập Admin:", error);
      throw error;
    }
  };

  // ==========================================
  // HÀM ĐĂNG NHẬP CHO KHÁCH SẠN
  // ==========================================
  const loginHotel = async (email, password) => {
    try {
      const response = await hotelAuthService.loginHotel({
        KS_Email: email,
        password: password,
      });

      const { token, user: userData } = unwrap(response);
      // Lưu token TRƯỚC khi gọi API hồ sơ (route hồ sơ yêu cầu đăng nhập)
      if (token) localStorage.setItem("token", token);

      const tempKsMa = userData.KS_Ma || userData.ks_ma;

      let finalUserData = { ...userData };
      try {
        const profile = await profileService.getProfile(tempKsMa);
        if (profile) {
          finalUserData = {
            ...userData,
            KS_Ma: profile.ks_ma,
            KS_Ten: profile.ks_ten,
          };
        }
      } catch (profileErr) {
        console.warn(
          "Không lấy được profile, dùng tạm data từ login:",
          profileErr,
        );
      }

      const finalUser = { ...finalUserData, role: "hotel" };

      localStorage.setItem("user", JSON.stringify(finalUser));
      setUser(finalUser);

      return finalUser;
    } catch (error) {
      console.error("Lỗi đăng nhập Khách sạn:", error);
      throw error;
    }
  };

  // ==========================================
  // HAM DANG KY / DANG NHAP CHO KHACH HANG (UC-KH-TAIKHOAN-01)
  // ==========================================
  const registerKhachHang = async (payload) => {
    // service đã bóc vỏ `{ data, message }` nên trả thẳng dữ liệu khách vừa tạo
    return khachHangAuthService.registerKhachHang(payload);
  };

  const loginKhachHang = async (email, password) => {
    const { token, user: userData } = await khachHangAuthService.loginKhachHang({
      KH_Email: email,
      password,
    });

    const finalUser = { ...userData, role: "customer" };

    if (token) localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(finalUser));
    setUser(finalUser);

    return finalUser;
  };

  /**
   * Ghép thông tin mới vào user đang đăng nhập (UC-KH-TAIKHOAN-02).
   * Không gọi API — chỉ đồng bộ state + localStorage để header đổi tên ngay.
   */
  const capNhatUser = (patch) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      localStorage.setItem("user", JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loginAdmin,
        loginHotel,
        loginKhachHang,
        registerKhachHang,
        capNhatUser,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
