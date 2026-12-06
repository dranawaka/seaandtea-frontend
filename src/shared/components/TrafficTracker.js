import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { recordPageView, recordPresence } from '../config/api';

const SESSION_KEY = 'seaandtea.visitor';

const visitorKey = () => {
  let key = sessionStorage.getItem(SESSION_KEY);
  if (key) return key;
  key = window.crypto && typeof window.crypto.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = Math.random() * 16 | 0;
      const value = char === 'x' ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    });
  sessionStorage.setItem(SESSION_KEY, key);
  return key;
};

const pageTarget = (pathname) => {
  if (pathname === '/') return { pageType: 'HOME', pageId: 1 };
  const article = pathname.match(/^\/(?:articles|news)\/(\d+)$/);
  if (article) return { pageType: 'ARTICLE', pageId: Number(article[1]) };
  const tour = pathname.match(/^\/tour\/(\d+)$/);
  if (tour) return { pageType: 'TOUR', pageId: Number(tour[1]) };
  const guide = pathname.match(/^\/guide\/(\d+)$/);
  if (guide) return { pageType: 'GUIDE', pageId: Number(guide[1]) };
  return null;
};

const TrafficTracker = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith('/admin') || navigator.webdriver) return undefined;
    let key;
    try {
      key = visitorKey();
    } catch (error) {
      return undefined;
    }

    const target = pageTarget(pathname);
    if (target && target.pageId > 0) {
      const seenKey = `seaandtea.viewed.${target.pageType}.${target.pageId}`;
      if (!sessionStorage.getItem(seenKey)) {
        sessionStorage.setItem(seenKey, '1');
        recordPageView({ visitorKey: key, pageType: target.pageType, pageId: target.pageId }).catch(() => {});
      }
    }

    const sendPresence = () => {
      if (document.visibilityState === 'hidden') return;
      const body = { visitorKey: key, path: pathname };
      if (target && target.pageId > 0) {
        body.pageType = target.pageType;
        body.pageId = target.pageId;
      }
      recordPresence(body).catch(() => {});
    };

    sendPresence();
    const timer = window.setInterval(sendPresence, 30000);
    document.addEventListener('visibilitychange', sendPresence);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sendPresence);
    };
  }, [pathname]);

  return null;
};

export default TrafficTracker;
