import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Breadcrumbs from '../../thingstodo/components/Breadcrumbs';
import DoThisWithAGuide from '../../thingstodo/components/DoThisWithAGuide';
import Paragraphs from '../../thingstodo/components/Paragraphs';
import SourcesList from '../../thingstodo/components/SourcesList';
import { ErrorState } from '../../thingstodo/components/StateBlocks';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { getDestinationBundle, getEventRelated } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';
import { useEvent } from '../hooks/useEvent';
import { formatEventRange, pickOccurrence, usualMonths } from '../utils/dates';
import { statusView } from '../utils/eventStatus';
import { buildBreadcrumbJsonLd, buildEventJsonLd } from '../utils/seo';
import EventCover from '../components/EventCover';
import EventInfoTiles from '../components/EventInfoTiles';
import EventLocation from '../components/EventLocation';
import EventOccurrencesTable from '../components/EventOccurrencesTable';
import EventPosterCard from '../components/EventPosterCard';
import EventSideColumn from '../components/EventSideColumn';
import MobileEventBar from '../components/MobileEventBar';
import PlanTripSheet from '../components/PlanTripSheet';
import SaveEventButton from '../components/SaveEventButton';
import ShareButton from '../components/ShareButton';
import TypePill from '../components/TypePill';

const EventPage = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const planOpen = params.get('plan') === '1' || window.location.pathname.endsWith('/plan');
  const [open, setOpen] = useState(planOpen);
  const { data, loading, error, reload } = useEvent(slug);
  const related = useAsync((signal) => (data ? getEventRelated(slug, 3, signal) : Promise.resolve([])), [slug, Boolean(data)]);
  const nearby = useAsync((signal) => (data?.destination?.slug ? getDestinationBundle(data.destination.slug, signal) : Promise.resolve(null)), [data?.destination?.slug]);
  const occurrence = data ? pickOccurrence(data, params.get('year')) : null;
  const view = data ? statusView(data, occurrence) : null;
  const dateLabel = view && view.showDate ? formatEventRange(occurrence.startDate, occurrence.endDate) : usualMonths(data || {});
  const title = data ? `${data.name} — ${dateLabel} | Sea & Tea`.slice(0, 60) : 'Events | Sea & Tea';
  const jsonLd = data && view && view.allowJsonLd ? [
    buildEventJsonLd(data, occurrence),
    buildBreadcrumbJsonLd([
      { name: 'Home', url: 'https://www.seaandtea.com/' },
      { name: 'Things to do', url: 'https://www.seaandtea.com/things-to-do' },
      { name: 'Events', url: 'https://www.seaandtea.com/events' },
      { name: data.name, url: `https://www.seaandtea.com/events/${data.slug}` }
    ])
  ].filter(Boolean) : null;
  usePageMeta({
    title,
    description: (data?.summary || '').slice(0, 155),
    canonical: data ? `/events/${data.slug}` : '/events',
    image: data?.heroImageUrl || '/images/events/og-card.svg',
    noindex: !loading && !data,
    jsonLd
  });

  if (loading) return <main className="mx-auto max-w-6xl px-4 py-10"><p>Loading event…</p></main>;
  if (error) return <main className="mx-auto max-w-6xl px-4 py-10"><ErrorState title="We could not load this event" onRetry={reload} /></main>;
  if (!data) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16">
        <h1 className="font-display text-3xl">Event not found</h1>
        <Link className="btn-primary mt-4 inline-flex" to="/events">Back to events</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Things to do', to: '/things-to-do' }, { label: 'Events', to: '/events' }, { label: data.name }]} />
      {view.banner && <p className="mt-4 rounded-lg bg-red-100 px-4 py-3 font-semibold text-red-900" role="status">{view.banner}</p>}
      <div className="mt-4"><EventCover event={data} occurrence={occurrence} /></div>
      <div className="mt-4 lg:grid lg:grid-cols-[1fr_340px] lg:gap-8">
        <div>
          <TypePill type={data.type} tradition={data.tradition} />
          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <h1 className="font-display text-3xl text-gray-900 dark:text-gray-100 lg:text-4xl">{data.name}</h1>
            <div className="flex gap-2"><SaveEventButton slug={data.slug} count={data.interestCount} /><ShareButton title={data.name} /></div>
          </div>
          <div className="mt-4"><EventInfoTiles event={data} occurrence={occurrence} /></div>
          <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">Times are shown in Sri Lanka time (UTC+5:30, no daylight saving).</p>
          <div className="mt-6"><Paragraphs text={data.description} /></div>
          {data.etiquetteNote && <section className="mt-6"><h2 className="text-xl font-semibold">Good to know</h2><Paragraphs text={data.etiquetteNote} /></section>}
          {data.crowdNote && <section className="mt-6"><h2 className="text-xl font-semibold">Crowds</h2><Paragraphs text={data.crowdNote} /></section>}
          <EventLocation event={data} />
          <div className="mt-8 lg:hidden"><EventSideColumn event={data} occurrence={occurrence} onPlan={() => setOpen(true)} /></div>
          <EventOccurrencesTable event={data} />
          {data.tags?.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {data.tags.map((tag) => <li key={tag}><Link className="rounded-full border px-3 py-2 text-sm" to={`/events?tag=${encodeURIComponent(tag)}`}>{tag}</Link></li>)}
            </ul>
          )}
          <DoThisWithAGuide kind="events" slug={data.slug} destinationName={data.destination?.name} onMessage={() => setOpen(true)} />
          <section className="mt-8">
            <h2 className="font-display text-2xl">Related events</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">{(related.data || []).slice(0, 3).map((item) => <EventPosterCard key={item.slug} event={item} />)}</div>
          </section>
          {nearby.data && (
            <p className="mt-6"><Link className="underline" to={`/things-to-do/in/${data.destination.slug}`}>More things to do in {data.destination.name}</Link></p>
          )}
          <SourcesList sources={data.sources} />
          <p className="mt-2 text-sm">Dates last checked {data.lastVerifiedAt ? String(data.lastVerifiedAt).slice(0, 10) : 'recently'}.</p>
        </div>
        <aside className="hidden lg:block"><EventSideColumn event={data} occurrence={occurrence} onPlan={() => setOpen(true)} /></aside>
      </div>
      <MobileEventBar event={data} onPlan={() => setOpen(true)} />
      <PlanTripSheet event={data} occurrence={occurrence} open={open} onClose={() => setOpen(false)} />
    </main>
  );
};

export default EventPage;
