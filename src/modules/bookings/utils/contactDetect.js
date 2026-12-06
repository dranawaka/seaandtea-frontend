const REFERENCE = /\bSAT-[A-Z0-9]{6}\b/gi;
const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/g;
const WRITTEN_DATE = /\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b/gi;
const MONEY = /(?:usd|lkr|eur|gbp|rs\.?|\$)\s*\d{1,6}(?:[.,]\d{1,2})?|\d{1,6}(?:[.,]\d{1,2})?\s*(?:usd|lkr|eur|gbp)/gi;
const FLIGHT = /\b[A-Z]{2}\s?\d{2,4}\b/g;
const EMAIL = /[a-z0-9._%+-]+\s*(?:@|\(\s*at\s*\)|\bat\b)\s*[a-z0-9.-]+\s*(?:\.|\(\s*dot\s*\)|\bdot\b)\s*[a-z]{2,}/i;
const LINK = /(https?:\/\/\S+|www\.\S+|\bwa\.me\/\S+|\bt\.me\/\S+|\b[a-z0-9-]+\.(?:com|lk|net|org|io)\b)/i;
const HANDLE = /(?<![\w.])@[a-z0-9_]{3,}\b|\b(?:whatsapp|viber|telegram|instagram)\b/i;
const SCAM = /western union|gift card|\bcrypto\b|pay to my personal|bank transfer now/i;
const PHONE_RUN = /(?<![A-Za-z])\+?\d[\d\s().-]{5,}\d/g;

export const PHONE = 'PHONE';
export const EMAIL_FLAG = 'EMAIL';
export const LINK_FLAG = 'LINK';
export const HANDLE_FLAG = 'HANDLE';
export const SCAM_WORD = 'SCAM_WORD';

export function contactFlags(raw) {
  if (!raw || !raw.trim()) return [];
  let text = raw.replace(REFERENCE, ' ');
  const found = [];
  if (SCAM.test(text)) found.push(SCAM_WORD);
  if (EMAIL.test(text)) found.push(EMAIL_FLAG);
  if (LINK.test(text)) found.push(LINK_FLAG);
  if (HANDLE.test(text)) found.push(HANDLE_FLAG);
  text = text.replace(ISO_DATE, ' ').replace(WRITTEN_DATE, ' ').replace(MONEY, ' ').replace(FLIGHT, ' ');
  if (hasPhone(text)) found.push(PHONE);
  return found;
}

function hasPhone(text) {
  const runs = text.match(PHONE_RUN) || [];
  return runs.some((run) => (run.match(/\d/g) || []).length >= 7);
}
