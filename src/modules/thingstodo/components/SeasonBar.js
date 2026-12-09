import React from 'react';
import { currentMonthColombo, describeSeason, monthLetter, monthName } from '../utils/season';

const SeasonBar = ({ seasonMonths = [], peakMonths = [], yearRound = false, month, variant = 'blocks' }) => {
  const current = month || currentMonthColombo();
  const label = describeSeason(seasonMonths, peakMonths, yearRound);
  const inSeason = new Set(yearRound ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : seasonMonths.map(Number));
  const peak = new Set((peakMonths || []).map(Number));
  const strip = variant === 'strip';

  return (
    <div role="img" aria-label={label} className="flex gap-0.5">
      {Array.from({ length: 12 }, (_, index) => {
        const value = index + 1;
        const isPeak = peak.has(value);
        const active = inSeason.has(value);
        const tone = strip
          ? (isPeak
            ? 'bg-amber-700 text-white'
            : active
              ? 'bg-amber-600 text-white'
              : 'bg-gray-100 text-gray-500')
          : (isPeak
            ? 'bg-accent-500 text-white'
            : active
              ? 'bg-primary-600 text-white'
              : 'bg-gray-200 text-gray-800');
        return (
          <span
            key={value}
            data-month={value}
            data-peak={isPeak ? 'true' : 'false'}
            data-current={value === current ? 'true' : 'false'}
            title={monthName(value)}
            className={`relative flex flex-1 items-center justify-center font-semibold ${
              strip ? 'h-6 rounded text-[10px]' : 'h-7 rounded-sm text-[10px]'
            } ${tone} ${value === current ? 'ring-2 ring-gray-900' : ''}`}
          >
            <span className={strip ? undefined : 'hidden md:inline'}>{monthLetter(value)}</span>
            {!strip && isPeak && <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />}
          </span>
        );
      })}
    </div>
  );
};

export default SeasonBar;
