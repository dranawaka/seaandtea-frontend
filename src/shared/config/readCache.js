const TTL_MS = 60 * 1000;
const MAX_ENTRIES = 100;
const entries = new Map();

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
    || /^\/api\/v1\/tours\/[^/]+\/things-to-do$/.test(path)
    || /^\/api\/v1\/events\/[^/]+\/interest$/.test(path);
};

export const readCatalogCache = (url, now = Date.now()) => {
  const hit = entries.get(url);
  if (!hit) return undefined;
  if (hit.expiresAt <= now) {
    entries.delete(url);
    return undefined;
  }
  return JSON.parse(hit.json);
};

export const writeCatalogCache = (url, value, now = Date.now()) => {
  if (entries.has(url)) entries.delete(url);
  entries.set(url, { json: JSON.stringify(value), expiresAt: now + TTL_MS });
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    entries.delete(oldest);
  }
};

export const clearCatalogCache = () => {
  entries.clear();
};
