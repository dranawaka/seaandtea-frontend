import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Waits for the session restore before deciding. A signed-in reload of a
 * guarded page stays on that page. A signed-out visit stores the full path
 * and query, then goes to login.
 */
export default function RequireAuth({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <p className="p-8 text-gray-800">Loading…</p>;
  }
  if (!isAuthenticated) {
    sessionStorage.setItem('postLoginPath', location.pathname + location.search);
    return <Navigate to="/login" replace />;
  }
  return children;
}
