const HOST = 'https://www.seaandtea.com';

const STATUS = {
  CONFIRMED: 'https://schema.org/EventScheduled',
  RESCHEDULED: 'https://schema.org/EventRescheduled',
  CANCELLED: 'https://schema.org/EventCancelled'
};

function compact(value) {
  if (!value || typeof value !== 'object') return value;
  const next = Array.isArray(value) ? [] : {};
  Object.keys(value).forEach((key) => {
    const item = value[key];
    if (item === undefined || item === null || item === '') return;
    next[key] = compact(item);
  });
  return next;
}

function https(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value : undefined;
}

function stamp(date, time) {
  if (!date) return undefined;
  if (!time) return date;
  const clock = String(time).slice(0, 5);
  return `${date}T${clock}:00+05:30`;
}

function location(event) {
  if (event.islandWide) {
    return {
      '@type': 'Place',
      name: 'Sri Lanka',
      address: { '@type': 'PostalAddress', addressCountry: 'LK' }
    };
  }
  const place = {
    '@type': 'Place',
    name: event.venueName || (event.destination && event.destination.name) || 'Sri Lanka',
    address: {
      '@type': 'PostalAddress',
      streetAddress: event.venueAddress || undefined,
      addressLocality: event.destination && event.destination.name,
      addressCountry: 'LK'
    }
  };
  if (event.latitude != null && event.longitude != null) {
    place.geo = { '@type': 'GeoCoordinates', latitude: event.latitude, longitude: event.longitude };
  }
  return place;
}

function offers(event, occurrence) {
  const url = https(occurrence && occurrence.ticketUrl) || https(event.organizerUrl) || https(event.officialUrl);
  const priced = event.priceFrom != null && event.priceFrom !== '';
  if (event.free === true) {
    return {
      '@type': 'Offer',
      url,
      price: 0,
      priceCurrency: event.priceCurrency || 'LKR',
      availability: 'https://schema.org/InStock'
    };
  }
  if (!url && !priced) return undefined;
  return {
    '@type': 'Offer',
    url,
    price: priced ? Number(event.priceFrom) : undefined,
    priceCurrency: priced ? event.priceCurrency : undefined,
    availability: 'https://schema.org/InStock'
  };
}

function buildEventJsonLd(event, occurrence) {
  if (!event || !occurrence || !occurrence.startDate) return null;
  if (!STATUS[occurrence.dateStatus]) return null;
  const images = [event.heroImageUrl].concat((event.gallery || []).map((item) => item.url)).filter(Boolean);
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.name,
    startDate: stamp(occurrence.startDate, occurrence.startTime),
    endDate: stamp(occurrence.endDate || occurrence.startDate, occurrence.endTime || (occurrence.startTime ? occurrence.startTime : undefined)),
    eventStatus: STATUS[occurrence.dateStatus],
    previousStartDate: occurrence.dateStatus === 'RESCHEDULED' ? occurrence.previousStartDate : undefined,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: location(event),
    image: images.length ? images : undefined,
    description: event.description || event.summary,
    url: `${HOST}/events/${event.slug}`,
    organizer: event.organizerName ? {
      '@type': 'Organization',
      name: event.organizerName,
      url: https(event.organizerUrl)
    } : undefined,
    offers: offers(event, occurrence),
    isAccessibleForFree: event.free === true ? true : undefined
  });
}

function buildBreadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

function buildItemListJsonLd(events) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: (events || []).slice(0, 12).map((event, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: event.name,
      url: `${HOST}/events/${event.slug}`
    }))
  };
}

function escapeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/&/g, '\\u0026');
}

module.exports = {
  HOST,
  buildEventJsonLd,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  escapeJsonLd
};
