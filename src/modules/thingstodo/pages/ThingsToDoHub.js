import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Search } from 'lucide-react';
import { CATEGORY_IMAGES, DESTINATIONS, formatLkr, formatPrice, hasListedPrice, placeImage } from '../../../shared/data/destinations';
import OptimizedImage from '../../../shared/components/OptimizedImage';
import { getThingsToDoSummary, listThingsDestinations } from '../../../shared/config/api';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { eventWhen } from '../components/EventCard';
import { thingImage } from '../utils/images';
import SeasonBar from '../components/SeasonBar';
import { ErrorState, SkeletonGrid } from '../components/StateBlocks';
import { useAsync } from '../hooks/useAsync';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { currentMonthColombo, monthName } from '../utils/season';
import { ACTIVITY_CATEGORIES, categoryBySlug, pretty, tierOf } from '../utils/labels';

const HUB_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'DIVING', label: 'Scuba Diving' },
  { id: 'SURFING', label: 'Surfing' },
  { id: 'WHALE_WATCHING', label: 'Whale Watching' },
  { id: 'HIKING', label: 'Mountain Hiking' },
  { id: 'SAFARI', label: 'Wildlife Safari' },
  { id: 'TEA', label: 'Tea Heritage' }
];

const CATEGORY_EYEBROW = {
  DIVING: 'Scuba diving',
  SURFING: 'Surfing',
  WHALE_WATCHING: 'Whale watching',
  HIKING: 'Hiking & trekking',
  SAFARI: 'Wildlife safari',
  TEA: 'Tea heritage',
  KITESURFING: 'Kitesurfing',
  SNORKELLING: 'Snorkelling',
  TRAIN: 'Scenic train'
};

const PLACE_GROUPS = [
  {
    key: 'coastal',
    label: 'Coastal',
    regions: new Set(['SOUTH_COAST', 'EAST_COAST', 'WEST_COAST']),
    order: ['mirissa', 'galle', 'weligama', 'hikkaduwa', 'unawatuna', 'arugam-bay', 'trincomalee', 'kalpitiya', 'bentota', 'negombo']
  },
  {
    key: 'hill',
    label: 'Hill Country & Cultural',
    regions: new Set(['HILL_COUNTRY', 'KANDY', 'CULTURAL_TRIANGLE', 'COLOMBO', 'NORTH']),
    order: ['ella', 'kandy', 'nuwara-eliya', 'sigiriya', 'adams-peak', 'anuradhapura', 'haputale', 'jaffna', 'colombo']
  },
  {
    key: 'wildlife',
    label: 'Wildlife & Nature',
    regions: new Set(['WILDLIFE']),
    order: ['udawalawe', 'yala', 'wilpattu', 'minneriya']
  }
];

const fieldClass = 'w-full appearance-none bg-transparent text-sm text-ink focus:outline-none';

function coastSeasonLine(month) {
  const value = Number(month);
  const name = monthName(value);
  if (value >= 11 || value <= 4) return `In season in ${name} · South & west coast season (Nov–Apr)`;
  if (value >= 5 && value <= 9) return `In season in ${name} · East coast season (May–Sep)`;
  return `In season in ${name} · Shoulder between the two coast seasons`;
}

function categorySlug(value) {
  return ACTIVITY_CATEGORIES.find((item) => item.value === value)?.slug || '';
}

function activityImage(activity) {
  if (activity.heroImageUrl) return activity.heroImageUrl;
  const slug = categorySlug(activity.category);
  if (slug && CATEGORY_IMAGES[slug]) return CATEGORY_IMAGES[slug];
  return placeImage(activity.destination?.slug);
}

export function groupPlaces(destinations) {
  const bySlug = new Map((destinations || []).map((place) => [place.slug, place]));
  const used = new Set();
  const groups = PLACE_GROUPS.map((group) => {
    const places = [];
    group.order.forEach((slug) => {
      const place = bySlug.get(slug);
      if (!place || used.has(slug)) return;
      places.push(place);
      used.add(slug);
    });
    (destinations || []).forEach((place) => {
      if (used.has(place.slug) || !place.region || !group.regions.has(place.region)) return;
      places.push(place);
      used.add(place.slug);
    });
    return { key: group.key, label: group.label, places };
  });
  const leftover = (destinations || []).filter((place) => !used.has(place.slug));
  if (leftover.length) groups.push({ key: 'more', label: 'More places', places: leftover });
  return groups.filter((group) => group.places.length);
}

