const { usualMonths } = require('./dates');

const CHIPS = {
  CONFIRMED: { label: 'Confirmed', tone: 'green' },
  EXPECTED: { label: 'Expected', tone: 'amber' },
  TO_BE_ANNOUNCED: { label: 'To be announced', tone: 'grey' },
  RESCHEDULED: { label: 'Rescheduled', tone: 'amber' },
  CANCELLED: { label: 'Cancelled', tone: 'red' }
};

function statusView(event, occurrence) {
  const status = occurrence && occurrence.dateStatus;
  const chip = CHIPS[status] || CHIPS.EXPECTED;
  const hasDate = Boolean(occurrence && occurrence.startDate);
  if (status === 'CONFIRMED' && hasDate) {
    return { showDate: true, allowCalendar: true, allowJsonLd: true, chip: chip.label, tone: chip.tone };
  }
  if (status === 'RESCHEDULED' && hasDate) {
    return {
      showDate: true,
      allowCalendar: true,
      allowJsonLd: true,
      chip: chip.label,
      tone: chip.tone,
      movedFrom: occurrence.previousStartDate || ''
    };
  }
  if (status === 'CANCELLED') {
    return {
      showDate: hasDate,
      allowCalendar: false,
      allowJsonLd: hasDate,
      chip: chip.label,
      tone: chip.tone,
      banner: 'This event was cancelled'
    };
  }
  if (hasDate && (status === 'EXPECTED' || status === 'TO_BE_ANNOUNCED')) {
    return {
      showDate: true,
      allowCalendar: false,
      allowJsonLd: false,
      chip: chip.label,
      tone: chip.tone,
      note: 'Expected, not yet confirmed by the organiser',
      calendarMessage: 'Calendar links appear when the date is confirmed'
    };
  }
  return {
    showDate: false,
    allowCalendar: false,
    allowJsonLd: false,
    chip: chip.label,
    tone: status === 'TO_BE_ANNOUNCED' ? 'grey' : 'amber',
    usual: usualMonths(event),
    calendarMessage: 'Calendar links appear when the date is confirmed'
  };
}

module.exports = { statusView };
