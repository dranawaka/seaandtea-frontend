import { useEffect } from 'react';
import { useAppConfig } from '../../shared/context/AppConfigContext';

export function useThreadPolling(reload, enabled) {
  const { chatPollingEnabled } = useAppConfig();

  useEffect(() => {
    if (!enabled || chatPollingEnabled === false) return undefined;
    let timer = null;
    let idle = false;
    let idleTimer = null;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (document.hidden || idle) return;
      timer = setInterval(() => {
        if (!document.hidden && !idle) reload();
      }, 5000);
    };
    const wake = () => {
      idle = false;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        idle = true;
        stop();
      }, 120000);
      start();
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else wake();
    };
    wake();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      stop();
      clearTimeout(idleTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [reload, enabled, chatPollingEnabled]);
}
