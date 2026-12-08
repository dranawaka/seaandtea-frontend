const { pickOccurrence, formatEventRange, formatSriLankaTime, monthName, usualMonths } = require('./dates');
const { statusView } = require('./eventStatus');
const { priceModel } = require('./price');
const { pretty } = require('../../thingstodo/utils/labels');

function listingOccurrence(event) {
  if (event && event.nextOccurrence) return event.nextOccurrence;
  return pickOccurrence(event);
}

function badgeFor(event, occurrence, dated) {
  if (dated) {
    const [year, month, day] = occurrence.startDate.split('-');
    return {
      month: monthName(Number(month)).slice(0, 3).toUpperCase(),
      day: String(Number(day)),
      year
    };
  }
  if (event && event.typicalStartMonth) {
    return {
      month: 'USUAL',
      day: monthName(event.typicalStartMonth).slice(0, 3),
      year: ''
    };
  }
  return { month: 'DATE', day: 'TBC', year: '' };
}

function placeLine(event) {
  if (event && event.islandWide) return 'Island-wide';
  const place = [event && event.venueName, event && event.destination && event.destination.name].filter(Boolean).join(', ');
  return place || 'Sri Lanka';
}

function priceLabel(price) {
  if (price.kind === 'free') return 'Free';
  if (price.kind === 'from') return price.band;
  if (price.kind === 'ticketed') return 'Ticketed';
  return 'Price not published';
}

function eventCardFacts(event) {
  const occurrence = listingOccurrence(event);
  const view = statusView(event, occurrence);
  const price = priceModel(event);
  const dated = Boolean(view.showDate && occurrence && occurrence.startDate);
  const time = dated && typeof occurrence.startTime === 'string' && occurrence.startTime
    ? formatSriLankaTime(occurrence.startTime)
    : '';
  return {
    occurrence,
    view,
    price,
    badge: badgeFor(event, occurrence, dated),
    when: dated ? formatEventRange(occurrence.startDate, occurrence.endDate) : usualMonths(event || {}),
    time,
    place: placeLine(event),
    category: pretty(event && event.type),
    priceLabel: priceLabel(price)
  };
}

module.exports = { eventCardFacts, listingOccurrence };
