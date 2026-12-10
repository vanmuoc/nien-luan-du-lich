import { createContext, useState, useEffect } from "react";
// Import cả 2 service
import { authService as sanAuthService } from "../services/san/authService";
import { authService as hotelAuthService } from "../services/khachsan/authService";
import { profileService } from "../services/khachsan/profileService"; // <-- THÊM DÒNG NÀY
import { unwrap } from "../config/http";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser && storedUser !== "undefined") {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }
    setLoading(false);
  }, []);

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

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loginAdmin, loginHotel, logout, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
};
