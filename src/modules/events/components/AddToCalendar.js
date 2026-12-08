import React from 'react';
import { buildGoogleCalendarUrl, buildIcs } from '../utils/calendar';

const AddToCalendar = ({ event, occurrence, allowed }) => {
  if (!allowed) {
    return <p className="text-sm text-gray-800 dark:text-gray-200">Calendar links appear when the date is confirmed</p>;
  }
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const details = `${event.summary || ''}\nhttps://www.seaandtea.com/events/${event.slug}`;
  const google = buildGoogleCalendarUrl({
    title: event.name,
    startDate: occurrence.startDate,
    endDate: occurrence.endDate,
    startTime: occurrence.startTime,
    endTime: occurrence.endTime,
    details,
    location
  });
  const download = () => {
    const ics = buildIcs({
      occurrenceId: occurrence.id || event.slug,
      title: event.name,
      startDate: occurrence.startDate,
      endDate: occurrence.endDate,
      startTime: occurrence.startTime,
      endTime: occurrence.endTime,
      details,
      location,
      url: `https://www.seaandtea.com/events/${event.slug}`
    });
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${event.slug}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-200">Add to calendar</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <a className="btn-outline inline-flex min-h-[44px] items-center" href={google} target="_blank" rel="noopener noreferrer">Google</a>
        <button type="button" className="btn-outline min-h-[44px]" onClick={download}>.ics</button>
      </div>
    </div>
  );
};

export default AddToCalendar;
