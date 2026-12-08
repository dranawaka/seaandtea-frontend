import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AdminShell from '../components/AdminShell';
import EventOccurrencesEditor from '../components/EventOccurrencesEditor';
import MonthPicker from '../components/MonthPicker';
import SourcesEditor from '../components/SourcesEditor';
import ImagePicker from '../../../shared/components/ImagePicker';
import { useAuth } from '../../../shared/context/AuthContext';
import {
  adminCreateThing,
  adminGetThing,
  adminSetThingStatus,
  adminUpdateThing,
  listThingsDestinations,
  uploadThingImage
} from '../../../shared/config/api';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_REGIONS,
  CUISINES,
  DIFFICULTIES,
  DIETARY,
  EVENT_TYPES,
  PRICE_TIERS,
  RECURRENCE,
  TRADITIONS,
  pretty,
  slugify
} from '../../thingstodo/utils/labels';
import { monthName } from '../../thingstodo/utils/season';

const blank = (type) => {
  const shared = { slug: '', summary: '', description: '', destinationSlug: '', heroImageUrl: '', seoTitle: '', seoDescription: '', needsVerification: '', status: 'DRAFT', sources: [], latitude: '', longitude: '' };
  if (type === 'events') {
    return {
      ...shared,
      name: '',
      type: 'CULTURAL',
      tradition: 'SECULAR',
      recurrenceType: 'TYPICAL_MONTH',
      typicalStartMonth: '',
      typicalEndMonth: '',
      typicalDurationDays: '',
      poyaName: '',
      venueName: '',
      venueAddress: '',
      mapQuery: '',
      islandWide: false,
      organizerName: '',
      organizerUrl: '',
      organizerType: '',
      priceNote: '',
      priceFrom: '',
      priceCurrency: '',
      tags: '',
      heroImageAlt: '',
      heroImageCredit: '',
      officialUrl: '',
      etiquetteNote: '',
      crowdNote: '',
      free: '',
      occurrences: []
    };
  }
  if (type === 'restaurants') {
    return { ...shared, name: '', cuisines: [], priceTier: 'MID', addressLine: '', neighbourhood: '', phone: '', openingHoursText: '', dietary: [], googlePlaceId: '', guideTip: '', reservationsEmail: '' };
  }
  return { ...shared, title: '', category: 'HIKING', region: 'HILL_COUNTRY', yearRound: false, difficulty: 'ALL_LEVELS', seasonMonths: [], peakMonths: [], seasonNote: '', feesNote: '', responsibleTravelNote: '', officialUrl: '', seasonalAlternativeSlug: '' };
};

