import React from 'react';
import { CalendarDays, Check, Image as ImageIcon, MapPin, Ticket, User } from 'lucide-react';
import EventCoverEditor from './EventCoverEditor';
import EventOccurrencesEditor from './EventOccurrencesEditor';
import SourcesEditor from './SourcesEditor';
import EventPhotos from './EventPhotos';
import { EVENT_TYPES, RECURRENCE, TRADITIONS, pretty, slugify } from '../../thingstodo/utils/labels';
import { monthName } from '../../thingstodo/utils/season';

const inputClass = 'mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-gray-900';
const ORGANISER_TYPES = ['TEMPLE', 'FESTIVAL_ORGANISER', 'SPORTS_BODY', 'VENUE', 'COMMUNITY', 'OTHER'];

const Field = ({ id, label, children, error, className = '' }) => (
  <label className={`block text-sm font-medium text-gray-900 ${className}`} htmlFor={id}>
    {label}
    {children}
    {error && <span id={`${id}-error`} className="mt-1 block text-sm text-red-700">{error}</span>}
  </label>
);

const Card = ({ id, icon: Icon, title, hint, children }) => (
  <section id={id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
    <div className="mb-4 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand text-primary-800">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-display text-lg text-gray-900">{title}</h2>
        {hint && <p className="text-sm text-gray-600">{hint}</p>}
      </div>
    </div>
    <div className="space-y-4">{children}</div>
  </section>
);

function MonthOptions() {
  return (
    <>
      <option value="">Not set</option>
      {Array.from({ length: 12 }, (_, index) => (
        <option key={index + 1} value={index + 1}>{monthName(index + 1)}</option>
      ))}
    </>
  );
}

const EventFields = ({
  form,
  set,
  errors,
  places,
  savedId,
  token,
  saving,
  hasSource,
  markVerified,
  onMarkVerified,
  onDraft,
  onPublish
}) => {
  const checks = [
    { label: 'Event title', done: Boolean((form.name || '').trim()) },
    { label: 'Start date & time', done: (form.occurrences || []).some((item) => item.startDate) },
    { label: 'Venue or location', done: Boolean(form.venueName || form.destinationSlug || form.islandWide) },
    { label: 'Organiser', done: Boolean((form.organizerName || '').trim()) },
    { label: 'Category, story, or program', done: Boolean(form.type && (form.summary || form.description)) }
  ];
  const completion = Math.round((checks.filter((item) => item.done).length / checks.length) * 100);
  const steps = [
    ['#event-basics', '1', 'Event basics'],
    ['#when-where', '2', 'When & where'],
    ['#tickets', '3', 'Tickets'],
    ['#organiser', '4', 'Organiser'],
    ['#photos', '5', 'Photos']
  ];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        <nav className="flex flex-wrap gap-2 rounded-full bg-white p-2 text-sm shadow-sm ring-1 ring-black/5" aria-label="Event sections">
          {steps.map(([href, number, label]) => (
            <a key={href} href={href} className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-gray-800 hover:bg-sand">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-800 text-xs font-semibold text-white">{number}</span>
              {label}
            </a>
          ))}
        </nav>

        <Card id="event-basics" icon={CalendarDays} title="Event information" hint="What visitors see on the calendar and the event page">
          <Field id="thing-title" label="Event title" error={errors.title}>
            <input id="thing-title" aria-describedby={errors.title ? 'thing-title-error' : undefined} className={inputClass} placeholder="e.g. Ravenz 2.0" value={form.name || ''} onChange={(event) => {
              const value = event.target.value;
              set('name', value);
              if (!form.slug) set('slug', slugify(value));
            }} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="thing-type" label="Category">
              <select id="thing-type" className={inputClass} value={form.type} onChange={(event) => set('type', event.target.value)}>
                {EVENT_TYPES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
              </select>
            </Field>
            <Field id="thing-tradition" label="Tradition">
              <select id="thing-tradition" className={inputClass} value={form.tradition} onChange={(event) => set('tradition', event.target.value)}>
                {TRADITIONS.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
              </select>
            </Field>
          </div>
          <Field id="thing-summary" label="Hero tagline" error={errors.summary}>
            <input id="thing-summary" className={inputClass} maxLength={300} placeholder="Short line under the title" value={form.summary || ''} onChange={(event) => set('summary', event.target.value)} />
          </Field>
          <Field id="thing-slug" label="Slug" error={errors.slug}>
            <input id="thing-slug" aria-describedby={errors.slug ? 'thing-slug-error' : undefined} className={inputClass} value={form.slug} onChange={(event) => set('slug', event.target.value)} />
          </Field>
          <Field id="thing-description" label="Description">
            <textarea id="thing-description" className={inputClass} rows={6} placeholder="What to expect, dress, parking, and who it is for" value={form.description || ''} onChange={(event) => set('description', event.target.value)} />
          </Field>
          <p className="text-sm text-gray-600">Status: {pretty(form.status || 'DRAFT')}{form.slug ? <> · <a className="underline" href={`/events/${form.slug}`} target="_blank" rel="noreferrer">Open public page</a></> : null}</p>
        </Card>

        <Card id="when-where" icon={CalendarDays} title="Date, time and time zone" hint="Start and end are stored in Asia/Colombo, then shown in the visitor’s local time when it differs">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="thing-recurrence" label="Recurrence">
              <select id="thing-recurrence" className={inputClass} value={form.recurrenceType} onChange={(event) => set('recurrenceType', event.target.value)}>
                {RECURRENCE.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
              </select>
            </Field>
            <Field id="thing-duration" label="Typical duration (days)">
              <input id="thing-duration" className={inputClass} type="number" min="1" value={form.typicalDurationDays ?? ''} onChange={(event) => set('typicalDurationDays', event.target.value)} />
            </Field>
            <Field id="thing-typical-start" label="Typical start month">
              <select id="thing-typical-start" className={inputClass} value={form.typicalStartMonth || ''} onChange={(event) => set('typicalStartMonth', event.target.value)}>
                <MonthOptions />
              </select>
            </Field>
            <Field id="thing-typical-end" label="Typical end month">
              <select id="thing-typical-end" className={inputClass} value={form.typicalEndMonth || ''} onChange={(event) => set('typicalEndMonth', event.target.value)}>
                <MonthOptions />
              </select>
            </Field>
          </div>
          <Field id="thing-poya" label="Poya name">
            <input id="thing-poya" className={inputClass} value={form.poyaName || ''} onChange={(event) => set('poyaName', event.target.value)} />
          </Field>
          <EventOccurrencesEditor occurrences={form.occurrences || []} error={errors.occurrences} onChange={(occurrences) => set('occurrences', occurrences)} />
        </Card>

        <Card icon={MapPin} title="Venue and address" hint="Shown on the map and the event page">
          <Field id="thing-destination" label="Destination" error={errors.destinationSlug}>
            <select id="thing-destination" className={inputClass} value={form.destinationSlug} onChange={(event) => set('destinationSlug', event.target.value)}>
              <option value="">Choose</option>
              {places.map((place) => <option key={place.slug} value={place.slug}>{place.name}</option>)}
              {form.destinationSlug && !places.some((place) => place.slug === form.destinationSlug) && (
                <option value={form.destinationSlug}>{form.destinationSlug}</option>
              )}
            </select>
          </Field>
          <Field id="thing-venue" label="Venue name">
            <input id="thing-venue" className={inputClass} placeholder="e.g. Chill Bay Restaurant" value={form.venueName || ''} onChange={(event) => set('venueName', event.target.value)} />
          </Field>
          <Field id="thing-venue-address" label="Street address">
            <input id="thing-venue-address" className={inputClass} value={form.venueAddress || ''} onChange={(event) => set('venueAddress', event.target.value)} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-900">
            <input type="checkbox" checked={Boolean(form.islandWide)} onChange={(event) => set('islandWide', event.target.checked)} />
            Held across the island
          </label>
          <Field id="thing-map" label="Map query">
            <input id="thing-map" className={inputClass} value={form.mapQuery || ''} onChange={(event) => set('mapQuery', event.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="thing-latitude" label="Latitude">
              <input id="thing-latitude" className={inputClass} type="number" step="any" value={form.latitude ?? ''} onChange={(event) => set('latitude', event.target.value)} />
            </Field>
            <Field id="thing-longitude" label="Longitude">
              <input id="thing-longitude" className={inputClass} type="number" step="any" value={form.longitude ?? ''} onChange={(event) => set('longitude', event.target.value)} />
            </Field>
          </div>
        </Card>

        <Card id="tickets" icon={Ticket} title="Tickets and pricing" hint="How much it costs, and where to get tickets">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="thing-free" label="Price">
              <select id="thing-free" className={inputClass} value={form.free === true || form.free === 'true' ? 'true' : form.free === false || form.free === 'false' ? 'false' : ''} onChange={(event) => set('free', event.target.value)}>
                <option value="">Price not published</option>
                <option value="true">Free</option>
                <option value="false">Ticketed</option>
              </select>
            </Field>
            <Field id="thing-price-from" label="Price from">
              <input id="thing-price-from" className={inputClass} type="number" value={form.priceFrom ?? ''} onChange={(event) => set('priceFrom', event.target.value)} />
            </Field>
            <Field id="thing-currency" label="Currency">
              <input id="thing-currency" className={inputClass} maxLength={3} value={form.priceCurrency || ''} onChange={(event) => set('priceCurrency', event.target.value.toUpperCase())} />
            </Field>
            <Field id="thing-price-note" label="Price note">
              <input id="thing-price-note" className={inputClass} value={form.priceNote || ''} onChange={(event) => set('priceNote', event.target.value)} />
            </Field>
          </div>
          <p className="text-sm text-gray-600">Add the organiser’s https ticket link on each date above. The public page opens it in a new tab and says tickets are sold by the organiser, not Sea &amp; Tea.</p>
        </Card>

        <Card id="organiser" icon={User} title="Organiser" hint="Shown on the event page. Phone and email are not stored here.">
          <Field id="thing-organiser" label="Display name">
            <input id="thing-organiser" className={inputClass} value={form.organizerName || ''} onChange={(event) => set('organizerName', event.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="thing-organiser-type" label="Organiser type">
              <select id="thing-organiser-type" className={inputClass} value={form.organizerType || ''} onChange={(event) => set('organizerType', event.target.value)}>
                <option value="">Not set</option>
                {ORGANISER_TYPES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
              </select>
            </Field>
            <Field id="thing-organiser-url" label="Organiser URL (https)">
              <input id="thing-organiser-url" className={inputClass} placeholder="https://" value={form.organizerUrl || ''} onChange={(event) => set('organizerUrl', event.target.value)} />
            </Field>
          </div>
          <Field id="thing-official" label="Official URL">
            <input id="thing-official" className={inputClass} placeholder="https://" value={form.officialUrl || ''} onChange={(event) => set('officialUrl', event.target.value)} />
          </Field>
        </Card>

        <Card id="photos" icon={ImageIcon} title="Photos" hint="Up to 8 photos. Size changes how large each one is on the page. A click shows the whole photo.">
          <EventCoverEditor
            url={form.heroImageUrl}
            alt={form.heroImageAlt}
            focusX={form.heroFocusX ?? 50}
            focusY={form.heroFocusY ?? 50}
            displayWidth={(form.images || []).find((photo) => photo.url === form.heroImageUrl)?.displayWidth || 100}
            onChange={(heroFocusX, heroFocusY) => {
              set('heroFocusX', heroFocusX);
              set('heroFocusY', heroFocusY);
            }}
          />
          <EventPhotos form={form} set={set} savedId={savedId} token={token} />
        </Card>

        <Card icon={CalendarDays} title="Good to know" hint="Etiquette, crowds, and the lines search engines use">
          <Field id="thing-etiquette" label="Etiquette note">
            <textarea id="thing-etiquette" className={inputClass} rows={3} value={form.etiquetteNote || ''} onChange={(event) => set('etiquetteNote', event.target.value)} />
          </Field>
          <Field id="thing-crowd" label="Crowd note">
            <textarea id="thing-crowd" className={inputClass} rows={3} value={form.crowdNote || ''} onChange={(event) => set('crowdNote', event.target.value)} />
          </Field>
          <Field id="thing-tags" label="Tags">
            <input id="thing-tags" className={inputClass} value={form.tags || ''} onChange={(event) => set('tags', event.target.value)} placeholder="procession, family-friendly" />
          </Field>
          <Field id="thing-seo-title" label="SEO title">
            <input id="thing-seo-title" className={inputClass} maxLength={120} value={form.seoTitle || ''} onChange={(event) => set('seoTitle', event.target.value)} />
          </Field>
          <Field id="thing-seo-description" label="SEO description">
            <textarea id="thing-seo-description" className={inputClass} maxLength={300} rows={3} value={form.seoDescription || ''} onChange={(event) => set('seoDescription', event.target.value)} />
          </Field>
        </Card>

        <Card icon={Check} title="Sources" hint="A published event needs at least one https source">
          <SourcesEditor sources={form.sources || []} onChange={(sources) => set('sources', sources)} />
          {errors.sources && <p className="text-sm text-red-700">{errors.sources}</p>}
          <label className="flex items-center gap-2 text-sm text-gray-900">
            <input type="checkbox" checked={markVerified} onChange={(event) => onMarkVerified(event.target.checked)} />
            Mark as verified today
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-outline min-h-[44px]" disabled={saving} onClick={onDraft}>Save draft</button>
            <button type="submit" className="btn-primary min-h-[44px]" disabled={saving}>Save</button>
            <button type="button" className="btn-primary min-h-[44px]" disabled={saving || !hasSource} onClick={onPublish}>Publish</button>
          </div>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-lg text-gray-900">Your progress</h2>
          <p className="mt-3 text-sm text-gray-600">Completion</p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
            <div className="h-full bg-primary-800" style={{ width: `${completion}%` }} />
          </div>
          <p className="mt-1 text-right text-sm font-semibold text-gray-900">{completion}%</p>
          <ul className="mt-3 space-y-2">
            {checks.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-sm text-gray-800">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${item.done ? 'border-primary-800 bg-primary-800 text-white' : 'border-gray-300'}`}>
                  {item.done && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                {item.label}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-lg text-gray-900">Tips for a great event page</h2>
          <ul className="mt-3 space-y-3 text-sm text-gray-700">
            <li><span className="font-semibold text-gray-900">Use Sri Lanka time.</span> Enter the clock time as printed for Asia/Colombo.</li>
            <li><span className="font-semibold text-gray-900">Confirm a date with a source.</span> A confirmed occurrence needs a start date and an https link.</li>
            <li><span className="font-semibold text-gray-900">Set the cover crop.</span> Drag the photo so the subject stays in the wide frame.</li>
            <li><span className="font-semibold text-gray-900">Be specific.</span> Parking, dress, and crowd notes answer the questions people ask.</li>
          </ul>
        </section>
      </aside>
    </div>
  );
};

export default EventFields;
