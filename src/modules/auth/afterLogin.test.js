import { pathAfterLogin } from './afterLogin';

test('sends an admin to the admin portal when sign-in has no specific page', () => {
  expect(pathAfterLogin({ role: 'ADMIN' }, null)).toBe('/admin');
  expect(pathAfterLogin({ role: 'ADMIN' }, '/')).toBe('/admin');
  expect(pathAfterLogin({ role: 'ADMIN' }, 'https://example.com')).toBe('/admin');
});

test('keeps a saved page for an admin and sends everyone else home', () => {
  expect(pathAfterLogin({ role: 'ADMIN' }, '/admin/guides')).toBe('/admin/guides');
  expect(pathAfterLogin({ role: 'USER' }, null)).toBe('/');
  expect(pathAfterLogin({ role: 'GUIDE' }, '/guide/dashboard')).toBe('/guide/dashboard');
});
