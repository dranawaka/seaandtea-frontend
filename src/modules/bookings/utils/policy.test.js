import { contactFlags, EMAIL_FLAG, LINK_FLAG, PHONE, SCAM_WORD, HANDLE_FLAG } from './contactDetect';
import { statusLabel } from './bookingStatus';
import { ARRANGED_LABEL, DISCLAIMER, HOW_STEPS } from './policy';

test('flags contact details and ignores safe text', () => {
  expect(contactFlags('0771234567')).toContain(PHONE);
  expect(contactFlags('name@example.test')).toContain(EMAIL_FLAG);
  expect(contactFlags('https://example.test')).toContain(LINK_FLAG);
  expect(contactFlags('ping @somehandle')).toContain(HANDLE_FLAG);
  expect(contactFlags('send it by western union')).toContain(SCAM_WORD);
  expect(contactFlags('SAT-7K3M9Q')).not.toContain(PHONE);
  expect(contactFlags('14 Jan 2027')).not.toContain(PHONE);
  expect(contactFlags('USD 85')).not.toContain(PHONE);
  expect(contactFlags('UL 504')).not.toContain(PHONE);
});

test('status copy uses Arranged and not proceeding', () => {
  expect(statusLabel({ status: 'CONFIRMED', arrangedState: 'CONFIRMED_BY_BOTH' })).toBe(ARRANGED_LABEL);
  expect(statusLabel({ status: 'DECLINED' })).toBe('Not proceeding');
  expect(statusLabel({ status: 'CANCELLED' })).toBe('Not proceeding');
});

test('enquiry copy has no payment or contact links', () => {
  const copy = [DISCLAIMER, ...HOW_STEPS, ARRANGED_LABEL].join('\n');
  expect(copy).not.toMatch(/book now|pay now|checkout/i);
  expect(copy).not.toMatch(/tel:|mailto:|wa\.me/i);
});
