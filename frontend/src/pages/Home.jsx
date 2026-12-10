import { useNavigate } from "react-router-dom";

const Home = () => {
  const navigate = useNavigate();

  // Danh sách 5 vai trò và đường dẫn tương ứng
  const roles = [
    {
      id: "admin",
      title: "Quản trị viên (Admin)",
      description: "Quản lý toàn bộ hệ thống sàn",
      path: "/admin/login",
      icon: "admin_panel_settings",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      id: "hotel",
      title: "Khách sạn",
      description: "Quản lý phòng, dịch vụ khách sạn",
      path: "/hotel/login",
      icon: "hotel",
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    // {
    //   id: "restaurant",
    //   title: "Nhà hàng",
    //   description: "Quản lý thực đơn, đặt bàn",
    //   path: "/restaurant/login",
    //   icon: "restaurant",
    //   color: "text-tertiary",
    //   bgColor: "bg-tertiary/10",
    // },
    // {
    //   id: "tourist",
    //   title: "Khu du lịch",
    //   description: "Quản lý điểm đến, vé tham quan",
    //   path: "/tourist/login",
    //   icon: "map",
    //   color: "text-orange-500",
    //   bgColor: "bg-orange-500/10",
    // },
    {
      id: "customer",
      title: "Khách hàng",
      description: "Tìm kiếm và đặt dịch vụ du lịch",
      path: "/customer/login",
      icon: "person",
      color: "text-green-600",
      bgColor: "bg-green-600/10",
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-display-lg font-bold text-on-background tracking-tight">
          Hệ Sinh Thái Du Lịch
        </h1>
        <p className="text-body-lg text-on-surface-variant mt-2 max-w-lg mx-auto">
          Chào mừng bạn đến với hệ thống quản lý. Vui lòng chọn vai trò của bạn
          để tiến hành đăng nhập.
        </p>
      </div>

      {/* Grid 5 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl w-full">
        {roles.map((role) => (
          <div
            key={role.id}
            onClick={() => navigate(role.path)}
            className="group cursor-pointer bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1"
          >
            <div
              className={`w-14 h-14 rounded-xl ${role.bgColor} ${role.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
            >
              <span className="material-symbols-outlined text-3xl">
                {role.icon}
              </span>
            </div>

            <h3 className="text-headline-sm font-bold text-on-surface group-hover:text-primary transition-colors">
              {role.title}
            </h3>
            <p className="text-body-sm text-on-surface-variant mt-1 mb-6 line-clamp-2">
              {role.description}
            </p>

            <div className="flex items-center text-primary font-semibold text-sm">
              Đăng nhập ngay
              <span className="material-symbols-outlined text-lg ml-1 group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
