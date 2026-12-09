import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { ErrorState } from '../../thingstodo/components/StateBlocks';
import ThingsTabs from '../../thingstodo/components/ThingsTabs';
import { useEventCalendar } from '../hooks/useEventCalendar';
import EventMonthGrid from '../components/EventMonthGrid';
import DateBlock from '../components/DateBlock';

const EMPTY_ITEMS = [];

function thisMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const EventsCalendarPage = () => {
  const [month, setMonth] = useState(thisMonth);
  const { data, loading, error, reload } = useEventCalendar(month);
  const items = data || EMPTY_ITEMS;
  const upcoming = useMemo(() => items.filter((item) => item.dateStatus === 'CONFIRMED').slice(0, 10), [items]);
  const tbc = items.filter((item) => !item.startDate || item.dateStatus === 'TO_BE_ANNOUNCED');
  usePageMeta({
    title: 'Events calendar | Sea & Tea',
    description: 'A month view of festivals and events in Sri Lanka.',
    canonical: '/events/calendar'
  });
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <ThingsTabs />
      <p className="text-xs font-semibold uppercase tracking-wide text-primary-800">Festivals & events</p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">Events calendar</h1>
        <Link className="btn-outline min-h-[44px]" to="/events">List</Link>
      </div>
      {loading && <p className="mt-4">Loading calendar…</p>}
      {error && <ErrorState title="We could not load the calendar" onRetry={reload} />}
      {!loading && !error && (
        <div className="mt-6 lg:grid lg:grid-cols-[1fr_280px] lg:gap-6">
          <EventMonthGrid month={month} items={items} onMonth={setMonth} />
          <aside>
            <h2 className="font-display text-xl">Upcoming dates</h2>
            <ul className="mt-3 space-y-3">
              {upcoming.map((item) => (
                <li key={`${item.slug}-${item.startDate}`} className="flex gap-3">
                  <DateBlock event={item} occurrence={item} />
                  <Link className="font-semibold underline" to={`/events/${item.slug}`}>{item.name}</Link>
                </li>
              ))}
            </ul>
            {tbc.length > 0 && <p className="mt-4 text-sm">Dates to be announced this month: {tbc.map((item) => item.name).join(', ')}</p>}
          </aside>
        </div>
      )}
    </main>
  );
};

export default EventsCalendarPage;
