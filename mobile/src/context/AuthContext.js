import React, { createContext, useContext, useState, useEffect } from 'react';
import { getToken, getStoredUser, loginApi, clearAuth, getMe } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await getToken();
      if (token) {
        // Verify token is still valid
        const data = await getMe();
        setUser(data.user);
      }
    } catch (error) {
      // Token expired or invalid
      await clearAuth();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const data = await loginApi(email, password);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await clearAuth();
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
