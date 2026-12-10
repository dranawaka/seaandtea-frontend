export const CATALOG_FRESH_MS = 5 * 60 * 1000;
export const CATALOG_STALE_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 200;
const entries = new Map();

const clone = (value) => {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

const touch = (url, now) => {
  const hit = entries.get(url);
  if (!hit) return undefined;
  if (hit.expiresAt <= now) {
    entries.delete(url);
    return undefined;
  }
  entries.delete(url);
  entries.set(url, hit);
  return hit;
};

const pathnameOf = (url) => {
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch (error) {
    return '';
  }
};

export const isCatalogRead = (method, url, token) => {
  if (method !== 'GET' || token) return false;
  const path = pathnameOf(url);
  return path.startsWith('/api/v1/things-to-do')
    || path.startsWith('/api/v1/activities')
    || path.startsWith('/api/v1/events')
    || path.startsWith('/api/v1/restaurants')
    || path.startsWith('/api/v1/destinations');
};

export const isCatalogWrite = (method, url) => {
  if (!method || method === 'GET' || method === 'HEAD') return false;
  const path = pathnameOf(url);
  return path.startsWith('/api/v1/admin/activities')
    || path.startsWith('/api/v1/admin/events')
    || path.startsWith('/api/v1/admin/restaurants')
    || path.startsWith('/api/v1/admin/event-occurrences')
    || path.startsWith('/api/v1/admin/things-to-do')
    || path.startsWith('/api/v1/upload/things-to-do')
    || /^\/api\/v1\/tours\/[^/]+\/things-to-do$/.test(path);
};

export const readCatalogCacheState = (url, now = Date.now()) => {
  const hit = touch(url, now);
  if (!hit) return undefined;
  return { value: clone(hit.value), stale: hit.freshUntil <= now };
};

export const readCatalogCache = (url, now = Date.now()) => {
  const hit = readCatalogCacheState(url, now);
  return hit ? hit.value : undefined;
};

export const writeCatalogCache = (url, value, now = Date.now()) => {
  if (entries.has(url)) entries.delete(url);
  entries.set(url, {
    value: clone(value),
    freshUntil: now + CATALOG_FRESH_MS,
    expiresAt: now + CATALOG_FRESH_MS + CATALOG_STALE_MS
  });
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    entries.delete(oldest);
  }
};

export const clearCatalogCache = () => {
  entries.clear();
};