function HeroWaves() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 640" preserveAspectRatio="none" aria-hidden="true">
      <path fill="rgba(255,255,255,0.035)" d="M0 80c240 70 420-50 680-10s420 80 760 20V0H0z" />
      <path fill="rgba(255,255,255,0.04)" d="M0 390c180 70 300-50 520-16s320 90 500 36 280-84 420-28v258H0z" />
      <path fill="rgba(13,148,136,0.2)" d="M0 490c200 48 340-64 560-18s360 78 520 28 220-62 360-16v156H0z" />
    </svg>
  );
}

function ActivityHubCard({ activity, month }) {
  const image = activityImage(activity);
  const eyebrow = CATEGORY_EYEBROW[activity.category] || pretty(activity.category);
  const meta = [activity.destination?.name, activity.difficulty ? pretty(activity.difficulty) : '']
    .filter(Boolean)
    .join(' · ');
  const price = hasListedPrice(activity.fromPriceUsd)
    ? `From ${formatPrice(activity.fromPriceUsd)} / ${formatLkr(activity.fromPriceUsd)}`
    : '';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card">
      <Link to={`/things-to-do/activities/${activity.slug}`} className="block h-44 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
        {image ? (
          <OptimizedImage
            src={image}
            alt=""
            width={640}
            height={360}
            widths={[640, 960]}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-gray-200" />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">{eyebrow}</p>
        <h3 className="font-display text-xl font-medium leading-snug text-primary-900">
          <Link to={`/things-to-do/activities/${activity.slug}`} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
            {activity.title}
          </Link>
        </h3>
        {meta && <p className="text-sm text-gray-700">{meta}</p>}
        {price && <p className="text-sm font-semibold text-gray-900">{price}</p>}
        <SeasonBar
          variant="strip"
          seasonMonths={activity.seasonMonths}
          peakMonths={activity.peakMonths}
          yearRound={activity.yearRound}
          month={Number(month)}
        />
        {activity.inSeasonNow ? (
          <span className="mt-1 w-fit rounded-full border border-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            In Season Now
          </span>
        ) : (
          <span className="mt-1 w-fit rounded-full border border-gray-300 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
            Out of season
          </span>
        )}
      </div>
    </article>
  );
}

function EventHubCard({ event }) {
  const when = eventWhen(event);
  const confirmed = when.chip === 'Confirmed';
  const place = [event.venueName, event.destination?.name].filter(Boolean).join(' · ');

  return (
    <article className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-card">
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-gray-100 text-primary-900">
        {when.day ? (
          <>
            <span className="text-xl font-bold leading-none">{when.day}</span>
            <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide">{when.month}</span>
          </>
        ) : (
          <span className="px-1 text-center text-[11px] font-semibold leading-tight">{when.typical}</span>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-lg font-medium leading-snug text-primary-900">
          <Link to={`/events/${event.slug}`} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
            {event.name}
          </Link>
        </h3>
        {event.summary && <p className="mt-1 line-clamp-2 text-sm text-gray-600">{event.summary}</p>}
        {place && <p className="mt-2 text-sm text-gray-700">{place}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className={`rounded-full border px-2 py-0.5 ${confirmed ? 'border-emerald-600 text-emerald-700 dark:text-emerald-300' : 'border-gray-300 text-gray-700'}`}>
            {when.chip}
          </span>
          {event.type && <span className="font-medium text-gray-600">{pretty(event.type)}</span>}
        </p>
      </div>
    </article>
  );
}

function RestaurantHubCard({ restaurant }) {
  const tier = tierOf(restaurant.priceTier);
  const image = thingImage(restaurant);
  const cuisine = (restaurant.cuisines || []).slice(0, 2).map(pretty).join(' & ');
  const place = [restaurant.destination?.name, restaurant.neighbourhood].filter(Boolean).join(', ');
  const detail = [cuisine, place, tier ? `${tier.label} ${tier.marks}` : ''].filter(Boolean).join(' · ');

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card">
      <Link to={`/things-to-do/restaurants/${restaurant.slug}`} className="block h-40 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
        {image ? (
          <OptimizedImage
            src={image}
            alt=""
            width={640}
            height={360}
            widths={[640, 960]}
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gray-200" />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="font-display text-lg font-medium text-primary-900">
          <Link to={`/things-to-do/restaurants/${restaurant.slug}`} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
            {restaurant.name}
          </Link>
        </h3>
        {detail && <p className="text-sm text-gray-700">{detail}</p>}
      </div>
    </article>
  );
}

const ThingsToDoHub = () => {
  const features = useFeatures();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [where, setWhere] = useState('');
  const [month, setMonth] = useState(String(currentMonthColombo()));
  const [category, setCategory] = useState('ALL');
  const summary = useAsync((signal) => getThingsToDoSummary({ month }, signal), [month]);
  const places = useAsync((signal) => listThingsDestinations(signal), []);
  usePageMeta({
    title: 'Things to do in Sri Lanka | Sea & Tea',
    description: 'Curated seasonal adventures, wildlife safaris, and island journeys guided by verified locals.',
    canonical: '/things-to-do'
  });

  const destinations = places.data && places.data.length ? places.data : DESTINATIONS;
  const whereOptions = [...destinations].sort((a, b) => a.name.localeCompare(b.name));
  const activities = (summary.data?.inSeasonActivities || []).filter((activity) => (
    category === 'ALL' || activity.category === category
  ));
  const shownActivities = activities.slice(0, 8);
  const events = (summary.data?.upcomingEvents || []).slice(0, 3);
  const restaurants = (summary.data?.featuredRestaurants || []).slice(0, 4);
  const placeGroups = groupPlaces(destinations);
  const selectedMonth = summary.data?.month || month;
  const activeFilter = HUB_FILTERS.find((item) => item.id === category);

  const search = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const text = query.trim();
    if (text) params.set('q', text);
    if (where) params.set('destination', where);
    if (month) params.set('month', month);
    navigate(`/things-to-do/activities${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <div className="min-w-0">
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <HeroWaves />
        <div className="relative mx-auto w-full max-w-5xl px-6 py-16 text-center sm:px-6 sm:py-20">
          <p className="inline-flex rounded-full border border-teal-300/40 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-100">
            Explore Sri Lanka
          </p>
          <h1 className="font-display mx-auto mt-5 w-full max-w-3xl text-4xl font-medium leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Things to Do <span className="block sm:inline">in Sri Lanka</span>
          </h1>
          <p className="mx-auto mt-4 w-full max-w-xl text-sm leading-relaxed text-primary-100 sm:text-lg">
            Curated seasonal adventures, wildlife safaris, and island journeys guided by verified locals.
          </p>
          <form
            className="keep-light mx-auto mt-8 flex w-full min-w-0 flex-col gap-1 rounded-3xl bg-white p-2 text-left shadow-[0_16px_40px_rgba(2,6,23,0.28)] sm:flex-row sm:items-center sm:rounded-full sm:p-1.5"
            onSubmit={search}
          >
            <label className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 px-3">
              <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="sr-only">Search activities</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className={`${fieldClass} min-w-0 placeholder:text-gray-400`}
                placeholder="Search activities (e.g. diving, hiking, surfing...)"
              />
            </label>
            <label className="flex min-h-[48px] min-w-0 items-center gap-2 border-t border-gray-200 px-3 sm:w-48 sm:shrink-0 sm:border-l sm:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">Where?</span>
                <select value={where} onChange={(event) => setWhere(event.target.value)} className={fieldClass} aria-label="Where?">
                  <option value="">All regions</option>
                  {whereOptions.map((place) => (
                    <option key={place.slug} value={place.slug}>{place.name}</option>
                  ))}
                </select>
              </span>
            </label>
            <label className="flex min-h-[48px] min-w-0 items-center gap-2 border-t border-gray-200 px-3 sm:w-40 sm:shrink-0 sm:border-l sm:border-t-0">
              <Calendar className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">Month</span>
                <select id="hub-month" value={month} onChange={(event) => setMonth(event.target.value)} className={fieldClass} aria-label="Month">
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index + 1} value={index + 1}>{monthName(index + 1)}</option>
                  ))}
                </select>
              </span>
            </label>
            <button
              type="submit"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              Search Activities
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {summary.error && <ErrorState onRetry={summary.reload} />}

        <section aria-labelledby="in-season-heading">
          <h2 id="in-season-heading" className="font-display text-3xl font-medium text-primary-900 sm:text-4xl">
            In Season in {monthName(selectedMonth)}
          </h2>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
            {coastSeasonLine(selectedMonth)}
          </p>
          <div className="mt-5 flex max-w-full gap-2 overflow-x-auto pb-1" role="toolbar" aria-label="Filter activities by category">
            {HUB_FILTERS.map((item) => {
              const selected = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategory(item.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
                    selected
                      ? 'bg-teal-600 text-white'
                      : 'border border-gray-200 bg-white text-gray-700 hover:border-teal-600 hover:text-teal-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {summary.loading && !summary.data && <div className="mt-6"><SkeletonGrid /></div>}
          {summary.data && shownActivities.length > 0 && (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {shownActivities.map((activity) => (
                  <ActivityHubCard key={activity.slug} activity={activity} month={selectedMonth} />
                ))}
              </div>
              {activities.length > shownActivities.length && (
                <p className="mt-4">
                  <Link className="text-sm font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-300" to={`/things-to-do/activities?month=${selectedMonth}&inSeason=true`}>
                    See all in-season activities
                  </Link>
                </p>
              )}
            </>
          )}
          {summary.data && shownActivities.length === 0 && (
            <p className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center text-gray-700">
              {category === 'ALL'
                ? `Nothing is listed in season for ${monthName(selectedMonth)}.`
                : `No ${activeFilter?.label || 'matching'} activities are in season in ${monthName(selectedMonth)}.`}
              {' '}
              <Link
                className="font-semibold text-teal-700 underline dark:text-teal-300"
                to={category === 'ALL'
                  ? '/things-to-do/activities'
                  : `/things-to-do/activities/category/${categorySlug(category)}`}
              >
                Browse activities
              </Link>
            </p>
          )}
        </section>

        {features.events && <section aria-labelledby="events-heading">
          <div className="flex items-end justify-between gap-4">
            <h2 id="events-heading" className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              Coming up: cultural festivals & events
            </h2>
            <Link className="inline-flex shrink-0 items-center text-sm font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-300" to="/events">
              View all events
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {summary.data && events.length > 0 && (
            <div className="mt-5 grid gap-4 lg:grid-cols-3">
              {events.map((event) => <EventHubCard key={event.slug} event={event} />)}
            </div>
          )}
          {summary.data && events.length === 0 && (
            <p className="mt-4 text-sm text-gray-700">No upcoming events are published for this month.</p>
          )}
        </section>}

        <section aria-labelledby="dining-heading">
          <h2 id="dining-heading" className="font-display text-3xl font-medium text-primary-900 sm:text-4xl">
            Eat Well: Authentic Sri Lankan Dining
          </h2>
          <p className="mt-2 text-gray-700">Discover authentic local flavors, from street food to fine dining.</p>
          {summary.data && restaurants.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {restaurants.map((restaurant) => (
                <RestaurantHubCard key={restaurant.slug} restaurant={restaurant} />
              ))}
            </div>
          )}
          {summary.data && restaurants.length === 0 && (
            <p className="mt-4 text-sm text-gray-700">
              Dining picks will show here once restaurants are published.{' '}
              <Link className="font-semibold text-teal-700 underline dark:text-teal-300" to="/things-to-do/restaurants">Browse restaurants</Link>
            </p>
          )}
        </section>

        <section aria-labelledby="places-heading">
          <h2 id="places-heading" className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            Explore by place · Destination directory
          </h2>
          <div className="mt-6 space-y-5">
            {placeGroups.map((group) => (
              <div key={group.key} className="grid gap-2 sm:grid-cols-[12rem_1fr] sm:items-baseline sm:gap-6">
                <h3 className="text-sm font-semibold text-primary-900">{group.label}</h3>
                <ul className="flex flex-wrap gap-x-4 gap-y-2">
                  {group.places.map((place) => (
                    <li key={place.slug}>
                      <Link
                        to={`/things-to-do/in/${place.slug}`}
                        className="text-sm text-gray-700 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:hover:text-teal-300"
                      >
                        {place.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card sm:grid sm:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
            <h2 className="font-display text-2xl font-medium text-primary-900 sm:text-3xl">
              Not sure where to begin? Message a verified local guide.
            </h2>
            <p className="mt-3 max-w-md text-sm text-gray-700">
              Connect directly with certified Sri Lankan experts for custom itineraries.
            </p>
            <Link
              to="/guides"
              className="mt-6 inline-flex w-fit items-center rounded-full bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              Browse Local Guides
            </Link>
          </div>
          <div className="relative h-52 sm:h-full sm:min-h-[220px]">
            <OptimizedImage
              src="/images/slider/beach-unawatuna.jpg"
              alt=""
              width={960}
              height={640}
              widths={[640, 960]}
              sizes="(min-width: 640px) 40vw, 100vw"
              className="h-full w-full object-cover"
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export function categoryHeading(slug) {
  return categoryBySlug(slug);
}

export default ThingsToDoHub;
