const ACCESS_KEY = 'p2p_rental_access_token';
const REFRESH_KEY = 'p2p_rental_refresh_token';

const safeGet = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = (key, value) => {
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Fallback gracefully if storage is restricted
  }
};

let accessTokenMemory = safeGet(ACCESS_KEY);
let refreshTokenMemory = safeGet(REFRESH_KEY);
let onUnauthorizedCallback = null;

export const getAccessToken = () => accessTokenMemory;
export const getRefreshToken = () => refreshTokenMemory;

export const setTokens = ({ accessToken, refreshToken }) => {
  if (accessToken !== undefined) {
    accessTokenMemory = accessToken;
    safeSet(ACCESS_KEY, accessToken);
  }
  if (refreshToken !== undefined) {
    refreshTokenMemory = refreshToken;
    safeSet(REFRESH_KEY, refreshToken);
  }
};

export const clearTokens = () => {
  accessTokenMemory = null;
  refreshTokenMemory = null;
  safeSet(ACCESS_KEY, null);
  safeSet(REFRESH_KEY, null);
};

export const registerUnauthorizedHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

export const triggerUnauthorized = () => {
  clearTokens();
  if (typeof onUnauthorizedCallback === 'function') {
    onUnauthorizedCallback();
  }
};
