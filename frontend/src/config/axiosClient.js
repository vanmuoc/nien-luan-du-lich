import axios from 'axios';

const axiosClient = axios.create({
    // ✅ FIX #14: Đổi default 8080 → 3000 (khớp server.js)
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
            let loginPath = '/admin/login';
            try {
                const userStr = localStorage.getItem('user');
                if (userStr) {
                    const user = JSON.parse(userStr);
                    if (user?.role?.toLowerCase() === 'hotel') {
                        loginPath = '/hotel/login';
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