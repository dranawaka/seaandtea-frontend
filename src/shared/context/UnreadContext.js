import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getUnreadSummaryApi } from '../config/api';
import { useAuth } from './AuthContext';
import { useAppConfig } from './AppConfigContext';

const EMPTY = { total: 0, personal: 0, agency: 0, needsReply: 0, refresh: () => {} };
const UnreadContext = createContext(EMPTY);

export function UnreadProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const { chatPollingEnabled } = useAppConfig();
  const [counts, setCounts] = useState({ total: 0, personal: 0, agency: 0, needsReply: 0 });

  const refresh = useCallback(() => {
    if (!isAuthenticated || !token || chatPollingEnabled === false) {
      setCounts({ total: 0, personal: 0, agency: 0, needsReply: 0 });
      return;
    }
    getUnreadSummaryApi(token)
      .then((data) => setCounts({
        total: Number(data?.total || 0),
        personal: Number(data?.personal || 0),
        agency: Number(data?.agency || 0),
        needsReply: Number(data?.needsReply || 0)
      }))
      .catch(() => {});
  }, [token, isAuthenticated, chatPollingEnabled]);

  useEffect(() => {
    refresh();
    if (!isAuthenticated || chatPollingEnabled === false) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [refresh, isAuthenticated, chatPollingEnabled]);

  return <UnreadContext.Provider value={{ ...counts, refresh }}>{children}</UnreadContext.Provider>;
}

export function useUnread() {
  return useContext(UnreadContext);
}
