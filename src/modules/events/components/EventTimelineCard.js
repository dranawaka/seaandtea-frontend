import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, Clock, MapPin } from 'lucide-react';
import { coverPosition } from '../utils/cover';
import { eventCardFacts } from '../utils/presentation';
import EventDateBadge from './EventDateBadge';

const EventTimelineCard = ({ event }) => {
  const facts = eventCardFacts(event);
  return (
    <article className="group relative flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-card transition hover:border-primary-200 hover:shadow-card-hover sm:p-5 md:flex-row md:items-center">
      <div className="flex items-center gap-4">
        <div className="hidden sm:block">
          <EventDateBadge badge={facts.badge} />
        </div>
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-gradient-to-br from-primary-900 to-primary-600 sm:w-48 sm:shrink-0">
          {event.heroImageUrl ? (
            <img
              src={event.heroImageUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              style={{ objectPosition: coverPosition(event) }}
            />
          ) : (
            <CalendarDays aria-hidden="true" className="absolute left-3 top-3 h-8 w-8 text-white/80" />
          )}
          <div className="absolute left-2.5 top-2.5 sm:hidden">
            <EventDateBadge badge={facts.badge} compact />
          </div>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-primary-100 bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-800">{facts.category}</span>
          <span className="inline-flex items-center gap-1 text-xs text-gray-600">
            <Clock aria-hidden="true" className="h-3.5 w-3.5 text-gray-400" />
            {facts.when}{facts.time ? ` · ${facts.time}` : ''}
          </span>
        </div>
        <h3 className="truncate font-display text-lg font-bold text-gray-900 group-hover:text-primary-700 sm:text-xl">
          <Link
            to={`/events/${event.slug}`}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            {event.name}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-gray-600">
          <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400" />
          <span className="truncate">{facts.place}</span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3 md:flex-col md:items-end md:border-t-0 md:pt-0">
        <span className={`font-display text-lg font-bold ${facts.price.kind === 'free' ? 'text-emerald-700' : 'text-gray-900'}`}>{facts.priceLabel}</span>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-primary-800 px-4 py-2 text-sm font-semibold text-white">
          View event
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
};

export default EventTimelineCard;
