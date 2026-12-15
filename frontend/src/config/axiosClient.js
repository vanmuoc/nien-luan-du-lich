import axios from 'axios';

const axiosClient = axios.create({
    // Cổng backend thật là 8080 (backend/.env: PORT=8080), không phải 3000
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
    timeout: 15000,
});

axiosClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.headers['Cache-Control'] = 'no-cache';
        config.headers['Pragma'] = 'no-cache';
        config.headers['Expires'] = '0';
        return config;
    },
    (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const url = error.config?.url || '';

        const isAuthEndpoint =
            url.includes('/auth/') &&
            (url.includes('/login') || url.includes('/register'));

        if (status === 401 && !isAuthEndpoint) {
            // Endpoint khách hàng luôn về /login, kể cả khi `user` đã bị xoá bởi
            // một request 401 song song (StrictMode gọi 2 lần) — tránh rơi về /admin/login.
            let loginPath = url.includes('/auth/customer/') ? '/login' : '/admin/login';
            try {
                const userStr = localStorage.getItem('user');
                if (userStr) {
                    const user = JSON.parse(userStr);
                    const role = user?.role?.toLowerCase();
                    if (role === 'hotel') {
                        loginPath = '/hotel/login';
                    } else if (role === 'customer') {
                        // Khách xem phòng công khai nên hiếm khi gặp 401; nếu có thì về /login
                        loginPath = '/login';
                    }
                }
            } catch { /* bỏ qua */ }

            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = loginPath;
        }

        return Promise.reject(error);
    }
);

export default axiosClient;