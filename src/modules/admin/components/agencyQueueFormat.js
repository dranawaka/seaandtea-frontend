export const REGIONS = ['South Coast', 'Hill Country', 'Cultural Triangle', 'West Coast', 'East Coast', 'North'];

export const SPECIALTIES = [
  'Tea Estates & Trekking',
  'Surfing & Marine',
  'Cultural & Wildlife',
  'Culinary & Heritage',
  'Transfers'
];

export const REASONS = [
  { code: 'EXPIRED_SLTDA', label: 'Expired SLTDA License' },
  { code: 'UNVERIFIABLE_REGISTRATION', label: 'Unverifiable Business Registration' },
  { code: 'SAFETY_POLICY', label: 'Safety/Policy Violation' },
  { code: 'DUPLICATE_ACCOUNT', label: 'Duplicate Account' },
  { code: 'OTHER', label: 'Other' }
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function relativeTime(value) {
  if (!value) return '';
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return '';
  const minutes = Math.round((Date.now() - then.getTime()) / 60000);
  if (Math.abs(minutes) < 60) return minutes <= 1 ? 'just now' : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} mo${months === 1 ? '' : 's'} ago`;
  const years = Math.round(months / 12);
  return `${years} year${years === 1 ? '' : 's'} ago`;
}

export function formatDay(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  if (!year || !month || !day) return '';
  return `${Number(day)} ${MONTHS[Number(month) - 1] || ''} ${year}`;
}

function cell(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function downloadAgencyCsv(rows) {
  const header = ['Agency', 'Region', 'Specialty', 'Contact', 'Email', 'Phone', 'SLTDA', 'Compliance', 'Guides', 'Tours', 'Rating', 'Status'];
  const lines = [header.join(',')];
  rows.forEach((agency) => {
    lines.push([
      agency.name,
      agency.region,
      agency.specialty,
      agency.contactName,
      agency.contactEmail,
      agency.contactPhone,
      agency.sltdaNumber,
      `${agency.complianceVerified}/${agency.complianceTotal}`,
      agency.guideCount,
      agency.tourCount,
      agency.rating ?? '',
      agency.status
    ].map(cell).join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'agencies.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
