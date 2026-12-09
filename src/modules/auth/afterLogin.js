export const pathAfterLogin = (user, stored) => {
  const next = typeof stored === 'string' && stored.startsWith('/') && !stored.startsWith('//') ? stored : '';
  if (user?.role === 'ADMIN' && (!next || next === '/')) return '/admin';
  return next || '/';
};
