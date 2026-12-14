// src/layouts/DashboardLayout.jsx
import { useEffect, useMemo, useState } from "react";
import { Outlet, NavLink, useLocation } from "react-router-dom";

const DEFAULT_THEME = {
  sidebarBg: "#0f172a",
  sidebarText: "#94a3b8",
  menuHoverBg: "rgba(255,255,255,0.06)",
  menuActiveBg: "#3b82f6",
  menuActiveText: "#ffffff",
  borderColor: "rgba(255,255,255,0.08)",
  logoutBtnColor: "#ef4444",
  accent: "#3b82f6",
};

// Nhớ trạng thái ẩn/hiện sidebar trên desktop (UC-KS-DASHBOARD-01).
const SIDEBAR_STORAGE_KEY = "layout:sidebar-collapsed";

const readSidebarCollapsed = () => {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

// Làm phẳng menu để tìm tiêu đề trang hiện tại
const flattenMenu = (menu) =>
  menu.flatMap((group) => (group.children ? group.children : [group]));

/* ================== MENU LINK ================== */
const MenuLink = ({ item, collapsed, theme, onNavigate }) => (
  <NavLink
    to={item.path}
    onClick={onNavigate}
    title={collapsed ? item.title : undefined}
    className={`group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 hover:bg-white/5 ${
      collapsed ? "justify-center" : ""
    }`}
    style={({ isActive }) =>
      isActive
        ? {
            background: theme.menuActiveBg,
            color: theme.menuActiveText,
            boxShadow: `0 8px 20px -8px ${theme.menuActiveBg}`,
          }
        : { color: theme.sidebarText }
    }
  >
    {collapsed ? (
      <span className="text-xs font-semibold">{item.title.charAt(0)}</span>
    ) : (
      <span className="truncate">{item.title}</span>
    )}
  </NavLink>
);

/* ================== SIDEBAR ================== */
const Sidebar = ({ title, menuConfig, theme, collapsed, onNavigate }) => {
  const [openGroups, setOpenGroups] = useState(() =>
    menuConfig.map(() => true),
  );

  const toggleGroup = (index) =>
    setOpenGroups((prev) =>
      prev.map((open, i) => (i === index ? !open : open)),
    );

  return (
    <aside
      className="h-full w-64 shrink-0 flex flex-col border-r shadow-xl"
      style={{ background: theme.sidebarBg, borderColor: theme.borderColor }}
    >
      {/* Tiêu đề */}
      <div
        className="h-16 flex items-center gap-3 px-4 border-b shrink-0"
        style={{ borderColor: theme.borderColor }}
      >
        <div
          className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center font-bold text-white shadow-lg"
          style={{ background: theme.menuActiveBg }}
        >
          {title?.charAt(0) || "D"}
        </div>
        {!collapsed && (
          <p className="font-semibold text-white truncate leading-tight">
            {title}
          </p>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuConfig.map((group, i) => {
          // Mục đơn (không có children)
          if (!group.children) {
            return (
              // 🛠️ SỬA LỖI KEY: Dùng title thay vì path để tránh trùng lặp
              <div key={`single-${group.title}`} className="pt-1">
                <MenuLink
                  item={group}
                  collapsed={collapsed}
                  theme={theme}
                  onNavigate={onNavigate}
                />
              </div>
            );
          }

          // Nhóm có children
          return (
            // 🛠️ SỬA LỖI KEY: Thêm prefix để phân biệt với key của mục con
            <div key={`group-${group.title}`} className="pt-3">
              {!collapsed ? (
                <button
                  onClick={() => toggleGroup(i)}
                  className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
                >
                  <span>{group.title}</span>
                  <span className="text-sm leading-none">
                    {openGroups[i] ? "−" : "+"}
                  </span>
                </button>
              ) : (
                <div
                  className="my-2 mx-3 border-t"
                  style={{ borderColor: theme.borderColor }}
                />
              )}

              {(collapsed || openGroups[i]) && (
                <div className="mt-1 space-y-1">
                  {group.children.map((child) => (
                    <MenuLink
                      // 🛠️ SỬA LỖI KEY: Kết hợp path và title để đảm bảo duy nhất
                      key={`link-${child.path}-${child.title}`}
                      item={child}
                      collapsed={collapsed}
                      theme={theme}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

/* ================== HEADER ================== */
const Header = ({
  pageTitle,
  userName,
  userRole,
  onLogout,
  onToggleSidebar,
  menuOpen,
  theme,
}) => {
  const today = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={menuOpen ? "Ẩn menu điều hướng" : "Mở menu điều hướng"}
          aria-expanded={menuOpen}
          aria-controls="dashboard-sidebar"
          title={menuOpen ? "Ẩn menu" : "Mở menu"}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
            menuOpen
              ? "bg-white hover:bg-slate-50"
              : "text-white hover:opacity-90"
          }`}
          style={
            menuOpen
              ? { color: theme.accent, boxShadow: `inset 0 0 0 1.5px ${theme.accent}` }
              : {
                  background: theme.accent,
                  boxShadow: `0 8px 20px -8px ${theme.accent}`,
                }
          }
        >
          <span
            className="material-symbols-outlined text-[22px] leading-none"
            aria-hidden="true"
          >
            {menuOpen ? "menu_open" : "menu"}
          </span>
        </button>
        <div className="min-w-0">
          <h1 className="text-base md:text-lg font-semibold text-slate-800 truncate">
            {pageTitle}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 capitalize">
            {today}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-slate-200">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold text-white shadow-md"
            style={{ background: theme.accent }}
          >
            {getInitials(userName)}
          </div>
          <div className="leading-tight">
            <p className="text-sm font-medium text-slate-800">{userName}</p>
            <p className="text-xs text-slate-500">{userRole}</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="px-3.5 py-2 rounded-lg text-sm font-medium text-white shadow-sm hover:opacity-90 hover:shadow-md active:scale-95 transition"
          style={{ background: theme.logoutBtnColor }}
        >
          Đăng xuất
        </button>
      </div>
    </header>
  );
};

/* ================== LAYOUT ================== */
const DashboardLayout = ({
  title = "Dashboard",
  menuConfig = [],
  userName = "Người dùng",
  userRole = "Quản trị viên",
  onLogout,
  theme: customTheme,
}) => {
  const theme = { ...DEFAULT_THEME, ...customTheme };
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(readSidebarCollapsed); // desktop: ẩn hẳn
  const [mobileOpen, setMobileOpen] = useState(false); // mobile: drawer
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(min-width: 1024px)").matches
      : true,
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // localStorage bị chặn: vẫn ẩn/hiện trong phiên, không báo lỗi.
    }
  }, [collapsed]);

  // Phóng to lên desktop thì đóng drawer mobile, tránh lớp phủ còn sót (UC-KS-DASHBOARD-01 §7 A4).
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event) => {
      setIsDesktop(event.matches);
      if (event.matches) setMobileOpen(false);
    };
    desktopQuery.addEventListener("change", handleChange);
    return () => desktopQuery.removeEventListener("change", handleChange);
  }, []);

  const pageTitle = useMemo(
    () =>
      flattenMenu(menuConfig)
        // Mục chưa có đường dẫn (đang phát triển) không được khớp mọi route.
        .filter((item) => item.path)
        .find(
          (item) =>
            location.pathname === item.path ||
            location.pathname.startsWith(item.path + "/"),
        )?.title || title,
    [menuConfig, location.pathname, title],
  );

  const handleToggle = () => {
    if (isDesktop) {
      setCollapsed((c) => !c);
    } else {
      setMobileOpen((o) => !o);
    }
  };

  return (
    // Bề rộng sidebar đang chiếm (desktop, không thu gọn) để popup canh giữa phần nội dung còn lại (FE-RSP-22).
    <div
      className="flex min-h-dvh bg-slate-100 font-sans text-slate-800"
      style={{ "--sidebar-offset": isDesktop && !collapsed ? "16rem" : "0px" }}
    >
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: none; }
        }
      `}</style>

      {/* Lớp phủ mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <div
        id="dashboard-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-hidden transition-all duration-300 ease-in-out lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-0" : "lg:w-64"}`}
      >
        <Sidebar
          title={title}
          menuConfig={menuConfig}
          theme={theme}
          collapsed={false}
          onNavigate={() => setMobileOpen(false)}
        />
      </div>

      {/* NỘI DUNG CHÍNH */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          pageTitle={pageTitle}
          userName={userName}
          userRole={userRole}
          onLogout={onLogout}
          onToggleSidebar={handleToggle}
          menuOpen={isDesktop ? !collapsed : mobileOpen}
          theme={theme}
        />

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div
            key={location.pathname}
            className="mx-auto w-full max-w-content"
            style={{ animation: "fadeUp .35s ease-out" }}
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
