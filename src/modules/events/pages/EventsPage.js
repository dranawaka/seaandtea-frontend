import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryFilters } from '../../thingstodo/hooks/useQueryFilters';
import { listThingsDestinations } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { ErrorState, EmptyState } from '../../thingstodo/components/StateBlocks';
import { useEvents } from '../hooks/useEvents';
import { buildItemListJsonLd } from '../utils/seo';
import EventFilters from '../components/EventFilters';
import EventPosterCard from '../components/EventPosterCard';

const KEYS = ['q', 'destination', 'when', 'month', 'price', 'type', 'tradition', 'tag', 'confirmed', 'page', 'view'];

function rangeFor(when, month) {
  const today = new Date();
  const iso = (date) => date.toISOString().slice(0, 10);
  if (when === 'next30') {
    const end = new Date(today);
    end.setDate(end.getDate() + 30);
    return { from: iso(today), to: iso(end) };
  }
  if (when === 'month') return { month: today.getMonth() + 1 };
  if (when === 'next3') {
    const end = new Date(today);
    end.setMonth(end.getMonth() + 3);
    return { from: iso(today), to: iso(end) };
  }
  if (when === 'year') return { from: `${today.getFullYear()}-01-01`, to: `${today.getFullYear()}-12-31` };
  if (when === 'pick' && month) return { month: Number(month.slice(5, 7)) };
  return {};
}

function confirmedUpcoming(event) {
  const next = event.nextOccurrence;
  return next && next.startDate && (next.dateStatus === 'CONFIRMED' || next.dateStatus === 'RESCHEDULED');
}

const EventsPage = () => {
  const { values, setFilters } = useQueryFilters(KEYS);
  const [drawer, setDrawer] = useState(false);
  const destinations = useAsync((signal) => listThingsDestinations(signal), []);
  const query = {
    q: values.q || undefined,
    destination: values.destination || undefined,
    type: values.type || undefined,
    tradition: values.tradition || undefined,
    tag: values.tag || undefined,
    confirmedOnly: values.confirmed === '1' ? true : undefined,
    free: values.price === 'free' ? true : values.price === 'paid' ? false : undefined,
    page: 0,
    size: 50,
    sort: 'soonest',
    ...rangeFor(values.when, values.month)
  };
  const { data, loading, error, reload } = useEvents(query);
  const items = data?.content || [];
  const coming = items.filter(confirmedUpcoming).sort((a, b) => a.nextOccurrence.startDate.localeCompare(b.nextOccurrence.startDate));
  const later = items.filter((event) => !confirmedUpcoming(event)).sort((a, b) => (a.typicalStartMonth || 13) - (b.typicalStartMonth || 13));
  const page = Number(values.page || 0);
  const pageItems = [...coming, ...later].slice(page * 12, page * 12 + 12);
  const pageComing = pageItems.filter(confirmedUpcoming);
  const pageLater = pageItems.filter((event) => !confirmedUpcoming(event));
  usePageMeta({
    title: 'Events in Sri Lanka — festivals, perahera, concerts | Sea & Tea',
    description: 'Festivals, processions, concerts and matches, with dates marked as confirmed or expected.',
    canonical: '/events',
    jsonLd: buildItemListJsonLd(items)
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl bg-primary-900 px-6 py-8 text-white">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-200">Festivals & events</p>
        <h1 className="font-display text-4xl">Events in Sri Lanka</h1>
        <p className="mt-2 max-w-2xl text-primary-100">Festivals, processions, concerts and matches, with dates marked as confirmed or expected.</p>
        <Link className="btn-outline mt-4 inline-flex min-h-[44px] items-center" to="/events/calendar">Calendar</Link>
      </div>
      <div className="mt-6 lg:grid lg:grid-cols-[260px_1fr] lg:gap-8">
        <div className="hidden lg:block"><EventFilters values={values} destinations={destinations.data} onChange={setFilters} /></div>
        <div>
          <button type="button" className="btn-outline mb-4 min-h-[44px] lg:hidden" onClick={() => setDrawer(true)}>Filters</button>
          {drawer && (
            <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setDrawer(false)}>
              <div className="h-full w-80 overflow-y-auto bg-white p-4 dark:bg-primary-900" onClick={(event) => event.stopPropagation()}>
                <EventFilters values={values} destinations={destinations.data} onChange={setFilters} />
              </div>
            </div>
          )}
          <p aria-live="polite" className="text-sm">{loading ? 'Loading events' : `${items.length} events`}</p>
          {error && <ErrorState title="We could not load events" onRetry={reload} />}
          {!loading && items.length === 0 && (
            <EmptyState title="No events match these filters" action={<button type="button" className="btn-outline min-h-[44px]" onClick={() => setFilters({ q: '', destination: '', when: '', month: '', price: '', type: '', tradition: '', tag: '', confirmed: '' })}>Clear filters</button>} />
          )}
          {pageComing.length > 0 && <h2 className="mt-4 font-display text-2xl">Coming up</h2>}
          {pageComing.length > 0 && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageComing.map((event) => <EventPosterCard key={event.slug} event={event} />)}
            </div>
          )}
          {pageLater.length > 0 && <h2 className="mt-6 font-display text-2xl">Dates to be confirmed</h2>}
          {pageLater.length > 0 && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageLater.map((event) => <EventPosterCard key={event.slug} event={event} />)}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default EventsPage;
