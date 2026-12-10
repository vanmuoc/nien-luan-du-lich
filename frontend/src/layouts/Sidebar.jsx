import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";

const Sidebar = ({ title, menuConfig }) => {
  const location = useLocation();
  const [openSubmenu, setOpenSubmenu] = useState(null);

  // Tự động mở submenu nếu URL hiện tại khớp với menu con
  useEffect(() => {
    menuConfig.forEach((parent) => {
      if (parent.children) {
        const hasActiveChild = parent.children.some(
          (child) => location.pathname === child.path,
        );
        if (hasActiveChild) {
          setOpenSubmenu(parent.id || parent.title);
        }
      }
    });
  }, [location.pathname, menuConfig]);

  // Chỉ dùng để đóng/mở menu, KHÔNG chuyển trang
  const handleParentClick = (parent) => {
    if (parent.children) {
      const id = parent.id || parent.title;
      setOpenSubmenu(openSubmenu === id ? null : id);
    }
  };

  return (
    <aside className="w-64 bg-[#2c3e50] text-[#ecf0f1] flex flex-col min-h-screen shadow-lg border-r border-[#34495e]">
      <div className="h-16 flex items-center justify-center border-b border-[#34495e] px-4">
        <h2 className="text-xl font-bold tracking-wide text-white">{title}</h2>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {menuConfig.map((parent) => {
          const isSubOpen = openSubmenu === (parent.id || parent.title);

          // Kiểm tra xem có menu con nào đang được active không
          const isChildActive = parent.children?.some(
            (child) => location.pathname === child.path,
          );

          // 1. NẾU LÀ MENU KHÔNG CÓ CON (Ví dụ: Thông báo) -> Dùng NavLink để chuyển trang
          if (!parent.children) {
            return (
              <NavLink
                key={parent.title}
                to={parent.path}
                className={({ isActive }) =>
                  `block px-4 py-2.5 rounded-lg transition-colors duration-200 ${
                    isActive
                      ? "bg-[#34495e] text-white font-semibold"
                      : "text-[#bdc3c7] hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {parent.title}
              </NavLink>
            );
          }

          // 2. NẾU LÀ MENU CHA CÓ CON -> Dùng thẻ button, tuyệt đối không dùng NavLink
          return (
            <div key={parent.title} className="mb-1">
              <button
                type="button" // Rất quan trọng: Ngăn chặn việc tự động submit form
                onClick={() => handleParentClick(parent)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors duration-200 focus:outline-none ${
                  isChildActive
                    ? "text-white font-semibold" // Sáng lên nếu có con đang active
                    : "text-[#bdc3c7] hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="font-medium">{parent.title}</span>
                <span className="text-[10px]">{isSubOpen ? "▲" : "▼"}</span>
              </button>

              {/* Menu Con */}
              {isSubOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-[#34495e] space-y-1">
                  {parent.children.map((child) => (
                    <NavLink
                      key={child.title}
                      to={child.path}
                      className={({ isActive }) =>
                        `block px-4 py-2 rounded-md text-sm transition-colors duration-200 ${
                          isActive
                            ? "bg-[#2980b9] text-white font-semibold"
                            : "text-[#abb2b9] hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      • {child.title}
                    </NavLink>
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

export default Sidebar;
