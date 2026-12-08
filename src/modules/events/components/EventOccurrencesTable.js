import React from 'react';
import { formatEventRange } from '../utils/dates';
import { statusView } from '../utils/eventStatus';
import StatusChip from './StatusChip';

const EventOccurrencesTable = ({ event }) => {
  const rows = event.occurrences || [];
  if (!rows.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Other dates</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-900 dark:text-gray-100">
          <thead>
            <tr>
              <th className="py-2">Year</th>
              <th>Dates</th>
              <th>Status</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const view = statusView(event, row);
              return (
                <tr key={row.id || row.year} className="border-t border-gray-200">
                  <td className="py-2">{row.year}</td>
                  <td>{row.startDate ? formatEventRange(row.startDate, row.endDate) : 'To be announced'}</td>
                  <td><StatusChip label={view.chip} tone={view.tone} /></td>
                  <td>{row.statusSourceUrl ? <a className="underline" href={row.statusSourceUrl} target="_blank" rel="noopener noreferrer">Source</a> : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default EventOccurrencesTable;
