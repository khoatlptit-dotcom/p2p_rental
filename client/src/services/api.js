import axios from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  triggerUnauthorized,
} from './tokenStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Tự động gắn JWT Access Token vào header Authorization của mọi request
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, newToken = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(newToken);
    }
  });
  failedQueue = [];
};

// Tự động làm mới Access Token khi gặp 401 hoặc tự logout nếu phiên hết hạn hoàn toàn
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (!originalRequest || status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh');

    if (isAuthEndpoint || originalRequest._retry) {
      if (!isAuthEndpoint) {
        triggerUnauthorized();
      }
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      triggerUnauthorized();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshRes = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refreshToken,
      });
      const { accessToken: nextAccess, refreshToken: nextRefresh } =
        refreshRes.data?.data || {};

      if (!nextAccess) {
        throw new Error('Không nhận được access token mới');
      }

      setTokens({ accessToken: nextAccess, refreshToken: nextRefresh });
      processQueue(null, nextAccess);
      originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      triggerUnauthorized();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export const extractErrorMessage = (err, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') =>
  err?.response?.data?.message || err?.message || fallback;

export default api;
