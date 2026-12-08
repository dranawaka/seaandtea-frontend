const dates = require('../utils/dates');
const presentation = require('../utils/presentation');
const calendar = require('../utils/calendar');
const maps = require('../utils/maps');
const price = require('../utils/price');
const status = require('../utils/eventStatus');
const seo = require('../utils/seo');

test('event dates stay on the Colombo day for a New York viewer', () => {
  expect(dates.formatEventDate('2027-05-19')).toContain('19');
  expect(dates.formatEventDate('2027-05-19')).toContain('May');
  expect(dates.formatEventDate('2027-05-19')).toContain('2027');
  expect(dates.formatEventRange('2027-05-19', '2027-05-20')).toContain('19');
  expect(dates.formatEventRange('2027-05-19', '2027-05-20')).toContain('20');
  const line = dates.viewerTimeLine('2027-05-19', '18:30', 'America/New_York');
  expect(line).toMatch(/your time \(New York\)/);
  expect(dates.formatSriLankaTime('18:30')).toMatch(/PM Sri Lanka time/);
  expect(dates.viewerTimeLine('2027-05-19', '18:30', 'Asia/Colombo')).toBe('');
  expect(dates.usualMonths({ typicalStartMonth: 5, typicalEndMonth: 5 })).toBe('Usually May');
});

test('calendar export covers all-day, multi-day, timed, escaping and folding', () => {
  const single = calendar.buildIcs({
    occurrenceId: 7,
    title: 'Vesak',
    startDate: '2027-05-19',
    details: 'See https://www.seaandtea.com/events/vesak',
    location: 'Sri Lanka',
    url: 'https://www.seaandtea.com/events/vesak',
    now: new Date('2026-12-07T00:00:00Z')
  });
  expect(single).toContain('DTSTART;VALUE=DATE:20270519');
  expect(single).toContain('DTEND;VALUE=DATE:20270520');
  expect(single).toContain('UID:7@seaandtea.com');
  expect(single).toContain('\r\n');

  const multi = calendar.buildIcs({
    occurrenceId: 8,
    title: 'Hello, world; fun\\day',
    startDate: '2027-05-19',
    endDate: '2027-05-20',
    details: 'Line one\nLine two',
    now: new Date('2026-12-07T00:00:00Z')
  });
  expect(multi).toContain('DTEND;VALUE=DATE:20270521');
  expect(multi).toContain('SUMMARY:Hello\\, world\\; fun\\\\day');
  expect(multi).toContain('Line one\\nLine two'.replace('\\n', '\\n'));

  const yearEnd = calendar.buildGoogleCalendarUrl({
    title: 'New Year',
    startDate: '2026-12-31',
    endDate: '2026-12-31'
  });
  expect(yearEnd).toContain('dates=20261231%2F20270101');

  const timed = calendar.buildGoogleCalendarUrl({
    title: 'Match',
    startDate: '2027-02-01',
    startTime: '18:30',
    endTime: '22:00'
  });
  expect(timed).toContain('20270201T130000Z');
  expect(timed).toContain('20270201T163000Z');

  const long = calendar.buildIcs({
    occurrenceId: 9,
    title: 'A',
    startDate: '2027-01-01',
    details: 'word '.repeat(40),
    now: new Date('2026-12-07T00:00:00Z')
  });
  long.split('\r\n').forEach((line) => {
    expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
  });
  expect(long).toContain('\r\n ');
});

test('price states and ticket links stay outbound', () => {
  expect(price.priceModel({ free: true, priceNote: 'No tickets.' }).band).toBe('Free');
  expect(price.priceModel({ free: false, priceFrom: 5000, priceCurrency: 'LKR' }).band).toBe('From LKR 5,000');
  expect(price.priceModel({ free: false }).band).toBe('Ticketed — see the organiser');
  expect(price.priceModel({ free: null }).band).toBe('Price not published');
  expect(price.ticketLink({ organizerUrl: 'https://example.com' }, {}).label).toBe("Visit the organiser's website ↗");
  expect(price.ticketLink({}, { ticketUrl: 'https://tickets.example/go' }).label).toBe('Tickets from the organiser ↗');
  expect(price.ticketLink({}, { ticketUrl: 'http://insecure.example' })).toBeNull();
});

