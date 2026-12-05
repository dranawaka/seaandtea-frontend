import { formatLkr, formatUsd } from '../data/destinations';

export function formatMoney(amount, currency = 'USD') {
  const value = Number(amount || 0);
  if (currency === 'LKR') return formatLkr(value);
  return formatUsd(value);
}

export function bpsToPercent(bps) {
  if (bps == null || Number.isNaN(Number(bps))) return '';
  return `${(Number(bps) / 100).toFixed(2)}%`;
}
