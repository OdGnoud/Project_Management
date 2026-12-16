import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:9999/api';
const AuthContext = createContext(null);

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('projectToken');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || result.message || 'Yêu cầu không thành công');
    error.status = response.status;
    throw error;
  }
  return result;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('projectToken'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('projectToken')));
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    localStorage.removeItem('projectToken');
    localStorage.removeItem('projectUser');
    setToken(null);
    setUser(null);
    setAuthError('');
  }, []);

  const setSession = useCallback((result) => {
    localStorage.setItem('projectToken', result.token);
    localStorage.setItem('projectUser', JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
    setAuthError('');
  }, []);

  const refreshUser = useCallback(async () => {
    const result = await apiRequest('/auth/me');
    localStorage.setItem('projectUser', JSON.stringify(result.user));
    setUser(result.user);
    setAuthError('');
    return result.user;
  }, []);

  const retrySession = useCallback(async () => {
    setLoading(true);
    setAuthError('');
    try {
      await refreshUser();
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearSession();
      } else {
        setAuthError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }, [clearSession, refreshUser]);

  useEffect(() => {
    let active = true;
    if (!token) {
      setLoading(false);
      return () => { active = false; };
    }

    apiRequest('/auth/me')
      .then((result) => {
        if (active) {
          localStorage.setItem('projectUser', JSON.stringify(result.user));
          setUser(result.user);
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          clearSession();
        } else {
          setAuthError(error.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [token, clearSession]);

  const logout = useCallback(async (notifyServer = true) => {
    try {
      if (notifyServer && token) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } finally {
      clearSession();
    }
  }, [clearSession, token]);

  const value = useMemo(() => ({
    token,
    user,
    loading,
    authError,
    setSession,
    setUser,
    refreshUser,
    retrySession,
    logout,
  }), [token, user, loading, authError, setSession, refreshUser, retrySession, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return context;
}
