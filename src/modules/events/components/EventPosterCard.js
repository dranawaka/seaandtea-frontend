import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock, MapPin } from 'lucide-react';
import { coverPosition } from '../utils/cover';
import { eventCardFacts } from '../utils/presentation';
import EventDateBadge from './EventDateBadge';
import StatusChip from './StatusChip';

const Cover = ({ event, facts }) => (
  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-primary-900 to-primary-600">
    {event.heroImageUrl ? (
      <img
        src={event.heroImageUrl}
        alt=""
        width="640"
        height="360"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        style={{ objectPosition: coverPosition(event) }}
      />
    ) : (
      <CalendarDays aria-hidden="true" className="absolute left-4 top-4 h-10 w-10 text-white/80" />
    )}
    <div className="absolute inset-0 bg-gradient-to-t from-primary-900/70 via-transparent to-primary-900/20" />
    <div className="absolute left-3 top-3">
      <EventDateBadge badge={facts.badge} />
    </div>
    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
      <span className="rounded-lg bg-primary-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">{facts.category}</span>
      <span className={`rounded-lg px-2.5 py-1 text-xs font-bold shadow-sm ${facts.price.kind === 'free' ? 'bg-emerald-600 text-white' : 'keep-light bg-white text-ink'}`}>
        {facts.priceLabel}
      </span>
    </div>
  </div>
);

const EventPosterCard = ({ event }) => {
  const facts = eventCardFacts(event);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <Cover event={event} facts={facts} />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-gray-600">
            {facts.time ? (
              <span className="inline-flex items-center gap-1">
                <Clock aria-hidden="true" className="h-3.5 w-3.5 text-primary-700" />
                {facts.time}
              </span>
            ) : (
              <span>{facts.when}</span>
            )}
            <StatusChip label={facts.view.chip} tone={facts.view.tone} />
          </div>
          <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-gray-900 group-hover:text-primary-700">
            <Link
              to={`/events/${event.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {event.name}
            </Link>
          </h3>
          <p className="flex items-start gap-1.5 text-sm text-gray-600">
            <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <span className="line-clamp-2">{facts.place}</span>
          </p>
        </div>
        <div className="flex items-center justify-end border-t border-gray-100 pt-3.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-primary-800 px-3.5 py-2 text-xs font-semibold text-white">
            View event
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
};

export default EventPosterCard;
