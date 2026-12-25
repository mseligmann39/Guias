import React, { useEffect, useState } from 'react';
import api from './api';
import { AuthContext, type AuthContextValue } from './AuthContext';
import type { User } from '@/types';

interface Props {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<Props> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const init = async () => {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          const res = await api.get<User>('/me');
          setUser(res.data);
        }
      } catch {
        localStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void init();

    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login: AuthContextValue['login'] = async (email, password) => {
    const res = await api.post<{ user: User; token: string }>('/login', { email, password });
    const { token, user: loggedUser } = res.data;

    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(loggedUser);
  };

  const logout: AuthContextValue['logout'] = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setUser(null);
        return;
      }

      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      await api.post('/logout');
    } catch {
      // Clear local session even if the token was already revoked server-side
    } finally {
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
    }
  };

  const register: AuthContextValue['register'] = async (
    name,
    email,
    password,
    password_confirmation
  ) => {
    const res = await api.post<{ user: User; token: string }>('/register', {
      name,
      email,
      password,
      password_confirmation,
    });
    const { token, user: registeredUser } = res.data;

    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(registeredUser);
  };

  const refreshUser: AuthContextValue['refreshUser'] = async () => {
    const res = await api.get<User>('/me');
    setUser(res.data);
  };

  const value: AuthContextValue = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    register,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
