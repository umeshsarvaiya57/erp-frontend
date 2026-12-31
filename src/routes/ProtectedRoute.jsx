import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hasPermission } from '../utils/permissions';
import { Loader } from '../components/ui/Loader';
import { PageContentSkeleton } from '../components/ui/Skeleton';

export const ProtectedRoute = ({
  children,
  allowedRoles = null,
  requiredPermission = null,
  blockSuperAdmin = false,
  inline = false,
}) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return inline ? <PageContentSkeleton /> : <Loader fullscreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (blockSuperAdmin && user?.role === 'SUPER_ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    const fallback = user?.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    const fallback = user?.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  if (
    user?.role !== 'SUPER_ADMIN' &&
    user?.business &&
    !user.business.profileCompleted &&
    location.pathname !== '/business/setup'
  ) {
    return <Navigate to="/business/setup" replace />;
  }

  return children;
};

export default ProtectedRoute;
