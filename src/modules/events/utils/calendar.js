const encoder = new TextEncoder();

function pad(value) {
  return String(value).padStart(2, '0');
}

function compact(iso) {
  return String(iso).slice(0, 10).replace(/-/g, '');
}

function plusOneDay(iso) {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + 1));
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function toUtcStamp(date, time) {
  const [year, month, day] = String(date).slice(0, 10).split('-').map(Number);
  const [hour, minute, second = 0] = String(time).split(':').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second) - (5 * 60 + 30) * 60 * 1000);
  return `${utc.getUTCFullYear()}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}${pad(utc.getUTCSeconds())}Z`;
}

function escapeText(value) {
  return String(value == null ? '' : value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\n|\r/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function fold(line) {
  const bytes = encoder.encode(line);
  if (bytes.length <= 75) return line;
  let result = '';
  let index = 0;
  let first = true;
  while (index < bytes.length) {
    const room = first ? 75 : 74;
    let end = Math.min(index + room, bytes.length);
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
    const chunk = new TextDecoder().decode(bytes.slice(index, end));
    result += first ? chunk : `\r\n ${chunk}`;
    first = false;
    index = end;
  }
  return result;
}

function stampNow(now) {
  const date = now || new Date();
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function buildGoogleCalendarUrl(input) {
  const timed = Boolean(input.startTime);
  const endDate = input.endDate || input.startDate;
  const dates = timed
    ? `${toUtcStamp(input.startDate, input.startTime)}/${toUtcStamp(endDate, input.endTime || input.startTime)}`
    : `${compact(input.startDate)}/${plusOneDay(endDate)}`;
  const params = new URLSearchParams();
  params.set('action', 'TEMPLATE');
  params.set('text', input.title || 'Event');
  params.set('dates', dates);
  if (input.details) params.set('details', input.details);
  if (input.location) params.set('location', input.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildIcs(input) {
  const timed = Boolean(input.startTime);
  const endDate = input.endDate || input.startDate;
  const startLine = timed
    ? `DTSTART:${toUtcStamp(input.startDate, input.startTime)}`
    : `DTSTART;VALUE=DATE:${compact(input.startDate)}`;
  const endLine = timed
    ? `DTEND:${toUtcStamp(endDate, input.endTime || input.startTime)}`
    : `DTEND;VALUE=DATE:${plusOneDay(endDate)}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SeaAndTea//Events//EN',
    'BEGIN:VEVENT',
    `UID:${input.occurrenceId}@seaandtea.com`,
    `DTSTAMP:${stampNow(input.now)}`,
    startLine,
    endLine,
    `SUMMARY:${escapeText(input.title || 'Event')}`,
    `DESCRIPTION:${escapeText(input.details || '')}`,
    `LOCATION:${escapeText(input.location || '')}`,
    `URL:${escapeText(input.url || '')}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

module.exports = { buildGoogleCalendarUrl, buildIcs, escapeText, plusOneDay };
