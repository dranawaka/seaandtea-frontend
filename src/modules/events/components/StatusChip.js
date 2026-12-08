import React from 'react';
import { Check, Clock, X } from 'lucide-react';

const TONES = {
  green: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100',
  amber: 'bg-amber-100 text-amber-950 dark:bg-amber-900 dark:text-amber-50',
  red: 'bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100',
  grey: 'bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-gray-100'
};

const ICONS = { green: Check, amber: Clock, red: X, grey: Clock };

const StatusChip = ({ label, tone = 'grey' }) => {
  const Icon = ICONS[tone] || Clock;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone] || TONES.grey}`}>
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
    </span>
  );
};

export default StatusChip;
