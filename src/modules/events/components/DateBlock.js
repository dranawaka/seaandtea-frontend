import React from 'react';
import { monthName } from '../utils/dates';

const DateBlock = ({ occurrence, event }) => {
  if (occurrence && occurrence.startDate) {
    const [, month, day] = occurrence.startDate.split('-');
    return (
      <div className="flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-white text-primary-900 shadow">
        <span className="text-lg font-bold leading-none">{Number(day)}</span>
        <span className="text-[11px] uppercase">{monthName(Number(month)).slice(0, 3)}</span>
      </div>
    );
  }
  const month = event && event.typicalStartMonth;
  return (
    <div className="flex h-14 w-16 items-center justify-center rounded-lg bg-white px-1 text-center text-[11px] font-semibold leading-tight text-primary-900 shadow">
      {month ? `Typically ${monthName(month).slice(0, 3)}` : 'Date TBC'}
    </div>
  );
};

export default DateBlock;
