import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarX, LayoutGrid, List } from 'lucide-react';
import { useQueryFilters } from '../../thingstodo/hooks/useQueryFilters';
import { listThingsDestinations } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { ErrorState } from '../../thingstodo/components/StateBlocks';
import ThingsTabs from '../../thingstodo/components/ThingsTabs';
import { useEvents } from '../hooks/useEvents';
import { buildItemListJsonLd } from '../utils/seo';
import EventFilters, { CLEARED_EVENT_FILTERS } from '../components/EventFilters';
import EventPosterCard from '../components/EventPosterCard';
import EventTimelineCard from '../components/EventTimelineCard';
import FeaturedEvent from '../components/FeaturedEvent';

const KEYS = ['q', 'destination', 'when', 'month', 'price', 'type', 'tradition', 'tag', 'confirmed', 'page', 'view', 'sort'];
const PAGE_SIZE = 12;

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

function priceRank(event) {
  if (event.free === true) return 0;
  const amount = Number(event.priceFrom);
  if (Number.isFinite(amount)) return amount;
  if (event.free === false) return Number.MAX_SAFE_INTEGER - 1;
  return Number.MAX_SAFE_INTEGER;
}

function orderGroup(events, sort) {
  const copy = [...events];
  if (sort === 'name') copy.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'price') copy.sort((a, b) => priceRank(a) - priceRank(b) || a.name.localeCompare(b.name));
  return copy;
}

const viewButton = (active) => `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`;

const EventsPage = () => {
  const { values, setFilters } = useQueryFilters(KEYS);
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
  const comingByDate = items.filter(confirmedUpcoming).sort((a, b) => a.nextOccurrence.startDate.localeCompare(b.nextOccurrence.startDate));
  const laterByMonth = items.filter((event) => !confirmedUpcoming(event)).sort((a, b) => (a.typicalStartMonth || 13) - (b.typicalStartMonth || 13));
  const coming = orderGroup(comingByDate, values.sort);
  const later = orderGroup(laterByMonth, values.sort);
  const ordered = [...coming, ...later];
  const page = Number(values.page || 0);
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const pageItems = ordered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const pageComing = pageItems.filter(confirmedUpcoming);
  const pageLater = pageItems.filter((event) => !confirmedUpcoming(event));
  const featured = comingByDate[0] || null;
  const timeline = values.view === 'list';
  const Card = timeline ? EventTimelineCard : EventPosterCard;
  usePageMeta({
    title: 'Events in Sri Lanka — festivals, perahera, concerts | Sea & Tea',
    description: 'Festivals, processions, concerts and matches, with dates marked as confirmed or expected.',
    canonical: '/events',
    jsonLd: buildItemListJsonLd(items)
  });

  const renderGroup = (heading, group) => {
    if (group.length === 0) return null;
    return (
      <div className="mt-8">
        <h2 className="font-display text-2xl text-gray-900">{heading}</h2>
        <div className={timeline ? 'mt-4 flex flex-col gap-4' : 'mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3'}>
          {group.map((event) => <Card key={event.slug} event={event} />)}
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <ThingsTabs />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-700">Festivals and events</p>
          <h1 className="font-display text-3xl text-gray-900 sm:text-4xl">Events in Sri Lanka</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-600">Festivals, processions, concerts and matches, with dates marked as confirmed or expected.</p>
        </div>
        <Link className="btn-outline inline-flex min-h-[44px] items-center" to="/events/calendar">Calendar</Link>
      </div>

      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-3 shadow-card sm:p-4">
        <EventFilters values={values} destinations={destinations.data} onChange={setFilters} />
      </div>

      {!loading && !error && featured && (
        <div className="mt-8">
          <FeaturedEvent event={featured} />
        </div>
      )}

      <section className="mt-10" aria-label="Event list">
        <div className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p aria-live="polite" className="font-display text-2xl font-bold text-gray-900">
              {loading ? 'Loading events' : `${items.length} ${items.length === 1 ? 'event' : 'events'}`}
            </p>
            <p className="mt-0.5 text-sm text-gray-500">Confirmed dates are listed before dates that are still expected.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <select
                aria-label="Sort"
                className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-3.5 pr-8 text-sm font-medium text-gray-700 shadow-sm outline-none focus:border-primary-500"
                value={values.sort || 'soonest'}
                onChange={(event) => setFilters({ sort: event.target.value === 'soonest' ? '' : event.target.value })}
              >
                <option value="soonest">Sort: Soonest</option>
                <option value="name">Name</option>
                <option value="price">Price: Low to high</option>
              </select>
            </div>
            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-100 p-1" role="group" aria-label="Layout">
              <button type="button" className={viewButton(!timeline)} aria-pressed={!timeline} onClick={() => setFilters({ view: '' })}>
                <LayoutGrid aria-hidden="true" className={`h-4 w-4 ${timeline ? '' : 'text-primary-700'}`} />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button type="button" className={viewButton(timeline)} aria-pressed={timeline} onClick={() => setFilters({ view: 'list' })}>
                <List aria-hidden="true" className={`h-4 w-4 ${timeline ? 'text-primary-700' : ''}`} />
                <span className="hidden sm:inline">Timeline</span>
              </button>
            </div>
          </div>
        </div>

        {error && <div className="mt-6"><ErrorState title="We could not load events" onRetry={reload} /></div>}
        {!loading && !error && items.length === 0 && (
          <div className="mt-6 rounded-3xl border border-gray-200 bg-white px-4 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <CalendarX aria-hidden="true" className="h-8 w-8" />
            </div>
            <h2 className="font-display text-lg font-bold text-gray-900">No matching events found</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">Nothing matches these filters. Try another location, category, or date.</p>
            <button type="button" className="btn-primary mt-5 inline-flex min-h-[44px] items-center" onClick={() => setFilters(CLEARED_EVENT_FILTERS)}>Clear all filters</button>
          </div>
        )}
        {renderGroup('Coming up', pageComing)}
        {renderGroup('Dates to be confirmed', pageLater)}
        {pageCount > 1 && (
          <div className="mt-8 flex items-center justify-between gap-3">
            <button type="button" className="btn-outline min-h-[44px]" disabled={page <= 0} onClick={() => setFilters({ page: String(page - 1) })}>Previous</button>
            <p className="text-sm text-gray-600">Page {page + 1} of {pageCount}</p>
            <button type="button" className="btn-outline min-h-[44px]" disabled={page + 1 >= pageCount} onClick={() => setFilters({ page: String(page + 1) })}>Next</button>
          </div>
        )}
      </section>
    </main>
  );
};

export default EventsPage;
