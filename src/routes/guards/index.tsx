import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { LoadingSpinner } from '../../components/feedback/Loading';

export const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuthStore();
  const location = useLocation();

  if (loading) return <div className="flex h-screen items-center justify-center"><LoadingSpinner /></div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export const PublicRoute = () => {
  const { isAuthenticated, loading } = useAuthStore();

  if (loading) return <div className="flex h-screen items-center justify-center"><LoadingSpinner /></div>;

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export const RoleGuard: React.FC<{ allowedRoles: string[]; children: React.ReactNode }> = ({ allowedRoles, children }) => {
  const { user } = useAuthStore();
  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <>{children}</>;
};

export const PermissionGuard: React.FC<{ permissions: string[]; children: React.ReactNode }> = ({ permissions, children }) => {
  const { permissions: userPerms } = useAuthStore();
  const hasAll = permissions.every(p => userPerms.includes(p));
  if (!hasAll) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <>{children}</>;
};