function dateOnly(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function fromEntity(type, entity) {
  const sources = (entity.sources || []).map((source) => ({ url: source.url, label: source.label || '', kind: source.kind || 'PRIMARY' }));
  const destinationSlug = entity.destination?.slug || entity.destinationSlug || '';
  const base = { ...blank(type), ...entity, destinationSlug, sources, heroImageUrl: entity.heroImageUrl || '' };
  if (type === 'activities') {
    const rows = entity.seasonMonths || [];
    const objects = rows.length > 0 && typeof rows[0] === 'object';
    base.seasonMonths = objects ? rows.filter((row) => row.inSeason !== false).map((row) => row.month) : rows;
    base.peakMonths = objects ? rows.filter((row) => row.peak).map((row) => row.month) : (entity.peakMonths || []);
    base.seasonalAlternativeSlug = entity.seasonalAlternativeSlug || '';
  }
  if (type === 'events') {
    base.occurrences = (entity.occurrences || []).map((item) => ({
      id: item.id,
      year: item.year,
      startDate: dateOnly(item.startDate),
      endDate: dateOnly(item.endDate),
      startTime: item.startTime ? String(item.startTime).slice(0, 5) : '',
      endTime: item.endTime ? String(item.endTime).slice(0, 5) : '',
      timeNote: item.timeNote || '',
      previousStartDate: dateOnly(item.previousStartDate),
      dateStatus: item.dateStatus,
      statusSourceUrl: item.statusSourceUrl || '',
      ticketUrl: item.ticketUrl || '',
      ticketNote: item.ticketNote || '',
      notes: item.notes || ''
    }));
    base.tags = Array.isArray(entity.tags) ? entity.tags.join(', ') : (entity.tags || '');
  }
  if (type === 'restaurants') {
    base.cuisines = entity.cuisines || [];
    base.dietary = entity.dietary || [];
  }
  return base;
}

function coordinate(value) {
  if (value === '' || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function payload(type, form) {
  const sources = (form.sources || []).filter((source) => source.url).map((source) => ({ url: source.url, label: source.label, kind: source.kind || 'PRIMARY' }));
  const shared = {
    slug: form.slug,
    summary: form.summary,
    description: form.description,
    destinationSlug: form.destinationSlug,
    heroImageUrl: form.heroImageUrl || null,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
    needsVerification: form.needsVerification,
    status: form.status || 'DRAFT',
    sources,
    latitude: coordinate(form.latitude),
    longitude: coordinate(form.longitude)
  };
  if (type === 'events') {
    return {
      ...shared,
      name: form.name,
      type: form.type,
      tradition: form.tradition,
      recurrenceType: form.recurrenceType,
      typicalStartMonth: form.typicalStartMonth ? Number(form.typicalStartMonth) : null,
      typicalEndMonth: form.typicalEndMonth ? Number(form.typicalEndMonth) : null,
      typicalDurationDays: form.typicalDurationDays === '' || form.typicalDurationDays == null ? null : Number(form.typicalDurationDays),
      poyaName: form.poyaName || null,
      venueName: form.venueName,
      venueAddress: form.venueAddress || null,
      mapQuery: form.mapQuery || null,
      islandWide: Boolean(form.islandWide),
      organizerName: form.organizerName || null,
      organizerUrl: form.organizerUrl || null,
      organizerType: form.organizerType || null,
      priceNote: form.priceNote || null,
      priceFrom: form.priceFrom === '' || form.priceFrom == null ? null : Number(form.priceFrom),
      priceCurrency: form.priceCurrency || null,
      tags: String(form.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean),
      heroImageAlt: form.heroImageAlt || null,
      heroImageCredit: form.heroImageCredit || null,
      officialUrl: form.officialUrl,
      etiquetteNote: form.etiquetteNote,
      crowdNote: form.crowdNote,
      free: form.free === '' || form.free == null ? null : form.free === true || form.free === 'true',
      occurrences: (form.occurrences || []).map((item) => ({
        ...item,
        year: Number(item.year),
        startDate: item.startDate || null,
        endDate: item.endDate || null,
        startTime: item.startTime || null,
        endTime: item.endTime || null,
        previousStartDate: item.previousStartDate || null,
        ticketNote: item.ticketNote || null,
        timeNote: item.timeNote || null
      }))
    };
  }
  if (type === 'restaurants') {
    return {
      ...shared,
      name: form.name,
      cuisines: form.cuisines || [],
      priceTier: form.priceTier,
      addressLine: form.addressLine,
      neighbourhood: form.neighbourhood,
      phone: form.phone,
      openingHoursText: form.openingHoursText,
      dietary: form.dietary || [],
      googlePlaceId: form.googlePlaceId,
      guideTip: form.guideTip,
      reservationsEmail: form.reservationsEmail
    };
  }
  return {
    ...shared,
    title: form.title,
    category: form.category,
    region: form.region,
    yearRound: Boolean(form.yearRound),
    difficulty: form.difficulty,
    seasonMonths: form.seasonMonths || [],
    peakMonths: form.peakMonths || [],
    seasonNote: form.seasonNote,
    feesNote: form.feesNote,
    responsibleTravelNote: form.responsibleTravelNote,
    officialUrl: form.officialUrl,
    seasonalAlternativeSlug: form.seasonalAlternativeSlug
  };
}

const Field = ({ id, label, children, error }) => (
  <label className="block text-sm font-medium text-gray-900" htmlFor={id}>
    {label}
    {children}
    {error && <span id={`${id}-error`} className="mt-1 block text-sm text-red-700">{error}</span>}
  </label>
);

const inputClass = 'mt-1 w-full rounded-md border border-gray-300 px-3 py-2';

const AdminThingEdit = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isNew = !id || id === 'new';
  const [form, setForm] = useState(() => blank(type));
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [markVerified, setMarkVerified] = useState(false);
  const [savedId, setSavedId] = useState(isNew ? null : id);

  useEffect(() => {
    listThingsDestinations().then(setPlaces).catch(() => setPlaces([]));
  }, []);

  useEffect(() => {
    if (isNew) return undefined;
    let active = true;
    adminGetThing(type, id, token)
      .then((entity) => {
        if (!active) return;
        if (!entity) {
          setMessage('Item not found.');
          return;
        }
        setForm(fromEntity(type, entity));
      })
      .catch((error) => {
        if (error.status === 401) {
          sessionStorage.setItem('postLoginPath', window.location.pathname);
          navigate('/login');
          return;
        }
        if (active) setMessage('The item could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, isNew, navigate, token, type]);

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const title = type === 'activities' ? form.title : form.name;
  const hasSource = (form.sources || []).some((source) => source.url);

  const validate = (publishing) => {
    const next = {};
    if (!title) next.title = 'A name is required';
    if (!form.slug || !/^[a-z0-9-]{1,120}$/.test(form.slug)) next.slug = 'Use lowercase letters, numbers and hyphens';
    if (!form.destinationSlug) next.destinationSlug = 'Choose a destination';
    if ((form.summary || '').length > 300) next.summary = 'Summary must be 300 characters or fewer';
    (form.occurrences || []).forEach((item) => {
      if (item.dateStatus === 'CONFIRMED' && !item.startDate) next.occurrences = 'A confirmed occurrence needs a start date';
      if (item.startDate && item.endDate && item.startDate > item.endDate) next.occurrences = 'The start date must be on or before the end date';
    });
    if (publishing && !hasSource) next.sources = 'Add at least one source before publishing';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async (publishing) => {
    if (!validate(publishing)) return;
    setSaving(true);
    setMessage('');
    try {
      const body = payload(type, { ...form, status: publishing ? form.status : (form.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT') });
      if (!publishing) body.status = 'DRAFT';
      const saved = isNew && !savedId
        ? await adminCreateThing(type, body, token)
        : await adminUpdateThing(type, savedId || id, body, token);
      const nextId = saved?.id || savedId || id;
      setSavedId(nextId);
      if (publishing) {
        await adminSetThingStatus(type, nextId, { status: 'PUBLISHED', markVerified }, token);
      } else if (markVerified) {
        await adminSetThingStatus(type, nextId, { status: body.status || 'DRAFT', markVerified: true }, token);
      }
      setMessage(publishing ? 'Published.' : 'Saved as draft.');
      if (isNew) navigate(`/admin/things-to-do/${type}/${nextId}/edit`, { replace: true });
    } catch (error) {
      if (error.status === 401) {
        sessionStorage.setItem('postLoginPath', window.location.pathname);
        navigate('/login');
        return;
      }
      setMessage(error.status === 409 ? 'That slug is already used.' : 'The item could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title={isNew ? 'New item' : 'Edit item'} description={pretty(type)}>
      <Link to="/admin/things-to-do" className="mb-4 inline-flex items-center text-sm font-semibold text-primary-800">
        <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" /> Back
      </Link>
      {loading ? <p>Loading…</p> : (
        <form className="space-y-4 rounded-xl bg-white p-5" onSubmit={(event) => { event.preventDefault(); save(false); }}>
          {message && <p className="text-sm text-gray-900" role="status">{message}</p>}
          {form.needsVerification && <p className="rounded-md bg-amber-100 px-3 py-2 text-sm text-gray-900">{form.needsVerification}</p>}
          <Field id="thing-title" label={type === 'activities' ? 'Title' : 'Name'} error={errors.title}>
            <input id="thing-title" aria-describedby={errors.title ? 'thing-title-error' : undefined} className={inputClass} value={title || ''} onChange={(event) => {
              const value = event.target.value;
              set(type === 'activities' ? 'title' : 'name', value);
              if (!form.slug) set('slug', slugify(value));
            }} />
          </Field>
          <Field id="thing-slug" label="Slug" error={errors.slug}>
            <input id="thing-slug" aria-describedby={errors.slug ? 'thing-slug-error' : undefined} className={inputClass} value={form.slug} onChange={(event) => set('slug', event.target.value)} />
          </Field>
          <Field id="thing-destination" label="Destination" error={errors.destinationSlug}>
            <select id="thing-destination" className={inputClass} value={form.destinationSlug} onChange={(event) => set('destinationSlug', event.target.value)}>
              <option value="">Choose</option>
              {places.map((place) => <option key={place.slug} value={place.slug}>{place.name}</option>)}
            </select>
          </Field>
          <Field id="thing-summary" label="Summary" error={errors.summary}>
            <textarea id="thing-summary" className={inputClass} maxLength={300} value={form.summary || ''} onChange={(event) => set('summary', event.target.value)} />
          </Field>
          <Field id="thing-description" label="Description">
            <textarea id="thing-description" className={inputClass} rows={8} value={form.description || ''} onChange={(event) => set('description', event.target.value)} />
          </Field>
          {type === 'activities' && (
            <>
              <Field id="thing-category" label="Category">
                <select id="thing-category" className={inputClass} value={form.category} onChange={(event) => set('category', event.target.value)}>
                  {ACTIVITY_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </Field>
              <Field id="thing-region" label="Region">
                <select id="thing-region" className={inputClass} value={form.region} onChange={(event) => set('region', event.target.value)}>
                  {ACTIVITY_REGIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </Field>
              <Field id="thing-difficulty" label="Difficulty">
                <select id="thing-difficulty" className={inputClass} value={form.difficulty || ''} onChange={(event) => set('difficulty', event.target.value)}>
                  {DIFFICULTIES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
                </select>
              </Field>
              <label className="flex items-center gap-2 text-sm text-gray-900">
                <input type="checkbox" checked={Boolean(form.yearRound)} onChange={(event) => set('yearRound', event.target.checked)} />
                Year round
              </label>
              <MonthPicker seasonMonths={form.seasonMonths || []} peakMonths={form.peakMonths || []} onChange={(next) => setForm((current) => ({ ...current, ...next }))} />
            </>
          )}
          {type === 'events' && (
            <>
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
              <Field id="thing-organiser" label="Organiser name">
                <input id="thing-organiser" className={inputClass} value={form.organizerName || ''} onChange={(event) => set('organizerName', event.target.value)} />
              </Field>
              <Field id="thing-organiser-type" label="Organiser type">
                <select id="thing-organiser-type" className={inputClass} value={form.organizerType || ''} onChange={(event) => set('organizerType', event.target.value)}>
                  <option value="">Not set</option>
                  {['TEMPLE', 'FESTIVAL_ORGANISER', 'SPORTS_BODY', 'VENUE', 'COMMUNITY', 'OTHER'].map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
                </select>
              </Field>
              <Field id="thing-organiser-url" label="Organiser URL (https)">
                <input id="thing-organiser-url" className={inputClass} value={form.organizerUrl || ''} onChange={(event) => set('organizerUrl', event.target.value)} />
              </Field>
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
              <Field id="thing-tags" label="Tags">
                <input id="thing-tags" className={inputClass} value={form.tags || ''} onChange={(event) => set('tags', event.target.value)} placeholder="procession, family-friendly" />
              </Field>
              <Field id="thing-alt" label="Cover alt text">
                <input id="thing-alt" className={inputClass} value={form.heroImageAlt || ''} onChange={(event) => set('heroImageAlt', event.target.value)} />
              </Field>
              <Field id="thing-credit" label="Cover credit">
                <input id="thing-credit" className={inputClass} value={form.heroImageCredit || ''} onChange={(event) => set('heroImageCredit', event.target.value)} />
              </Field>
              {form.slug && <a className="text-sm underline" href={`/events/${form.slug}`} target="_blank" rel="noreferrer">Open public page</a>}
              <Field id="thing-official" label="Official URL">
                <input id="thing-official" className={inputClass} value={form.officialUrl || ''} onChange={(event) => set('officialUrl', event.target.value)} />
              </Field>
              <Field id="thing-etiquette" label="Etiquette note">
                <textarea id="thing-etiquette" className={inputClass} rows={3} value={form.etiquetteNote || ''} onChange={(event) => set('etiquetteNote', event.target.value)} />
              </Field>
              <Field id="thing-crowd" label="Crowd note">
                <textarea id="thing-crowd" className={inputClass} rows={3} value={form.crowdNote || ''} onChange={(event) => set('crowdNote', event.target.value)} />
              </Field>
              <Field id="thing-latitude" label="Latitude">
                <input id="thing-latitude" className={inputClass} type="number" step="any" value={form.latitude ?? ''} onChange={(event) => set('latitude', event.target.value)} />
              </Field>
              <Field id="thing-longitude" label="Longitude">
                <input id="thing-longitude" className={inputClass} type="number" step="any" value={form.longitude ?? ''} onChange={(event) => set('longitude', event.target.value)} />
              </Field>
              <Field id="thing-seo-title" label="SEO title">
                <input id="thing-seo-title" className={inputClass} maxLength={120} value={form.seoTitle || ''} onChange={(event) => set('seoTitle', event.target.value)} />
              </Field>
              <Field id="thing-seo-description" label="SEO description">
                <textarea id="thing-seo-description" className={inputClass} maxLength={300} rows={3} value={form.seoDescription || ''} onChange={(event) => set('seoDescription', event.target.value)} />
              </Field>
              <EventOccurrencesEditor occurrences={form.occurrences || []} error={errors.occurrences} onChange={(occurrences) => set('occurrences', occurrences)} />
            </>
          )}
          {type === 'restaurants' && (
            <>
              <Field id="thing-tier" label="Price tier">
                <select id="thing-tier" className={inputClass} value={form.priceTier} onChange={(event) => set('priceTier', event.target.value)}>
                  {PRICE_TIERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </Field>
              <Field id="thing-cuisine" label="Cuisine">
                <select id="thing-cuisine" className={inputClass} value={(form.cuisines || [])[0] || ''} onChange={(event) => set('cuisines', event.target.value ? [event.target.value] : [])}>
                  <option value="">Choose</option>
                  {CUISINES.map((item) => <option key={item} value={item}>{pretty(item)}</option>)}
                </select>
              </Field>
              <div className="flex flex-wrap gap-2">
                {DIETARY.map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2 text-sm text-gray-900">
                    <input type="checkbox" checked={(form.dietary || []).includes(value)} onChange={() => {
                      const current = form.dietary || [];
                      set('dietary', current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
                    }} />
                    {label}
                  </label>
                ))}
              </div>
              <Field id="thing-address" label="Address">
                <input id="thing-address" className={inputClass} value={form.addressLine || ''} onChange={(event) => set('addressLine', event.target.value)} />
              </Field>
              <Field id="thing-phone" label="Phone">
                <input id="thing-phone" className={inputClass} value={form.phone || ''} onChange={(event) => set('phone', event.target.value)} />
              </Field>
            </>
          )}
          <SourcesEditor sources={form.sources || []} onChange={(sources) => set('sources', sources)} />
          {errors.sources && <p className="text-sm text-red-700">{errors.sources}</p>}
          <ImagePicker
            value={form.heroImageUrl ? [form.heroImageUrl] : []}
            onChange={(urls) => set('heroImageUrl', urls[0] || '')}
            maxFiles={1}
            enableUpload={Boolean(savedId)}
            onUpload={savedId ? (file) => uploadThingImage(type, savedId, file, token) : null}
            label="Image"
          />
          <label className="flex items-center gap-2 text-sm text-gray-900">
            <input type="checkbox" checked={markVerified} onChange={(event) => setMarkVerified(event.target.checked)} />
            Mark as verified today
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-outline min-h-[44px]" disabled={saving}>Save as draft</button>
            <button type="button" className="btn-primary min-h-[44px]" disabled={saving || !hasSource} onClick={() => save(true)}>Publish</button>
          </div>
        </form>
      )}
    </AdminShell>
  );
};

export default AdminThingEdit;
