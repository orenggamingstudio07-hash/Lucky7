import axios from 'axios';
import { usePlayerStore } from '../store/usePlayerStore';
function resolveApiBaseUrl() {
    const configured = import.meta.env.VITE_API_BASE_URL || '';
    if (!configured) {
        throw new Error('VITE_API_BASE_URL is not configured in .env');
    }
    if (typeof window !== 'undefined') {
        const host = window.location.hostname;
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
            return configured.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/i, `//${host}`);
        }
    }
    return configured;
}
const API_BASE_URL = resolveApiBaseUrl();
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 15000;
export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: API_TIMEOUT_MS,
    headers: {
        'Content-Type': 'application/json',
    },
});
apiClient.interceptors.request.use((config) => {
    const token = usePlayerStore.getState().accessToken;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
let refreshPromise = null;
apiClient.interceptors.response.use((response) => response, async (error) => {
    const originalRequest = error.config;
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
        return Promise.reject(error);
    }
    const { refreshToken, clearAuth, setAuth } = usePlayerStore.getState();
    if (!refreshToken || originalRequest.url?.includes('/auth/refresh')) {
        clearAuth();
        return Promise.reject(error);
    }
    originalRequest._retry = true;
    if (!refreshPromise) {
        refreshPromise = axios
            .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
            .then((res) => {
            setAuth(res.data.accessToken, res.data.refreshToken, res.data.user);
            return res.data.accessToken;
        })
            .catch(() => {
            clearAuth();
            return null;
        })
            .finally(() => {
            refreshPromise = null;
        });
    }
    const newAccessToken = await refreshPromise;
    if (!newAccessToken) {
        return Promise.reject(error);
    }
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
    return apiClient(originalRequest);
});
export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
    if (axios.isAxiosError(err)) {
        if (err.code === 'ECONNABORTED' || !err.response) {
            return 'Slow or unavailable network. Please check your connection and try again.';
        }
        const data = err.response?.data;
        if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
            return Object.values(data.fieldErrors)[0];
        }
        if (data?.message) {
            return data.message;
        }
    }
    return fallback;
}
