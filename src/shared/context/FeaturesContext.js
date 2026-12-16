import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getSiteFeatures } from '../config/api';

const STORAGE_KEY = 'seaandtea-features';
const REFRESH_MS = 60 * 1000;

/**
 * Admins switch these on the Site Settings page. The API is the source of truth. These defaults
 * mirror SiteFeature.java and apply only until the API has answered once in this browser.
 */
export const DEFAULT_FEATURES = {
  tours: true,
  thingsToDo: true,
  events: true,
  agencies: true,
  shop: true,
  cart: true,
  enquiries: true,
  bookings: false,
  payments: false,
  articles: true,
  messages: true,
  reviews: true,
  guideDashboardV2: true
};

const FeaturesContext = createContext({ ...DEFAULT_FEATURES, ready: true, refresh: () => Promise.resolve() });

const readStored = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

export const FeaturesProvider = ({ children }) => {
  const [features, setFeatures] = useState(() => ({ ...DEFAULT_FEATURES, ...readStored() }));
  // False until the API has answered, so a page is not redirected away on an out-of-date value.
  const [ready, setReady] = useState(false);
  const lastFetch = useRef(0);

  const refresh = useCallback(async () => {
    lastFetch.current = Date.now();
    try {
      const latest = await getSiteFeatures();
      if (latest) {
        setFeatures({ ...DEFAULT_FEATURES, ...latest });
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
        } catch {
          // Private browsing can refuse storage. The switches still apply to this visit.
        }
      }
    } catch {
      // Keep the last known switches when the API cannot be reached.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch.current > REFRESH_MS) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const value = useMemo(() => ({ ...features, ready, refresh }), [features, ready, refresh]);
  return <FeaturesContext.Provider value={value}>{children}</FeaturesContext.Provider>;
};

export const useFeatures = () => useContext(FeaturesContext);
