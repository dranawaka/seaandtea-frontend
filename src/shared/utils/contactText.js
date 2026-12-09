export const CONTACT_LIMITS = {
  name: 120,
  email: 254,
  subject: 200,
  message: 4000
};

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/;
const LINE_BREAK = /[\r\n]/;
const BIDI = /[\u202A-\u202E\u2066-\u2069]/;
const DANGEROUS = /<[\s\u0000]*\/?[\s\u0000]*[a-z!?]|javascript\s*:|vbscript\s*:|data\s*:\s*(?:text|image|application)\/|\bon[a-z]{3,}\s*=|&lt;[\s\u0000]*\/?[\s\u0000]*[a-z!?]|%3c|&#x0*3c|&#0*60|expression\s*\(/i;

const codePoint = (code) => {
  if (!Number.isInteger(code) || code < 0 || code > 0x10FFFF || (code >= 0xD800 && code <= 0xDFFF)) return '';
  return String.fromCodePoint(code);
};

const fold = (value) => value
  .normalize('NFKC')
  .replace(/[\u200B-\u200D\uFEFF]/g, '')
  .replace(/&#x([0-9a-f]{1,6});?/gi, (_, hex) => codePoint(parseInt(hex, 16)))
  .replace(/&#([0-9]{1,7});?/g, (_, dec) => codePoint(parseInt(dec, 10)))
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&amp;/gi, '&')
  .replace(/%([0-9a-f]{2})/gi, (_, hex) => codePoint(parseInt(hex, 16)));

export const containsUnsafeMarkup = (value) => {
  const text = String(value ?? '');
  const folded = fold(text);
  return CONTROL.test(text)
    || CONTROL.test(folded)
    || BIDI.test(text)
    || BIDI.test(folded)
    || DANGEROUS.test(text)
    || DANGEROUS.test(folded);
};

export const isSafeEmail = (value) => EMAIL.test(String(value ?? '').trim());

const blocked = (label) => `${label} cannot include scripts, code, or unexpected characters.`;

const checkLine = (value, label, max) => {
  const text = String(value ?? '').trim();
  if (!text) return `${label} is required.`;
  if (text.length > max) return `${label} cannot exceed ${max} characters.`;
  if (LINE_BREAK.test(text) || containsUnsafeMarkup(text)) return blocked(label);
  return '';
};

export const validateContactFields = ({ name, email, subject, message }) => {
  const errors = {};
  const nameError = checkLine(name, 'Name', CONTACT_LIMITS.name);
  const subjectError = checkLine(subject, 'Subject', CONTACT_LIMITS.subject);
  const messageText = String(message ?? '').trim().replace(/\r\n?/g, '\n');
  let messageError = '';
  if (!messageText) messageError = 'Message is required.';
  else if (messageText.length > CONTACT_LIMITS.message) messageError = `Message cannot exceed ${CONTACT_LIMITS.message} characters.`;
  else if (containsUnsafeMarkup(messageText)) messageError = blocked('Message');

  const emailText = String(email ?? '').trim();
  let emailError = '';
  if (!emailText) emailError = 'Email is required.';
  else if (emailText.length > CONTACT_LIMITS.email || LINE_BREAK.test(emailText) || !isSafeEmail(emailText) || containsUnsafeMarkup(emailText)) {
    emailError = 'Enter a valid email address.';
  }

  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (subjectError) errors.subject = subjectError;
  if (messageError) errors.message = messageError;
  return errors;
};
