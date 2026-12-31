import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { queryClient } from '../services/queryClient';
import { authApi } from '../api/authApi';
import { safeStorage } from '../utils/formatters';

const AuthContext = createContext();

const isValidUser = (val) => val && typeof val === 'object' && typeof val.role === 'string';
const isValidToken = (val) => typeof val === 'string' && val.length > 0 && val !== 'null' && val !== 'undefined';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setUser(null);
    safeStorage.removeItem('user');
    safeStorage.removeItem('token');
    queryClient.clear();
  }, []);

  const login = useCallback((userData, token) => {
    if (!isValidUser(userData) || !isValidToken(token)) return;
    setUser(userData);
    safeStorage.setItem('user', JSON.stringify(userData));
    safeStorage.setItem('token', token);
  }, []);

  useEffect(() => {
    let active = true;
    const storedUser = safeStorage.getItem('user');
    const token = safeStorage.getItem('token');

    if (storedUser && isValidToken(token)) {
      try {
        const parsed = JSON.parse(storedUser);
        if (isValidUser(parsed)) {
          setUser(parsed);
          // Render app shell immediately from stored session; verify silently in background
          setLoading(false);
        } else {
          logout();
          setLoading(false);
          return;
        }
      } catch {
        logout();
        setLoading(false);
        return;
      }

      // Refresh live role/permissions/business status silently without blocking the layout
      authApi
        .getMe()
        .then((res) => {
          if (active && isValidUser(res?.data)) {
            setUser(res.data);
            safeStorage.setItem('user', JSON.stringify(res.data));
          }
        })
        .catch((err) => {
          if (active && (err?.status === 401 || err?.status === 403)) {
            logout();
          }
        });
    } else {
      if (storedUser || token) {
        safeStorage.removeItem('user');
        safeStorage.removeItem('token');
      }
      setLoading(false);
    }

    const handleUnauthorized = () => {
      logout();
    };

    const handleStorage = (event) => {
      if (event.key === 'token' && !isValidToken(event.newValue)) {
        setUser(null);
        queryClient.clear();
      } else if (event.key === 'user') {
        if (!event.newValue) {
          setUser(null);
          queryClient.clear();
        } else {
          try {
            const parsed = JSON.parse(event.newValue);
            if (isValidUser(parsed)) setUser(parsed);
          } catch {
            // ignore corrupt cross-tab write
          }
        }
      }
    };

    window.addEventListener('auth-unauthorized', handleUnauthorized);
    window.addEventListener('storage', handleStorage);
    return () => {
      active = false;
      window.removeEventListener('auth-unauthorized', handleUnauthorized);
      window.removeEventListener('storage', handleStorage);
    };
  }, [logout]);

  const contextValue = useMemo(
    () => ({ user, loading, login, logout, isAuthenticated: !!user }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
