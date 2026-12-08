import React from 'react';
import { pretty } from '../../thingstodo/utils/labels';

const ORGANIZER_LABELS = {
  TEMPLE: 'Temple',
  FESTIVAL_ORGANISER: 'Festival organiser',
  SPORTS_BODY: 'Sports body',
  VENUE: 'Venue',
  COMMUNITY: 'Community',
  OTHER: 'Organiser'
};

const EventOrganizerCard = ({ event }) => {
  const name = event.organizerName || 'Organiser to be confirmed';
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const site = event.organizerUrl && event.organizerUrl.startsWith('https://') ? event.organizerUrl : '';
  return (
    <section className="card-modern p-5" aria-labelledby="event-organiser">
      <h2 id="event-organiser" className="text-xs font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300">Organiser</h2>
      <div className="mt-3 flex items-center gap-3">
        {event.organizerLogoUrl ? (
          <img src={event.organizerLogoUrl} alt="" width="48" height="48" className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-800 text-sm font-semibold text-white" aria-hidden="true">{initials}</span>
        )}
        <div>
          <p className="font-semibold text-gray-900 dark:text-gray-100">{name}</p>
          {event.organizerType && <p className="text-sm text-gray-700 dark:text-gray-300">{ORGANIZER_LABELS[event.organizerType] || pretty(event.organizerType)}</p>}
        </div>
      </div>
      {site && <a className="mt-3 inline-flex min-h-[44px] items-center text-primary-800 underline dark:text-accent-200" href={site} target="_blank" rel="noopener noreferrer nofollow">Visit organiser website ↗</a>}
      <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">Sea & Tea is not the organiser.</p>
    </section>
  );
};

export default EventOrganizerCard;
