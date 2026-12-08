function formatAmount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return new Intl.NumberFormat('en-LK', { maximumFractionDigits: 2 }).format(number);
}

function priceModel(event) {
  const note = event && event.priceNote ? event.priceNote : '';
  if (!event || event.free == null) {
    return { kind: 'unknown', band: 'Price not published', detail: note, ticketed: false };
  }
  if (event.free === true) {
    return { kind: 'free', band: 'Free', detail: note, ticketed: false };
  }
  if (event.priceFrom != null && event.priceFrom !== '') {
    const currency = event.priceCurrency || '';
    return {
      kind: 'from',
      band: `From ${currency} ${formatAmount(event.priceFrom)}`.replace(/\s+/g, ' ').trim(),
      detail: 'Prices set by the organiser',
      note,
      ticketed: true
    };
  }
  return { kind: 'ticketed', band: 'Ticketed — see the organiser', detail: note, ticketed: true };
}

function httpsUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value : '';
}

function ticketLink(event, occurrence) {
  const ticket = httpsUrl(occurrence && occurrence.ticketUrl);
  if (ticket) {
    return { href: ticket, label: 'Tickets from the organiser ↗', external: true };
  }
  const site = httpsUrl(event && (event.organizerUrl || event.officialUrl));
  if (site) {
    return { href: site, label: "Visit the organiser's website ↗", external: true };
  }
  return null;
}

module.exports = { priceModel, ticketLink, httpsUrl };
