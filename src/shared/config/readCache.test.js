import {
  clearCatalogCache,
  isCatalogRead,
  isCatalogWrite,
  readCatalogCache,
  writeCatalogCache
} from './readCache';

const eventsUrl = 'http://localhost:8080/api/v1/events?page=0&size=12';

beforeEach(() => {
  clearCatalogCache();
});

test('public catalogue GETs are cached and writes clear them', () => {
  expect(isCatalogRead('GET', eventsUrl)).toBe(true);
  expect(isCatalogRead('GET', eventsUrl, 'token')).toBe(false);
  expect(isCatalogRead('GET', 'http://localhost:8080/api/v1/bookings')).toBe(false);
  expect(isCatalogWrite('PUT', 'http://localhost:8080/api/v1/admin/events/4')).toBe(true);
  expect(isCatalogWrite('POST', 'http://localhost:8080/api/v1/traffic/view')).toBe(false);

  writeCatalogCache(eventsUrl, { content: [{ slug: 'vesak' }] }, 1_000);
  expect(readCatalogCache(eventsUrl, 1_000 + 59_000).content[0].slug).toBe('vesak');
  expect(readCatalogCache(eventsUrl, 1_000 + 60_000)).toBeUndefined();

  writeCatalogCache(eventsUrl, { content: [{ slug: 'vesak' }] }, 2_000);
  const first = readCatalogCache(eventsUrl, 2_000);
  first.content[0].slug = 'edited';
  expect(readCatalogCache(eventsUrl, 2_000).content[0].slug).toBe('vesak');

  clearCatalogCache();
  expect(readCatalogCache(eventsUrl, 2_000)).toBeUndefined();
});
