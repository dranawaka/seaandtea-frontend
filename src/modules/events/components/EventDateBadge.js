import React from 'react';

const EventDateBadge = ({ badge, compact = false }) => (
  <div className={`keep-light flex flex-col items-center justify-center bg-white text-center shadow ${compact ? 'min-w-[44px] rounded-lg px-2 py-1' : 'min-w-[52px] rounded-xl px-2.5 py-1.5'}`}>
    <span className="text-[10px] font-extrabold uppercase tracking-wider text-accent-700">{badge.month}</span>
    <span className={`font-display font-bold leading-none text-ink ${compact ? 'text-sm' : 'text-lg'}`}>{badge.day}</span>
    {!compact && badge.year ? <span className="mt-0.5 text-[10px] font-medium text-ink opacity-60">{badge.year}</span> : null}
  </div>
);

export default EventDateBadge;
