import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function getRoleLandingPath(role) {
  switch (role) {
    case 'participant':
      return '/participant';
    case 'organizer':
      return '/organizer';
    case 'admin':
      return '/admin';
    case 'judge':
      return '/profile';
    default:
      return '/';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me', { token });
      setUser(data.user || null);
    } catch {
      setStoredToken('');
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const signIn = useCallback(async (credentials) => {
    const data = await apiRequest('/auth/sign-in', {
      method: 'POST',
      body: credentials,
      token: '',
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
      token: '',
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    const token = getStoredToken();
    setStoredToken('');
    setUser(null);
    if (token) {
      await apiRequest('/auth/sign-out', { method: 'POST', token }).catch(() => {});
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await apiRequest('/auth/me');
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        signIn,
        register,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
