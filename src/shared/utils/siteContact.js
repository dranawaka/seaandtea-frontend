export function telHref(phone) {
  const compact = String(phone || '').replace(/[^\d+]/g, '');
  return compact ? `tel:${compact}` : '';
}

export function publishedContact(data) {
  const emails = Array.isArray(data?.emails)
    ? data.emails.map((value) => String(value || '').trim()).filter(Boolean)
    : [];
  const phones = Array.isArray(data?.phones)
    ? data.phones.map((value) => String(value || '').trim()).filter(Boolean)
    : [];
  const address = typeof data?.address === 'string' ? data.address.trim() : '';
  return { emails, phones, address };
}
