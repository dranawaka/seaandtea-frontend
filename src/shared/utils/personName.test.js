import { joinFullName, splitFullName } from './personName';

test('keeps a long name together for display', () => {
  const parts = splitFullName('S.M.D.Joseph Rohan Appuhamy');
  expect(parts).toEqual({ firstName: 'S.M.D.Joseph Rohan', lastName: 'Appuhamy' });
  expect(joinFullName(parts.firstName, parts.lastName)).toBe('S.M.D.Joseph Rohan Appuhamy');
});

test('does not double a single name', () => {
  const parts = splitFullName('Kamal');
  expect(joinFullName(parts.firstName, parts.lastName)).toBe('Kamal');
});
