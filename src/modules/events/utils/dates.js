const COLOMBO = 'Asia/Colombo';

function parts(iso) {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  return { year, month, day };
}

function colomboDate(iso) {
  const { year, month, day } = parts(iso);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function colomboDateTime(iso, time) {
  const { year, month, day } = parts(iso);
  const [hour, minute, second = 0] = String(time).split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - (5 * 60 + 30) * 60 * 1000);
}

function monthName(month) {
  if (!month) return '';
  return new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, Number(month) - 1, 1)));
}

function usualMonths(event) {
  const start = monthName(event && event.typicalStartMonth);
  const end = monthName(event && event.typicalEndMonth);
  if (!start) return 'Usually announced later';
  if (!end || start === end) return `Usually ${start}`;
  return `Usually ${start} to ${end}`;
}

function formatEventDate(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: COLOMBO
  }).format(colomboDate(iso));
}

function formatEventRange(start, end) {
  if (!start) return '';
  if (!end || end === start) return formatEventDate(start);
  return `${formatEventDate(start)} – ${formatEventDate(end)}`;
}

function formatSriLankaTime(time) {
  if (!time) return '';
  const label = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: COLOMBO
  }).format(colomboDateTime('2026-01-15', time));
  return `${label.replace(/\s?(am|pm)/i, (match) => match.toUpperCase())} Sri Lanka time`;
}

function viewerZone(explicit) {
  return explicit || Intl.DateTimeFormat().resolvedOptions().timeZone || COLOMBO;
}

function zoneOffsetLabel(zone, instant) {
  const part = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    timeZoneName: 'shortOffset',
    hour: '2-digit'
  }).formatToParts(instant).find((item) => item.type === 'timeZoneName');
  return part ? part.value : zone;
}

function viewerTimeLine(date, time, zone) {
  if (!date || !time) return '';
  const viewer = viewerZone(zone);
  const instant = colomboDateTime(date, time);
  if (zoneOffsetLabel(viewer, instant) === zoneOffsetLabel(COLOMBO, instant)) return '';
  const label = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: viewer
  }).format(instant).replace(/\s?(am|pm)/i, (match) => match.toUpperCase());
  const city = viewer.split('/').pop().replace(/_/g, ' ');
  return `${label} your time (${city})`;
}

function addDays(iso, days) {
  const { year, month, day } = parts(iso);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function pickOccurrence(event, year) {
  const rows = (event && event.occurrences) || [];
  if (year) {
    const match = rows.find((row) => String(row.year) === String(year));
    if (match) return match;
  }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: COLOMBO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const upcoming = rows
    .filter((row) => row.startDate && row.startDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (upcoming.length) return upcoming[0];
  return rows.slice().sort((a, b) => (b.year || 0) - (a.year || 0))[0] || null;
}

function occurrenceFinished(occurrence) {
  if (!occurrence || !occurrence.startDate) return false;
  const end = occurrence.endDate || occurrence.startDate;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: COLOMBO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return end < today;
}

module.exports = {
  COLOMBO_ZONE: COLOMBO,
  monthName,
  usualMonths,
  formatEventDate,
  formatEventRange,
  formatSriLankaTime,
  viewerZone,
  viewerTimeLine,
  addDays,
  pickOccurrence,
  occurrenceFinished
};
