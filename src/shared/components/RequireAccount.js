import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAccount } from '../context/AccountContext';

export default function RequireAccount({ children, modes, permission }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { mode, can, loading } = useAccount();
  const location = useLocation();

  if (isLoading || (isAuthenticated && loading && !user)) {
    return <p className="p-8 text-gray-800">Loading…</p>;
  }
  if (!isAuthenticated) {
    sessionStorage.setItem('postLoginPath', location.pathname + location.search);
    return <Navigate to="/login" replace />;
  }
  if (modes && modes.length && !modes.includes(mode) && mode !== 'UNKNOWN') {
    return <Navigate to="/guide/dashboard" replace />;
  }
  if (permission && mode !== 'UNKNOWN' && !can(permission)) {
    return <Navigate to="/guide/dashboard" replace />;
  }
  return children;
}
