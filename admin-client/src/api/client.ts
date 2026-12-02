import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '../types/admin';

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api/v1';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return configured.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/i, `//${host}`);
    }
  }
  return configured;
}

const API_BASE_URL = resolveApiBaseUrl();
const STORAGE_KEY = 'seven-up-down-admin-auth';

export const adminClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as { accessToken?: string; refreshToken?: string }) : null;
  } catch {
    return null;
  }
}

adminClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStored()?.accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

adminClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    const stored = getStored();
    if (!stored?.refreshToken || originalRequest.url?.includes('/auth/refresh')) {
      localStorage.removeItem(STORAGE_KEY);
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    if (!refreshPromise) {
      refreshPromise = axios
        .post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, { refreshToken: stored.refreshToken })
        .then((res) => {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              accessToken: res.data.accessToken,
              refreshToken: res.data.refreshToken,
              user: res.data.user,
            })
          );
          return res.data.accessToken;
        })
        .catch(() => {
          localStorage.removeItem(STORAGE_KEY);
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
    return adminClient(originalRequest);
  }
);

export function extractApiError(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; fieldErrors?: Record<string, string> } | undefined;
    if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
      return Object.values(data.fieldErrors)[0];
    }
    if (data?.message) {
      return data.message;
    }
  }
  return fallback;
}
