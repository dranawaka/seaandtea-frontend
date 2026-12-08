import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { pickOccurrence } from '../utils/dates';
import { statusView } from '../utils/eventStatus';
import DateBlock from './DateBlock';
import PriceChip from './PriceChip';
import StatusChip from './StatusChip';
import TypePill from './TypePill';
import { coverPosition } from '../utils/cover';
import Lightbox from './Lightbox';

const EventPosterCard = ({ event }) => {
  const [open, setOpen] = useState(false);
  const occurrence = pickOccurrence(event);
  const view = statusView(event, occurrence);
  return (
    <article className="card-modern overflow-hidden">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-primary-900 to-primary-600">
        {event.heroImageUrl ? (
          <button type="button" className="block h-full w-full" onClick={() => setOpen(true)} aria-label={`View complete image of ${event.name}`}>
            <img src={event.heroImageUrl} alt="" width="640" height="480" className="h-full w-full object-cover" style={{ objectPosition: coverPosition(event) }} />
          </button>
        ) : (
          <CalendarDays aria-hidden="true" className="absolute left-4 top-4 h-10 w-10 text-white/80" />
        )}
        <div className="absolute left-3 top-3"><DateBlock event={event} occurrence={view.showDate ? occurrence : null} /></div>
        <div className="absolute right-3 top-3"><StatusChip label={view.chip} tone={view.tone} /></div>
      </div>
      <div className="space-y-2 p-4">
        <h3 className="font-display text-xl text-gray-900 dark:text-gray-100">
          <Link to={`/events/${event.slug}`} className="focus-visible:ring-2 focus-visible:ring-primary-500">{event.name}</Link>
        </h3>
        <p className="text-sm text-gray-800 dark:text-gray-200">{[event.venueName, event.destination?.name].filter(Boolean).join(' · ')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <TypePill type={event.type} />
          <PriceChip event={event} />
        </div>
      </div>
      {open && event.heroImageUrl && (
        <Lightbox
          images={[{ url: event.heroImageUrl, alt: event.heroImageAlt || event.name, credit: event.heroImageCredit }]}
          index={0}
          onClose={() => setOpen(false)}
          onIndex={() => {}}
        />
      )}
    </article>
  );
};

export default EventPosterCard;
