import React from 'react';
import EventCoverEditor from './EventCoverEditor';
import EventOccurrencesEditor from './EventOccurrencesEditor';
import ImagePicker from '../../../shared/components/ImagePicker';
import { uploadThingImage } from '../../../shared/config/api';
import { EVENT_TYPES, RECURRENCE, TRADITIONS, pretty } from '../../thingstodo/utils/labels';
import { monthName } from '../../thingstodo/utils/season';

const inputClass = 'mt-1 w-full rounded-md border border-gray-300 px-3 py-2';

const Field = ({ id, label, children, error }) => (
  <label className="block text-sm font-medium text-gray-900" htmlFor={id}>
    {label}
    {children}
    {error && <span id={`${id}-error`} className="mt-1 block text-sm text-red-700">{error}</span>}
  </label>
);

const Section = ({ title, children }) => (
  <section className="space-y-4 border-t border-gray-200 pt-4">
    <h2 className="font-display text-xl text-gray-900">{title}</h2>
    {children}
  </section>
);

const ORGANISER_TYPES = ['TEMPLE', 'FESTIVAL_ORGANISER', 'SPORTS_BODY', 'VENUE', 'COMMUNITY', 'OTHER'];

const EventFields = ({ form, set, errors, savedId, token }) => (
  <>
    <Section title="Cover">
      <EventCoverEditor
        url={form.heroImageUrl}
        alt={form.heroImageAlt}
        focusX={form.heroFocusX ?? 50}
        focusY={form.heroFocusY ?? 50}
        onChange={(heroFocusX, heroFocusY) => {
          set('heroFocusX', heroFocusX);
          set('heroFocusY', heroFocusY);
        }}
      />
      <ImagePicker
        value={form.heroImageUrl ? [form.heroImageUrl] : []}
        onChange={(urls) => set('heroImageUrl', urls[0] || '')}
        maxFiles={1}
        enableUpload={Boolean(savedId)}
        onUpload={savedId ? (file) => uploadThingImage('events', savedId, file, token) : null}
        label="Image file"
        helpText="Upload a photo or paste a URL. Site images such as /images/events/… are kept."
      />
      <Field id="thing-alt" label="Cover alt text">
        <input id="thing-alt" className={inputClass} value={form.heroImageAlt || ''} onChange={(event) => set('heroImageAlt', event.target.value)} />
      </Field>
      <Field id="thing-credit" label="Cover credit">
        <input id="thing-credit" className={inputClass} value={form.heroImageCredit || ''} onChange={(event) => set('heroImageCredit', event.target.value)} />
      </Field>
    </Section>
    <Section title="Details">
      <p className="text-sm text-gray-700">Status: {pretty(form.status || 'DRAFT')}</p>
      <Field id="thing-type" label="Type">
        <select id="thing-type" className={inputClass} value={form.type} onChange={(event) => set('type', event.target.value)}>
          {EVENT_TYPES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
        </select>
      </Field>
      <Field id="thing-tradition" label="Tradition">
        <select id="thing-tradition" className={inputClass} value={form.tradition} onChange={(event) => set('tradition', event.target.value)}>
          {TRADITIONS.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
        </select>
      </Field>
      <Field id="thing-recurrence" label="Recurrence">
        <select id="thing-recurrence" className={inputClass} value={form.recurrenceType} onChange={(event) => set('recurrenceType', event.target.value)}>
          {RECURRENCE.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
        </select>
      </Field>
      {form.slug && <a className="text-sm underline" href={`/events/${form.slug}`} target="_blank" rel="noreferrer">Open public page</a>}
    </Section>
    <Section title="When">
      <Field id="thing-typical-start" label="Typical start month">
        <select id="thing-typical-start" className={inputClass} value={form.typicalStartMonth || ''} onChange={(event) => set('typicalStartMonth', event.target.value)}>
          <option value="">Not set</option>
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index + 1} value={index + 1}>{monthName(index + 1)}</option>
          ))}
        </select>
      </Field>
      <Field id="thing-typical-end" label="Typical end month">
        <select id="thing-typical-end" className={inputClass} value={form.typicalEndMonth || ''} onChange={(event) => set('typicalEndMonth', event.target.value)}>
          <option value="">Not set</option>
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index + 1} value={index + 1}>{monthName(index + 1)}</option>
          ))}
        </select>
      </Field>
      <Field id="thing-duration" label="Typical duration (days)">
        <input id="thing-duration" className={inputClass} type="number" min="1" value={form.typicalDurationDays ?? ''} onChange={(event) => set('typicalDurationDays', event.target.value)} />
      </Field>
      <Field id="thing-poya" label="Poya name">
        <input id="thing-poya" className={inputClass} value={form.poyaName || ''} onChange={(event) => set('poyaName', event.target.value)} />
      </Field>
      <EventOccurrencesEditor occurrences={form.occurrences || []} error={errors.occurrences} onChange={(occurrences) => set('occurrences', occurrences)} />
    </Section>
    <Section title="Place">
      <Field id="thing-venue" label="Venue name">
        <input id="thing-venue" className={inputClass} value={form.venueName || ''} onChange={(event) => set('venueName', event.target.value)} />
      </Field>
      <Field id="thing-venue-address" label="Venue address">
        <input id="thing-venue-address" className={inputClass} value={form.venueAddress || ''} onChange={(event) => set('venueAddress', event.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-gray-900">
        <input type="checkbox" checked={Boolean(form.islandWide)} onChange={(event) => set('islandWide', event.target.checked)} />
        Held across the island
      </label>
      <Field id="thing-map" label="Map query">
        <input id="thing-map" className={inputClass} value={form.mapQuery || ''} onChange={(event) => set('mapQuery', event.target.value)} />
      </Field>
      <Field id="thing-latitude" label="Latitude">
        <input id="thing-latitude" className={inputClass} type="number" step="any" value={form.latitude ?? ''} onChange={(event) => set('latitude', event.target.value)} />
      </Field>
      <Field id="thing-longitude" label="Longitude">
        <input id="thing-longitude" className={inputClass} type="number" step="any" value={form.longitude ?? ''} onChange={(event) => set('longitude', event.target.value)} />
      </Field>
    </Section>
    <Section title="Tickets and organiser">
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
      <Field id="thing-organiser" label="Organiser name">
        <input id="thing-organiser" className={inputClass} value={form.organizerName || ''} onChange={(event) => set('organizerName', event.target.value)} />
      </Field>
      <Field id="thing-organiser-type" label="Organiser type">
        <select id="thing-organiser-type" className={inputClass} value={form.organizerType || ''} onChange={(event) => set('organizerType', event.target.value)}>
          <option value="">Not set</option>
          {ORGANISER_TYPES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
        </select>
      </Field>
      <Field id="thing-organiser-url" label="Organiser URL (https)">
        <input id="thing-organiser-url" className={inputClass} value={form.organizerUrl || ''} onChange={(event) => set('organizerUrl', event.target.value)} />
      </Field>
    </Section>
    <Section title="Notes">
      <Field id="thing-official" label="Official URL">
        <input id="thing-official" className={inputClass} value={form.officialUrl || ''} onChange={(event) => set('officialUrl', event.target.value)} />
      </Field>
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
    </Section>
  </>
);

export default EventFields;
