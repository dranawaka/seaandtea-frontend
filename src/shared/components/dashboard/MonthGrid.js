import React from 'react';

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

export function MonthGrid({ year, month, days, onSelect }) {
  const count = daysInMonth(year, month);
  const cells = [];
  for (let day = 1; day <= count; day += 1) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const info = days?.[key] || { bookings: 0, pending: 0 };
    cells.push(
      <button
        key={key}
        type="button"
        onClick={() => onSelect?.(key)}
        className="min-h-[44px] rounded border border-gray-200 p-2 text-left text-sm focus:outline focus:outline-2 focus:outline-primary-900"
      >
        <span className="sr-only">{day} {monthName(month)}, {info.bookings} bookings, {info.pending} pending</span>
        <span aria-hidden="true" className="block font-semibold text-gray-900">{day}</span>
        <span aria-hidden="true" className="block text-xs text-gray-700">{info.bookings} booked</span>
      </button>
    );
  }
  return <div className="hidden gap-2 md:grid md:grid-cols-7">{cells}</div>;
}

export function AgendaList({ items, empty }) {
  if (!items?.length) {
    return <p className="text-gray-800">{empty}</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id || item.label} className="rounded border border-gray-200 bg-white p-3 text-gray-900">
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function monthName(month) {
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month];
}
