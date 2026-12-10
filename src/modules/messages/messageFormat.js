export function parseDate(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = value;
    return new Date(year, month - 1, day, hour, minute, second);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function sameDay(left, right) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

export function formatClock(value) {
  const date = parseDate(value);
  if (!date) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatListTime(value) {
  const date = parseDate(value);
  if (!date) return '';
  const now = new Date();
  if (sameDay(date, now)) return formatClock(date);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function dayKey(value) {
  const date = parseDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function dayLabel(value) {
  const date = parseDate(value);
  if (!date) return '';
  const now = new Date();
  const long = date.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  if (sameDay(date, now)) return `Today — ${long}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return `Yesterday — ${long}`;
  return long;
}

export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part.charAt(0).toUpperCase()).join('');
  return letters || '?';
}

export function matchesInboxFilter(thread, filter, userId) {
  if (!filter || filter === 'all') return true;
  if (filter === 'unassigned') return thread.assignedUserId == null;
  if (filter === 'mine') return userId != null && Number(thread.assignedUserId) === Number(userId);
  if (filter === 'needsReply') return Boolean(thread.staff) && thread.bookingStatus === 'PENDING';
  return true;
}

export function matchesSearch(thread, query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  return [thread.counterpartName, thread.counterpartOrg, thread.preview, thread.tourTitle, thread.reference]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

export function partyLabel(thread) {
  if (!thread) return '';
  const adults = Number(thread.adults || 0);
  const children = Number(thread.children || 0);
  const parts = [];
  if (adults) parts.push(`${adults} Adult${adults === 1 ? '' : 's'}`);
  if (children) parts.push(`${children} ${children === 1 ? 'Child' : 'Children'}`);
  if (parts.length) return parts.join(', ');
  const size = Number(thread.partySize || 0);
  if (size) return `${size} traveler${size === 1 ? '' : 's'}`;
  return '';
}

export function tripWhen(thread) {
  if (!thread) return '';
  const start = parseDate(thread.bookingDate);
  if (!start) return '';
  const days = Number(thread.durationDays || 0);
  const end = days > 1
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + days - 1)
    : null;
  const monthDay = { month: 'short', day: 'numeric' };
  if (end) {
    const startText = start.getFullYear() === end.getFullYear()
      ? start.toLocaleDateString([], monthDay)
      : start.toLocaleDateString([], { ...monthDay, year: 'numeric' });
    const endText = end.toLocaleDateString([], { ...monthDay, year: 'numeric' });
    return `${startText} – ${endText} (${days} Day${days === 1 ? '' : 's'})`;
  }
  const hours = Number(thread.durationHours || 0);
  const duration = hours && hours < 24 ? ` · ${hours} hour${hours === 1 ? '' : 's'}` : '';
  return `${start.toLocaleDateString([], { ...monthDay, year: 'numeric' })}${duration}`;
}

export function statusTone(label) {
  const text = String(label || '').toLowerCase();
  if (text.includes('arranged') || text.includes('completed')) return 'bg-emerald-50 text-emerald-800';
  if (text.includes('not proceeding') || text.includes('disputed')) return 'bg-gray-100 text-gray-600';
  if (text.includes('waiting')) return 'bg-amber-50 text-amber-900';
  return 'bg-primary-50 text-primary-800';
}

export function parsePayload(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function counterpartLine(thread) {
  if (!thread) return '';
  return [thread.counterpartOrg, thread.counterpartRole].filter(Boolean).join(' · ');
}
