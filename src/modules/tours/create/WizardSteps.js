import { useCallback, useEffect, useState } from 'react';
import {
  CANCELLATION_TIERS,
  DIFFICULTIES,
  PICKUP_ZONES,
  SPOKEN_LANGUAGES,
  WEEKDAYS,
  assignRoles,
  catalogDestinations,
  categoryChoices,
  confirmed,
  coverIndex,
  durationWarning,
  emptyStop,
  fromUsd,
  moveStop,
  setAsStart,
  stepIssues,
  toUsd
} from './tourListing';
import RouteMap from './RouteMap';
import RouteTimeline from './RouteTimeline';
import { geocodePlace } from './routeGeo';
import { prepareTourImage, readImageSize } from './tourMedia';
import { uploadTourImageApi } from '../../../shared/config/api';
import EventTourLinks from '../../events/components/EventTourLinks';
import { formatLkr } from '../../../shared/data/destinations';

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink/50">{hint}</span>}
    </label>
  );
}

function Chips({ label, values, onChange, suggestions = [], placeholder }) {
  const [draft, setDraft] = useState('');
  const add = (value) => {
    const next = String(value || '').trim();
    if (!next || values.includes(next)) return;
    onChange([...values, next]);
    setDraft('');
  };
  return (
    <div>
      <p className="text-sm font-semibold text-ink">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((value) => (
          <button type="button" key={value} onClick={() => onChange(values.filter((item) => item !== value))} className="rounded-full bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-800">
            {value} ×
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input className="input-field" value={draft} placeholder={placeholder} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(draft); } }} />
        <button type="button" className="rounded-lg border px-3 text-sm font-semibold" onClick={() => add(draft)}>Add</button>
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestions.filter((item) => !values.includes(item)).map((item) => (
            <button type="button" key={item} onClick={() => add(item)} className="rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-ink/70">{item}</button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BasicInfoStep({ form, setForm }) {
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const categories = categoryChoices();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">1. Basic Information</h2>
        <p className="text-sm text-ink/60">Set your tour title, categories, destinations, and description.</p>
      </div>
      <Field label="Tour title" hint={`${form.title.length}/200`}>
        <input className="input-field" maxLength={200} value={form.title} onChange={(event) => set({ title: event.target.value })} />
      </Field>
      <Field label="Primary category">
        <select className="input-field" value={form.category} onChange={(event) => set({ category: event.target.value, categoryTags: form.categoryTags.filter((tag) => tag !== event.target.value) })}>
          <option value="">Choose a category</option>
          {categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </Field>
      <div>
        <p className="text-sm font-semibold text-ink">Additional tags</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.filter((item) => item.value !== form.category).map((item) => {
            const on = form.categoryTags.includes(item.value);
            return (
              <button type="button" key={item.value} onClick={() => set({ categoryTags: on ? form.categoryTags.filter((tag) => tag !== item.value) : [...form.categoryTags, item.value] })} className={`rounded-full px-3 py-1 text-sm font-semibold ${on ? 'bg-primary-800 text-white' : 'border border-gray-200 text-ink'}`}>
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      <Chips
        label="Destination route"
        values={form.destinations}
        suggestions={catalogDestinations()}
        placeholder="Add a catalog place"
        onChange={(destinations) => set({ destinations: destinations.filter((name) => catalogDestinations().includes(name)) })}
      />
      <Field label="Short summary" hint={`${form.summary.length}/150`}>
        <input className="input-field" maxLength={150} value={form.summary} onChange={(event) => set({ summary: event.target.value })} />
      </Field>
      <Field label="Description" hint={`${form.description.length}/2000`}>
        <textarea className="input-field min-h-40" maxLength={2000} value={form.description} onChange={(event) => set({ description: event.target.value })} />
      </Field>
      <Chips label="Traveler languages" values={form.languages} suggestions={SPOKEN_LANGUAGES} onChange={(languages) => set({ languages })} />
    </div>
  );
}

export function PricingStep({ form, setForm }) {
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const shown = fromUsd(form.price, form.currencyDisplay);
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">2. Details & Pricing</h2>
        <p className="text-sm text-ink/60">Prices are stored in USD. LKR and EUR are display amounts. Checkout charges the adult per-person price.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Duration (hours)">
          <input className="input-field" type="number" min="1" max="744" value={form.durationHours} onChange={(event) => set({ durationHours: event.target.value })} />
        </Field>
        <label className="mt-7 flex items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" checked={form.overnight} onChange={(event) => set({ overnight: event.target.checked })} />
          Multi-day / overnight tour
        </label>
        <Field label="Minimum travelers">
          <input className="input-field" type="number" min="1" value={form.minTravelers} onChange={(event) => set({ minTravelers: event.target.value })} />
        </Field>
        <Field label="Maximum travelers">
          <input className="input-field" type="number" min="1" max="50" value={form.maxGroupSize} onChange={(event) => set({ maxGroupSize: event.target.value })} />
        </Field>
      </div>
      <div className="flex gap-4 text-sm font-semibold">
        <label><input type="radio" checked={form.pricingModel === 'PER_PERSON'} onChange={() => set({ pricingModel: 'PER_PERSON' })} /> Per person</label>
        <label><input type="radio" checked={form.pricingModel === 'PRIVATE'} onChange={() => set({ pricingModel: 'PRIVATE' })} /> Private group flat rate</label>
      </div>
      <Field label={`Adult price (${form.currencyDisplay})`} hint={form.price ? `About ${formatLkr(form.price)}` : 'Stored in USD'}>
        <div className="flex gap-2">
          <input className="input-field" value={shown} onChange={(event) => set({ price: toUsd(event.target.value, form.currencyDisplay) })} />
          <select className="input-field max-w-28" value={form.currencyDisplay} onChange={(event) => set({ currencyDisplay: event.target.value })}>
            <option>USD</option>
            <option>LKR</option>
            <option>EUR</option>
          </select>
        </div>
      </Field>
      {form.pricingModel === 'PRIVATE' && (
        <Field label="Private group flat rate (USD, shown on the listing)">
          <input className="input-field" value={form.privatePrice} onChange={(event) => set({ privatePrice: event.target.value })} />
        </Field>
      )}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.childDiscountEnabled} onChange={(event) => set({ childDiscountEnabled: event.target.checked })} />
        Child discount
      </label>
      {form.childDiscountEnabled && (
        <Field label="Child price (USD)">
          <input className="input-field" value={form.childPrice} onChange={(event) => set({ childPrice: event.target.value })} />
        </Field>
      )}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.seasonalEnabled} onChange={(event) => set({ seasonalEnabled: event.target.checked })} />
        Peak-season rate
      </label>
      {form.seasonalEnabled && (
        <Field label="Peak season percent">
          <input className="input-field" type="number" value={form.seasonalPercent} onChange={(event) => set({ seasonalPercent: event.target.value })} />
        </Field>
      )}
      <div className="flex flex-wrap gap-4 text-sm">
        <label><input type="checkbox" checked={form.includeParkPermits} onChange={(event) => set({ includeParkPermits: event.target.checked })} /> Park permits in the base rate</label>
        <label><input type="checkbox" checked={form.includeTrainTickets} onChange={(event) => set({ includeTrainTickets: event.target.checked })} /> Train tickets in the base rate</label>
        <label><input type="checkbox" checked={form.includeBottledTea} onChange={(event) => set({ includeBottledTea: event.target.checked })} /> Bottled water and tea in the base rate</label>
      </div>
    </div>
  );
}

export function LogisticsStep({ form, setForm }) {
  const [focus, setFocus] = useState(form.routeStops[0]?.stopId || null);
  const warning = durationWarning(form.durationHours, form.routeStops);
  const updateStops = (routeStops) => setForm((current) => ({ ...current, routeStops }));
  const patchStop = (stopId, patch) => {
    updateStops(form.routeStops.map((stop) => (stop.stopId === stopId ? { ...stop, ...patch } : stop)));
  };

  const focused = form.routeStops.find((item) => item.stopId === focus);
  const geocodeKey = focused ? `${focused.stopId}|${focused.name}|${focused.formattedAddress}|${focused.pinConfirmed}|${focused.lat ?? ''}` : '';
  useEffect(() => {
    if (!focused || focused.pinConfirmed || focused.lat != null) return undefined;
    const query = focused.formattedAddress || focused.name;
    if (!query) return undefined;
    const stopId = focused.stopId;
    const handle = setTimeout(() => {
      geocodePlace(query).then((hit) => {
        if (!hit) return;
        setForm((current) => ({
          ...current,
          routeStops: current.routeStops.map((stop) => (
            stop.stopId === stopId && stop.lat == null
              ? { ...stop, lat: hit.lat, lng: hit.lng, formattedAddress: stop.formattedAddress || hit.formattedAddress }
              : stop
          ))
        }));
      }).catch(() => {});
    }, 700);
    return () => clearTimeout(handle);
    // geocodeKey already includes the stop fields this lookup uses.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geocodeKey]);

  const onDrag = useCallback((stopId, lat, lng) => {
    setForm((current) => ({
      ...current,
      routeStops: current.routeStops.map((stop) => (
        stop.stopId === stopId ? { ...stop, lat, lng, pinConfirmed: true } : stop
      ))
    }));
  }, [setForm]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">3. Logistics & Route</h2>
        <p className="text-sm text-ink/60">Stop 1 is the meeting point. Pickup and the booking cutoff use that departure in Asia/Colombo (UTC+5:30).</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {form.routeStops.map((stop, index) => (
            <div
              key={stop.stopId}
              draggable={index !== 0}
              onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                const from = Number(event.dataTransfer.getData('text/plain'));
                updateStops(moveStop(form.routeStops, from, index, form.roundTrip));
              }}
              className={`rounded-xl border p-3 ${focus === stop.stopId ? 'border-primary-600' : 'border-gray-200'}`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <button type="button" className="text-sm font-bold text-primary-800" onClick={() => setFocus(stop.stopId)}>
                  {index + 1}. {stop.role}
                </button>
                <span className="flex gap-1 text-xs">
                  {index > 0 && <button type="button" className="rounded border px-2 py-1" onClick={() => updateStops(moveStop(form.routeStops, index, index - 1, form.roundTrip))}>Up</button>}
                  {index < form.routeStops.length - 1 && index !== 0 && <button type="button" className="rounded border px-2 py-1" onClick={() => updateStops(moveStop(form.routeStops, index, index + 1, form.roundTrip))}>Down</button>}
                  {index > 0 && <button type="button" className="rounded border px-2 py-1" onClick={() => updateStops(setAsStart(form.routeStops, index, form.roundTrip))}>Set as start</button>}
                </span>
              </div>
              <input className="input-field mb-2" placeholder="Stop name" value={stop.name} onChange={(event) => patchStop(stop.stopId, { name: event.target.value })} onFocus={() => setFocus(stop.stopId)} />
              <input className="input-field mb-2" placeholder="Address" value={stop.formattedAddress} onChange={(event) => patchStop(stop.stopId, { formattedAddress: event.target.value, pinConfirmed: false, lat: null, lng: null })} onFocus={() => setFocus(stop.stopId)} />
              <input className="input-field mb-2" placeholder="Landmark note" value={stop.landmarkNote} onChange={(event) => patchStop(stop.stopId, { landmarkNote: event.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="input-field" type="number" placeholder="Arrival offset min" value={stop.arrivalOffsetMinutes} onChange={(event) => patchStop(stop.stopId, { arrivalOffsetMinutes: Number(event.target.value) })} />
                <input className="input-field" type="number" placeholder="Dwell min" value={stop.dwellMinutes} onChange={(event) => patchStop(stop.stopId, { dwellMinutes: Number(event.target.value) })} />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className={confirmed(stop) ? 'font-bold text-green-700' : 'text-amber-700'}>{confirmed(stop) ? 'Pin confirmed' : 'Pin not confirmed'}</span>
                <button type="button" className="font-bold text-primary-800" onClick={() => patchStop(stop.stopId, { pinConfirmed: stop.lat != null && stop.lng != null })} disabled={stop.lat == null}>Confirm pin</button>
              </div>
              {stop.role === 'END' && (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.roundTrip} onChange={(event) => setForm((current) => ({ ...current, roundTrip: event.target.checked, routeStops: assignRoles(current.routeStops, event.target.checked) }))} />
                  Same as starting point
                </label>
              )}
            </div>
          ))}
          <button type="button" className="text-sm font-bold text-primary-800" onClick={() => updateStops(assignRoles([...form.routeStops, emptyStop('WAYPOINT')], form.roundTrip))}>Add stop</button>
        </div>
        <RouteMap stops={form.routeStops} focusedId={focus} roundTrip={form.roundTrip} onFocus={setFocus} onDrag={onDrag} />
      </div>
      {warning && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{warning}</p>}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.hotelPickupEnabled} onChange={(event) => setForm((current) => ({ ...current, hotelPickupEnabled: event.target.checked }))} />
        Hotel pickup
      </label>
      {form.hotelPickupEnabled && (
        <>
          <Field label="Pickup window before the start (minutes)">
            <input className="input-field" type="number" min="30" max="60" value={form.pickupOffsetMinutes} onChange={(event) => setForm((current) => ({ ...current, pickupOffsetMinutes: event.target.value }))} />
          </Field>
          <Chips label="Pickup zones" values={form.pickupZones} suggestions={PICKUP_ZONES} onChange={(pickupZones) => setForm((current) => ({ ...current, pickupZones }))} />
        </>
      )}
      <div>
        <p className="text-sm font-semibold text-ink">Departure days</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => {
            const on = form.weekdays.includes(day);
            return <button type="button" key={day} onClick={() => setForm((current) => ({ ...current, weekdays: on ? current.weekdays.filter((item) => item !== day) : [...current.weekdays, day] }))} className={`rounded-full px-3 py-1 text-sm font-semibold ${on ? 'bg-primary-800 text-white' : 'border'}`}>{day}</button>;
          })}
        </div>
      </div>
      <Chips label="Start times (Asia/Colombo)" values={form.startTimes} placeholder="15:30" onChange={(startTimes) => setForm((current) => ({ ...current, startTimes }))} />
      <Chips label="Blackout dates" values={form.blackoutDates} placeholder="2026-12-25" onChange={(blackoutDates) => setForm((current) => ({ ...current, blackoutDates }))} />
      <Field label="Minimum booking lead time (hours before the start)">
        <select className="input-field" value={form.cutoffHours} onChange={(event) => setForm((current) => ({ ...current, cutoffHours: event.target.value }))}>
          {['6', '12', '24', '48', '72'].map((hours) => <option key={hours} value={hours}>{hours} hours before start</option>)}
        </select>
      </Field>
      <div className="grid gap-3 md:grid-cols-3">
        {CANCELLATION_TIERS.map((tier) => (
          <button type="button" key={tier.value} onClick={() => setForm((current) => ({ ...current, cancellationTier: tier.value }))} className={`rounded-xl border p-3 text-left ${form.cancellationTier === tier.value ? 'border-primary-700 bg-primary-50' : 'border-gray-200'}`}>
            <span className="block font-bold text-ink">{tier.label}</span>
            <span className="mt-1 block text-xs text-ink/70">{tier.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function HighlightsStep({ form, setForm }) {
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">4. Highlights & Inclusions</h2>
      </div>
      <Chips label="Highlights" values={form.highlights} onChange={(highlights) => set({ highlights })} />
      <Chips label="Included" values={form.includes} onChange={(includes) => set({ includes })} />
      <Chips label="Excluded" values={form.excludes} onChange={(excludes) => set({ excludes })} />
      <Chips label="What to bring" values={form.whatToBring} suggestions={['Temple dress code', 'Reef-safe sunscreen', 'Hat', 'Comfortable shoes']} onChange={(whatToBring) => set({ whatToBring })} />
      <Chips label="Spoken languages" values={form.languages} suggestions={SPOKEN_LANGUAGES} onChange={(languages) => set({ languages })} />
      <div className="grid gap-3 md:grid-cols-3">
        {DIFFICULTIES.map((item) => (
          <button type="button" key={item.value} onClick={() => set({ difficulty: item.value })} className={`rounded-xl border p-3 text-left ${form.difficulty === item.value ? 'border-primary-700 bg-primary-50' : 'border-gray-200'}`}>
            <span className="block font-bold">{item.label}</span>
            <span className="text-xs text-ink/60">{item.hint}</span>
          </button>
        ))}
      </div>
      <Field label="Accessibility notes">
        <textarea className="input-field min-h-24" value={form.accessibilityNotes} onChange={(event) => set({ accessibilityNotes: event.target.value })} />
      </Field>
    </div>
  );
}

export function MediaStep({ form, setForm, tourId, token, onEnsureId }) {
  const [notice, setNotice] = useState('');
  const images = form.images || [];
  const setImages = (next) => setForm((current) => ({ ...current, images: next }));

  const addFiles = async (files) => {
    setNotice('');
    const next = [...images];
    for (const file of files) {
      if (next.length >= 10) break;
      try {
        const prepared = await prepareTourImage(file);
        const id = tourId || await onEnsureId?.();
        if (!id) {
          setNotice('Add a title of at least 3 characters so the draft can store photos.');
          break;
        }
        const saved = await uploadTourImageApi(id, prepared.file, { isPrimary: next.length === 0, altText: '' }, token);
        const known = new Set(next.map((item) => item.url));
        const uploaded = (saved.images || []).find((image) => {
          const url = image.imageUrl || image.url;
          return url && !known.has(url);
        });
        const url = uploaded?.imageUrl || uploaded?.url || '';
        if (!url) continue;
        next.push({
          url,
          alt: '',
          cover: next.length === 0,
          width: prepared.width,
          height: prepared.height,
          tooSmall: prepared.tooSmall,
          portrait: prepared.portrait
        });
      } catch (error) {
        setNotice(error.message || 'Upload failed');
      }
    }
    setImages(next);
  };

  const addUrl = async (value) => {
    const url = value.trim();
    if (!url) return;
    const size = await readImageSize(url);
    setImages([...images, { url, alt: '', cover: images.length === 0, ...size }]);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">5. Images & Media</h2>
        <p className="text-sm text-ink/60">JPEG, PNG, or WebP. Cover photos should be landscape and at least 1200 × 800. Uploads are compressed and EXIF is removed.</p>
      </div>
      <label
        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-sand px-4 py-8 text-sm text-ink/70"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); addFiles([...event.dataTransfer.files]); }}
      >
        Drag photos here or browse
        <input className="hidden" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => addFiles([...event.target.files])} />
      </label>
      <UrlAdder onAdd={addUrl} />
      <div className="grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <div
            key={image.url}
            draggable
            onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const from = Number(event.dataTransfer.getData('text/plain'));
              const next = [...images];
              const [item] = next.splice(from, 1);
              next.splice(index, 0, item);
              setImages(next);
            }}
            className="rounded-xl border p-3"
          >
            <img src={image.url} alt={image.alt || ''} className="h-28 w-full rounded-lg object-cover" />
            <input className="input-field mt-2" placeholder="Alt text" value={image.alt} onChange={(event) => setImages(images.map((item, itemIndex) => itemIndex === index ? { ...item, alt: event.target.value } : item))} />
            <div className="mt-2 flex justify-between text-xs">
              <button type="button" className="font-bold text-primary-800" onClick={() => setImages(images.map((item, itemIndex) => ({ ...item, cover: itemIndex === index })))}>
                {coverIndex({ images }) === index ? 'Cover photo' : 'Set as cover'}
              </button>
              <button type="button" className="text-red-700" onClick={() => setImages(images.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
            </div>
            {image.tooSmall && <p className="mt-1 text-xs text-amber-700">Below 1200 × 800. Publishing stays blocked until this is replaced.</p>}
            {image.portrait && coverIndex({ images }) === index && <p className="mt-1 text-xs text-amber-700">Cover should be landscape.</p>}
          </div>
        ))}
      </div>
      <Field label="Video link">
        <input className="input-field" value={form.videoUrl} onChange={(event) => setForm((current) => ({ ...current, videoUrl: event.target.value }))} placeholder="https://" />
      </Field>
      {notice && <p className="text-sm text-red-700">{notice}</p>}
      <EventTourLinks tourId={tourId} />
    </div>
  );
}

function UrlAdder({ onAdd }) {
  const [value, setValue] = useState('');
  return (
    <div className="flex gap-2">
      <input className="input-field" placeholder="Paste an image URL" value={value} onChange={(event) => setValue(event.target.value)} />
      <button type="button" className="rounded-lg border px-3 text-sm font-semibold" onClick={() => { onAdd(value); setValue(''); }}>Add image</button>
    </div>
  );
}

export function ReviewStep({ form, setForm, gate, onJump }) {
  const warning = durationWarning(form.durationHours, form.routeStops);
  const groups = [1, 2, 3, 4, 5].map((step) => ({ step, issues: stepIssues(form, step) }));
  const ready = groups.every((group) => group.issues.length === 0) && form.guidelinesAccepted;
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">6. Review & Publish</h2>
      </div>
      <div className={`rounded-xl border px-4 py-3 text-sm ${ready ? 'border-green-200 bg-green-50 text-green-900' : 'border-amber-200 bg-amber-50 text-amber-950'}`}>
        {ready ? 'Ready to publish. Required sections are filled in.' : 'Some required details are still open.'}
      </div>
      {groups.map((group) => (
        <button type="button" key={group.step} onClick={() => onJump(group.step)} className="flex w-full items-start justify-between rounded-xl border border-gray-200 px-4 py-3 text-left">
          <span>
            <span className="block font-bold text-ink">Step {group.step}</span>
            {group.issues.length === 0 ? <span className="text-sm text-green-700">Ready</span> : group.issues.map((issue) => <span key={issue} className="block text-sm text-amber-800">{issue}</span>)}
          </span>
          <span className="text-sm font-bold text-primary-800">Edit</span>
        </button>
      ))}
      <div>
        <h3 className="font-bold text-ink">Route</h3>
        <div className="mt-2"><RouteTimeline stops={form.routeStops} /></div>
      </div>
      {warning && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{warning} You can still publish.</p>}
      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <label><input type="radio" checked={form.listingStatus !== 'PRIVATE'} onChange={() => setForm((current) => ({ ...current, listingStatus: gate.canPublish ? 'PUBLISHED' : 'PENDING_APPROVAL' }))} /> {gate.canPublish ? 'Publish now' : 'Submit for review'}</label>
        <label><input type="radio" checked={form.listingStatus === 'PRIVATE'} onChange={() => setForm((current) => ({ ...current, listingStatus: 'PRIVATE' }))} /> Save as private</label>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={form.guidelinesAccepted} onChange={(event) => setForm((current) => ({ ...current, guidelinesAccepted: event.target.checked }))} />
        I confirm this experience follows Sea & Tea guide quality guidelines.
      </label>
    </div>
  );
}
