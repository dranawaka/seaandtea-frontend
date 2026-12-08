import React from 'react';
import { Link } from 'react-router-dom';

const TYPE_CLASS = {
  RELIGIOUS_FESTIVAL: 'bg-primary-800 text-white',
  CULTURAL: 'bg-accent-500 text-ink',
  LITERARY: 'bg-sky-800 text-white',
  MUSIC: 'bg-fuchsia-800 text-white',
  SPORT: 'bg-emerald-800 text-white',
  FOOD: 'bg-orange-800 text-white',
  SEASONAL: 'bg-teal-800 text-white',
  OTHER: 'bg-gray-700 text-white'
};

function monthMatrix(year, month) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const start = first.getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < start; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function onDay(item, year, month, day) {
  if (!item.startDate) return false;
  const current = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const end = item.endDate || item.startDate;
  return item.startDate <= current && current <= end;
}

const EventMonthGrid = ({ month, items, onMonth }) => {
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const cells = monthMatrix(year, monthNumber);
  const label = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
  const shift = (delta) => {
    const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    onMonth(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`);
  };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn-outline min-h-[44px]" onClick={() => shift(-1)}>Previous</button>
        <h2 className="font-display text-2xl">{label}</h2>
        <button type="button" className="btn-outline min-h-[44px]" onClick={() => shift(1)}>Next</button>
      </div>
      <ul className="mb-3 flex flex-wrap gap-2 text-xs" aria-label="Event types">
        {Object.keys(TYPE_CLASS).map((type) => <li key={type}><span className={`rounded px-2 py-1 ${TYPE_CLASS[type]}`}>{type.replace(/_/g, ' ')}</span></li>)}
      </ul>
      <div className="hidden md:block">
        <table className="w-full border-collapse text-sm" aria-label={`${label} calendar`}>
          <thead>
            <tr>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <th key={day} className="p-2 text-left">{day}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: cells.length / 7 }, (_, week) => (
              <tr key={week}>
                {cells.slice(week * 7, week * 7 + 7).map((day, index) => {
                  const matches = day ? items.filter((item) => onDay(item, year, monthNumber, day)) : [];
                  const iso = day ? `${year}-${String(monthNumber).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
                  return (
                    <td key={iso || index} className="h-24 border border-gray-200 align-top p-1 dark:border-gray-700" aria-label={day ? `${iso}, ${matches.length} events` : undefined}>
                      {day && <span className="text-xs font-semibold">{day}</span>}
                      {matches.slice(0, 3).map((item) => (
                        <Link key={`${item.slug}-${item.startDate}`} to={`/events/${item.slug}`} className={`mt-1 block truncate rounded px-1 text-xs ${item.dateStatus === 'EXPECTED' ? 'border border-dashed border-amber-700' : ''} ${TYPE_CLASS[item.type] || TYPE_CLASS.OTHER}`}>{item.name}</Link>
                      ))}
                      {matches.length > 3 && <span className="text-xs">+{matches.length - 3} more</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden">
        {items.length === 0 && <p>No dates this month.</p>}
        {items.map((item) => (
          <p key={`${item.slug}-${item.startDate}`} className="border-b py-2">
            <span className="text-sm text-gray-700">{item.startDate}</span>{' '}
            <Link className="font-semibold underline" to={`/events/${item.slug}`}>{item.name}</Link>
          </p>
        ))}
      </div>
    </div>
  );
};

export default EventMonthGrid;
