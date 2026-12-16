import { getDefaultHeaders, logApiCall } from './api';

afterEach(() => jest.restoreAllMocks());

test('never prints tokens or request data, even in development', () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  const mode = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  try {
    expect(getDefaultHeaders(true, 'secret-token').Authorization).toBe('Bearer secret-token');
    logApiCall('POST', '/auth/register', { password: 'secret-password' }, { status: 201 });
    logApiCall('POST', '/auth/register', { password: 'secret-password' }, null, new Error('Failed'));
  } finally {
    process.env.NODE_ENV = mode;
  }
  expect(log).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/secret/);
});

test('prints nothing outside development', () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  logApiCall('GET', '/tours', null, { status: 200 });
  expect(log).not.toHaveBeenCalled();
});
