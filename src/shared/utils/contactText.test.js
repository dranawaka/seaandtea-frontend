import { containsUnsafeMarkup, validateContactFields } from './contactText';

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'A guide for Kandy',
  message: 'We arrive in March.'
};

test('ordinary contact text is accepted', () => {
  expect(validateContactFields(valid)).toEqual({});
});

test('script, markup, and header breaks are rejected', () => {
  expect(validateContactFields({ ...valid, message: '<script>alert(1)</script>' }).message)
    .toMatch(/cannot include scripts/i);
  expect(validateContactFields({ ...valid, name: '<img src=x onerror=alert(1)>' }).name)
    .toMatch(/cannot include scripts/i);
  expect(validateContactFields({ ...valid, subject: 'Hello\r\nBcc: attacker@example.com' }).subject)
    .toMatch(/cannot include scripts/i);
  expect(validateContactFields({ ...valid, email: 'ada@example.com\nBcc:a@b.c' }).email)
    .toMatch(/valid email/i);
  expect(containsUnsafeMarkup('encoded %3Cscript%3Ealert(1)%3C/script%3E')).toBe(true);
  expect(containsUnsafeMarkup('javascript:alert(1)')).toBe(true);
});
