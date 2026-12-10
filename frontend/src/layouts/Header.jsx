// src/layouts/Header.jsx
const Header = ({ userName, onLogout }) => {
  return (
    <header className="h-16 bg-white shadow-sm flex items-center justify-end px-6 border-b border-gray-200">
      <div className="flex items-center gap-4">
        <span className="text-gray-600 text-sm">
          Xin chào, <strong className="text-gray-900">{userName}</strong>
        </span>
        <button
          onClick={onLogout}
          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
        >
          Đăng Xuất
        </button>
      </div>
    </header>
  );
};

export default Header;
