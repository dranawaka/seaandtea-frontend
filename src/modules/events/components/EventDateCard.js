import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatEventRange, formatSriLankaTime, occurrenceFinished, usualMonths, viewerTimeLine } from '../utils/dates';
import { statusView } from '../utils/eventStatus';
import StatusChip from './StatusChip';

const EventDateCard = ({ event, occurrence }) => {
  const [params, setParams] = useSearchParams();
  const view = statusView(event, occurrence);
  const years = (event.occurrences || []).map((item) => item.year).filter(Boolean);
  return (
    <section className="card-modern p-5" aria-labelledby="event-when">
      <h2 id="event-when" className="text-xs font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300">Date & time</h2>
      {years.length > 1 && (
        <label className="mt-3 block text-sm text-gray-900 dark:text-gray-100">Year
          <select className="input-field mt-1" value={params.get('year') || occurrence?.year || ''} onChange={(change) => {
            const next = new URLSearchParams(params);
            next.set('year', change.target.value);
            setParams(next);
          }}>
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
      )}
      <p className="mt-3 font-semibold text-gray-900 dark:text-gray-100">
        {view.showDate ? formatEventRange(occurrence.startDate, occurrence.endDate) : usualMonths(event)}
      </p>
      {occurrence?.startTime && <p className="text-sm text-gray-800 dark:text-gray-200">{formatSriLankaTime(occurrence.startTime)}{occurrence.endTime ? ` – ${formatSriLankaTime(occurrence.endTime)}` : ''}</p>}
      {occurrence?.startTime && <p className="text-sm text-gray-700 dark:text-gray-300">{viewerTimeLine(occurrence.startDate, occurrence.startTime)}</p>}
      {occurrence?.timeNote && <p className="text-sm">{occurrence.timeNote}</p>}
      <div className="mt-2"><StatusChip label={view.chip} tone={view.tone} /></div>
      {occurrenceFinished(occurrence) && <p className="mt-2 text-sm">This year's event has finished. {usualMonths(event)}.</p>}
      <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">Times are shown in Sri Lanka time (UTC+5:30, no daylight saving).</p>
    </section>
  );
};

export default EventDateCard;
