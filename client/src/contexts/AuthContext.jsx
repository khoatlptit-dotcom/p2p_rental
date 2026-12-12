import { onAuthStateChanged } from 'firebase/auth';
import { createContext, useCallback, useEffect, useState } from 'react';
import {
  auth,
  signInWithGoogleFirebase,
  signOutFirebase,
} from '../../../src/firebase';
import api, { extractErrorMessage } from '../services/api';
import {
  clearTokens,
  getAccessToken,
  registerUnauthorizedHandler,
  setTokens,
} from '../services/tokenStore';

export const AuthContext = createContext({
  user: null,
  token: null,
  authReady: false,
  isAuthenticated: false,
  isAdmin: false,
  loading: false,
  login: async () => {},
  loginWithGoogle: async () => {},
  register: async () => {},
  logout: async () => {},
  setSession: () => {},
  updateUser: () => {},
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAccessToken());
  const [authReady, setAuthReady] = useState(false);
  const [hydrating, setHydrating] = useState(() => Boolean(getAccessToken()));
  const [loading, setLoading] = useState(false);

  const clearSession = useCallback(() => {
    clearTokens();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
    });
    const unsubscribe = onAuthStateChanged(auth, () => {
      setAuthReady(true);
    });

    const initialToken = getAccessToken();
    if (initialToken) {
      api
        .get('/auth/me')
        .then((res) => {
          if (res.data?.data?.user) {
            setUser(res.data.data.user);
          }
        })
        .catch(() => {
          clearSession();
        })
        .finally(() => {
          setHydrating(false);
        });
    } else {
      setHydrating(false);
    }

    return () => unsubscribe();
  }, [clearSession]);

  const setSession = useCallback(({ user: nextUser, accessToken, refreshToken }) => {
    setTokens({ accessToken, refreshToken });
    setToken(accessToken || null);
    setUser(nextUser || null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      setLoading(true);
      try {
        const res = await api.post('/auth/login', { email, password });
        setSession(res.data.data);
        return res.data.data;
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Đăng nhập thất bại'));
      } finally {
        setLoading(false);
      }
    },
    [setSession]
  );

  const loginWithGoogle = useCallback(async () => {
    setLoading(true);
    try {
      const { idToken } = await signInWithGoogleFirebase();
      const res = await api.post('/auth/firebase', { idToken });
      setSession(res.data.data);
      return res.data.data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Đăng nhập Google thất bại'));
    } finally {
      setLoading(false);
    }
  }, [setSession]);

  const register = useCallback(
    async ({ name, email, password, phone, address }) => {
      setLoading(true);
      try {
        const res = await api.post('/auth/register', {
          name,
          email,
          password,
          phone,
          address,
        });
        setSession(res.data.data);
        return res.data.data;
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Đăng ký thất bại'));
      } finally {
        setLoading(false);
      }
    },
    [setSession]
  );

  const logout = useCallback(async () => {
    try {
      if (getAccessToken()) {
        await api.post('/auth/logout');
      }
      await signOutFirebase();
    } catch {
      // Vẫn xóa phiên ở client kể cả khi mạng lỗi
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authReady,
        hydrating,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        loading,
        login,
        loginWithGoogle,
        register,
        logout,
        setSession,
        clearSession,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
