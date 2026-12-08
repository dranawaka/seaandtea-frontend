import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import { coverPosition } from '../utils/cover';
import { eventCardFacts } from '../utils/presentation';
import EventDateBadge from './EventDateBadge';

const FeaturedEvent = ({ event }) => {
  const facts = eventCardFacts(event);
  return (
    <section aria-label="Featured event">
      <div className="group relative overflow-hidden rounded-3xl border border-primary-800 bg-primary-900 text-white shadow-card">
        {event.heroImageUrl ? (
          <img
            src={event.heroImageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
            style={{ objectPosition: coverPosition(event) }}
          />
        ) : (
          <CalendarDays aria-hidden="true" className="absolute left-8 top-8 h-16 w-16 text-white/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900 via-primary-900/85 to-primary-900/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-900 via-transparent to-transparent" />
        <div className="relative z-10 flex flex-col justify-between gap-8 p-6 sm:p-10 lg:flex-row lg:items-end lg:p-12">
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-accent-400 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#12203A]">{facts.view.chip}</span>
              <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-semibold text-white">{facts.category}</span>
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">{event.name}</h2>
              {event.summary && <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">{event.summary}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-white/90 sm:gap-6">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                  <CalendarDays aria-hidden="true" className="h-4 w-4 text-accent-300" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Date</p>
                  <p className="font-semibold text-white">{facts.when}</p>
                  {facts.time && <p className="text-xs text-white/70">{facts.time}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                  <MapPin aria-hidden="true" className="h-4 w-4 text-accent-300" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Place</p>
                  <p className="font-semibold text-white">{facts.place}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="shrink-0 space-y-4 rounded-2xl border border-white/15 bg-white/10 p-5 shadow-card backdrop-blur-md lg:w-80">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <p className="text-xs text-white/70">Published price</p>
                <p className="font-display text-2xl font-bold text-white">{facts.price.band}</p>
              </div>
              <EventDateBadge badge={facts.badge} />
            </div>
            <div className="flex flex-col gap-2.5">
              <Link className="btn-primary inline-flex min-h-[44px] w-full items-center justify-center" to={`/events/${event.slug}`}>View event</Link>
              <Link className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10" to={`/events/${event.slug}?plan=1`}>Plan a trip around this</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturedEvent;