test('status rules gate calendar and JSON-LD', () => {
  const confirmed = status.statusView({}, { dateStatus: 'CONFIRMED', startDate: '2027-05-19' });
  expect(confirmed.allowCalendar).toBe(true);
  expect(confirmed.allowJsonLd).toBe(true);
  const expected = status.statusView({ typicalStartMonth: 7 }, { dateStatus: 'EXPECTED' });
  expect(expected.allowCalendar).toBe(false);
  expect(expected.allowJsonLd).toBe(false);
  expect(expected.usual).toBe('Usually July');
  const dated = status.statusView({}, { dateStatus: 'EXPECTED', startDate: '2027-03-03' });
  expect(dated.note).toMatch(/not yet confirmed/);
  expect(dated.allowJsonLd).toBe(false);
  expect(status.statusView({}, { dateStatus: 'CANCELLED', startDate: '2027-05-19' }).banner).toMatch(/cancelled/i);
});

test('maps avoid unofficial Google embeds', () => {
  const embed = maps.osmEmbedUrl(6.03, 80.22);
  expect(embed).toContain('openstreetmap.org/export/embed.html');
  expect(embed).toContain('marker=6.03%2C80.22');
  expect(embed).not.toContain('output=embed');
  expect(maps.directionsUrl({ mapQuery: 'Galle Fort, Sri Lanka' })).toContain('destination=Galle');
  expect(maps.directionsUrl({ lat: 6.03, lng: 80.22 })).toContain('6.03%2C80.22');
});

test('JSON-LD is valid only for confirmed, cancelled and rescheduled dates', () => {
  const event = {
    name: 'Vesak',
    slug: 'vesak',
    venueName: 'Island',
    destination: { name: 'Colombo' },
    summary: 'Lanterns',
    free: true,
    organizerName: 'Temples',
    organizerUrl: 'https://example.com'
  };
  expect(seo.buildEventJsonLd(event, { dateStatus: 'EXPECTED', startDate: '2027-05-19' })).toBeNull();
  const confirmed = seo.buildEventJsonLd(event, { dateStatus: 'CONFIRMED', startDate: '2027-05-19', endDate: '2027-05-20' });
  expect(confirmed.eventStatus).toBe('https://schema.org/EventScheduled');
  expect(confirmed.isAccessibleForFree).toBe(true);
  expect(confirmed.offers.price).toBe(0);
  expect(confirmed.url).toBe('https://www.seaandtea.com/events/vesak');
  expect(JSON.stringify(confirmed)).not.toMatch(/mailto:|tel:|"phone"|"email"/i);
  const cancelled = seo.buildEventJsonLd(event, { dateStatus: 'CANCELLED', startDate: '2027-05-19' });
  expect(cancelled.eventStatus).toBe('https://schema.org/EventCancelled');
  const moved = seo.buildEventJsonLd(
    { ...event, free: false, priceFrom: 2500, priceCurrency: 'LKR' },
    { dateStatus: 'RESCHEDULED', startDate: '2027-08-01', previousStartDate: '2027-07-20', ticketUrl: 'https://tickets.example/a' }
  );
  expect(moved.eventStatus).toBe('https://schema.org/EventRescheduled');
  expect(moved.previousStartDate).toBe('2027-07-20');
  expect(moved.offers.url).toBe('https://tickets.example/a');
  expect(moved.offers.price).toBe(2500);
  const script = seo.escapeJsonLd(confirmed);
  expect(script).not.toContain('&quot;');
  expect(JSON.parse(script).name).toBe('Vesak');
  const island = seo.buildEventJsonLd({ ...event, islandWide: true, venueName: 'Ignored' }, { dateStatus: 'CONFIRMED', startDate: '2027-05-19' });
  expect(island.location.name).toBe('Sri Lanka');
});

test('listing cards read the next occurrence when the full list is absent', () => {
  const facts = presentation.eventCardFacts({
    name: 'Vesak',
    type: 'RELIGIOUS_FESTIVAL',
    free: true,
    islandWide: true,
    nextOccurrence: { startDate: '2027-05-19', dateStatus: 'CONFIRMED', startTime: '18:30' }
  });
  expect(facts.badge).toEqual({ month: 'MAY', day: '19', year: '2027' });
  expect(facts.when).toContain('19');
  expect(facts.place).toBe('Island-wide');
  expect(facts.priceLabel).toBe('Free');
  expect(facts.view.chip).toBe('Confirmed');
  const open = presentation.eventCardFacts({ name: 'Perahera', type: 'CULTURAL', typicalStartMonth: 8, nextOccurrence: { dateStatus: 'EXPECTED' } });
  expect(open.badge.month).toBe('USUAL');
  expect(open.badge.day).toBe('Aug');
  expect(open.view.showDate).toBe(false);
});
