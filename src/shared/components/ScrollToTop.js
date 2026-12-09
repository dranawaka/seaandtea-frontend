import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

function scrollPageToTop() {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
  root.style.scrollBehavior = previous;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) return undefined;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest('footer')) {
      active.blur();
    }
    scrollPageToTop();
    const frame = window.requestAnimationFrame(scrollPageToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return null;
}

export default ScrollToTop;
