import { ARRANGED_LABEL } from './policy';

export function statusLabel(booking) {
  if (!booking) return '';
  const status = booking.bookingStatus || booking.status;
  const arranged = booking.arrangedState;
  if (status === 'DECLINED' || status === 'CANCELLED') return 'Not proceeding';
  if (status === 'COMPLETED') return 'Completed';
  if (status === 'CONFIRMED' && arranged === 'CONFIRMED_BY_BOTH') return ARRANGED_LABEL;
  if (status === 'CONFIRMED' && arranged === 'PROPOSED_BY_PROVIDER') return 'Waiting for your confirmation';
  if (arranged === 'PROPOSED_BY_TRAVELLER') return 'Waiting for the guide to confirm';
  if (arranged === 'DISPUTED') return 'Disputed';
  if (status === 'REPLIED') return 'In conversation';
  if (status === 'PENDING') return 'Waiting for a reply';
  return status || '';
}
