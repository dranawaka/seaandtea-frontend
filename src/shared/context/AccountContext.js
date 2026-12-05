import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { getAccountContext } from '../config/api';

const AccountContext = createContext(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) {
    throw new Error('useAccount must be used within an AccountProvider');
  }
  return value;
}

export function AccountProvider({ children }) {
  const { token, user, isAuthenticated } = useAuth();
  const [context, setContext] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const reload = useCallback(() => {
    if (!token) {
      setContext(null);
      setLoading(false);
      return Promise.resolve(null);
    }
    setLoading(true);
    return getAccountContext(token)
      .then((data) => {
        setContext(data);
        setError(null);
        return data;
      })
      .catch((err) => {
        setError(err);
        setContext({
          mode: 'UNKNOWN',
          role: user?.role,
          permissions: [],
          warnings: ['Account context is unavailable']
        });
        return null;
      })
      .finally(() => setLoading(false));
  }, [token, user]);

  useEffect(() => {
    reload();
  }, [reload]);

  const mode = context?.mode || (user?.role === 'GUIDE' ? 'SOLO' : 'NONE');
  const can = (permission) => Boolean(context?.permissions?.includes(permission));

  return (
    <AccountContext.Provider value={{ context, mode, loading, error, reload, can, isAuthenticated }}>
      {children}
    </AccountContext.Provider>
  );
}
