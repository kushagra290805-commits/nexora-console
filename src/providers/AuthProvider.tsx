import React, { useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { checkAuth, loading } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (loading) {
    return <div className="h-screen w-full flex items-center justify-center">Loading session...</div>;
  }

  return <>{children}</>;
};
