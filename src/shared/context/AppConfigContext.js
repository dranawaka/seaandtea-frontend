import React, { createContext, useContext, useEffect, useState } from 'react';
import { getPublicConfig } from '../config/api';

const FALLBACK = {
  enquiriesEnabled: true,
  paymentsMode: 'OFFSITE',
  disclaimerVersion: 1,
  chatPollingEnabled: true,
  loaded: false
};

const AppConfigContext = createContext(FALLBACK);

export function AppConfigProvider({ children }) {
  const [config, setConfig] = useState(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    getPublicConfig()
      .then((data) => {
        if (cancelled || !data) return;
        setConfig({
          enquiriesEnabled: data.enquiriesEnabled !== false,
          paymentsMode: data.paymentsMode || 'OFFSITE',
          disclaimerVersion: data.disclaimerVersion || 1,
          chatPollingEnabled: data.chatPollingEnabled !== false,
          loaded: true
        });
      })
      .catch(() => {
        if (!cancelled) setConfig((current) => ({ ...current, loaded: true }));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <AppConfigContext.Provider value={config}>{children}</AppConfigContext.Provider>;
}

export function useAppConfig() {
  return useContext(AppConfigContext);
}
