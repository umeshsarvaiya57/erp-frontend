import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from '../components/ui/Loader';

export const PublicRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullscreen />;
  }

  if (isAuthenticated) {
    if (user?.role === 'SUPER_ADMIN') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user?.business && !user.business.profileCompleted) {
      return <Navigate to="/business/setup" replace />;
    }
    const rawFrom = location.state?.from?.pathname;
    const isSafeInternal =
      typeof rawFrom === 'string' &&
      rawFrom.startsWith('/') &&
      !rawFrom.startsWith('//') &&
      rawFrom !== '/login' &&
      rawFrom !== '/forgot-password' &&
      rawFrom !== '/reset-password';

    return <Navigate to={isSafeInternal ? rawFrom : '/dashboard'} replace />;
  }

  return children;
};

export default PublicRoute;
