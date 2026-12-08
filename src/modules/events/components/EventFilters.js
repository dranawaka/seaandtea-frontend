import React from 'react';
import { Calendar, ChevronDown, Globe, Landmark, Leaf, MapPin, Newspaper, Search, Star, Users, UtensilsCrossed, X } from 'lucide-react';
import { EVENT_TYPES, TRADITIONS, pretty } from '../../thingstodo/utils/labels';

export const CLEARED_EVENT_FILTERS = {
  q: '',
  destination: '',
  when: '',
  month: '',
  price: '',
  type: '',
  tradition: '',
  tag: '',
  confirmed: ''
};

const WHEN = [
  ['', 'Any date'],
  ['next30', 'Next 30 days'],
  ['month', 'This month'],
  ['next3', 'Next 3 months'],
  ['year', 'This year'],
  ['pick', 'Pick a month']
];

const TYPE_ICONS = {
  '': Globe,
  RELIGIOUS_FESTIVAL: Landmark,
  CULTURAL: Star,
  LITERARY: Newspaper,
  MUSIC: Users,
  SPORT: Star,
  FOOD: UtensilsCrossed,
  SEASONAL: Leaf,
  OTHER: Globe
};

const fieldClass = 'w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm font-medium text-gray-800 outline-none transition hover:border-gray-300 focus:border-primary-500';

const EventFilters = ({ values, destinations, onChange }) => {
  const destinationName = (destinations || []).find((item) => item.slug === values.destination)?.name || values.destination;
  const whenLabel = WHEN.find(([id]) => id === (values.when || ''))?.[1] || values.when;
  const tags = [];
  if (values.q) tags.push({ key: 'q', label: `Search: “${values.q}”`, clear: { q: '' } });
  if (values.destination) tags.push({ key: 'destination', label: `Location: ${destinationName}`, clear: { destination: '' } });
  if (values.when) tags.push({ key: 'when', label: `Date: ${whenLabel}${values.when === 'pick' && values.month ? ` ${values.month}` : ''}`, clear: { when: '', month: '' } });
  if (values.type) tags.push({ key: 'type', label: pretty(values.type), clear: { type: '' } });
  if (values.tradition) tags.push({ key: 'tradition', label: pretty(values.tradition), clear: { tradition: '' } });
  if (values.price) tags.push({ key: 'price', label: values.price === 'free' ? 'Free' : 'Paid', clear: { price: '' } });
  if (values.confirmed === '1') tags.push({ key: 'confirmed', label: 'Dates confirmed', clear: { confirmed: '' } });
  if (values.tag) tags.push({ key: 'tag', label: `Tag: ${values.tag}`, clear: { tag: '' } });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            id="event-search"
            type="text"
            value={values.q || ''}
            placeholder="Search festivals, concerts, venues…"
            aria-label="Search events"
            className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-9 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 hover:bg-gray-100 focus:border-primary-500 focus:bg-white"
            onChange={(event) => onChange({ q: event.target.value })}
          />
          {values.q && (
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700" aria-label="Clear search" onClick={() => onChange({ q: '' })}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="relative sm:w-52">
          <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-700" />
          <select id="location-filter" aria-label="Location" className={fieldClass} value={values.destination || ''} onChange={(event) => onChange({ destination: event.target.value })}>
            <option value="">All locations</option>
            {(destinations || []).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        </div>
        <div className="relative sm:w-48">
          <Calendar aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-700" />
          <select id="date-filter" aria-label="Date" className={fieldClass} value={values.when || ''} onChange={(event) => onChange({ when: event.target.value, month: event.target.value === 'pick' ? values.month : '' })}>
            {WHEN.map(([id, label]) => <option key={id || 'any'} value={id}>{label}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        </div>
        {values.when === 'pick' && (
          <label className="text-sm font-medium text-gray-800 sm:w-40">
            <span className="sr-only">Month</span>
            <input className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm" type="month" value={values.month || ''} onChange={(event) => onChange({ month: event.target.value, when: 'pick' })} />
          </label>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">
        {[['', 'All'], ...EVENT_TYPES.map((type) => [type, pretty(type)])].map(([id, label]) => {
          const active = (values.type || '') === id;
          const Icon = TYPE_ICONS[id] || Globe;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition ${active ? 'bg-primary-900 text-white shadow-sm' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100'}`}
              onClick={() => onChange({ type: id })}
            >
              <Icon aria-hidden="true" className={`h-3.5 w-3.5 ${active ? 'text-accent-300' : 'text-gray-400'}`} />
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[['', 'Any price'], ['free', 'Free'], ['paid', 'Paid']].map(([id, label]) => {
          const active = (values.price || '') === id;
          return (
            <button key={label} type="button" aria-pressed={active} className={`min-h-[44px] rounded-full px-3 text-xs font-semibold ${active ? 'bg-primary-800 text-white' : 'border border-gray-200 bg-white text-gray-700'}`} onClick={() => onChange({ price: id })}>
              {label}
            </button>
          );
        })}
        {TRADITIONS.map((item) => {
          const active = values.tradition === item;
          return (
            <button key={item} type="button" aria-pressed={active} className={`min-h-[44px] rounded-full px-3 text-xs font-semibold ${active ? 'bg-primary-800 text-white' : 'border border-gray-200 bg-white text-gray-700'}`} onClick={() => onChange({ tradition: active ? '' : item })}>
              {pretty(item)}
            </button>
          );
        })}
        <label className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800">
          <input type="checkbox" checked={values.confirmed === '1'} onChange={(event) => onChange({ confirmed: event.target.checked ? '1' : '' })} />
          Dates confirmed only
        </label>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-primary-900">
            <span className="font-semibold">Active filters</span>
            {tags.map((tag) => (
              <button key={tag.key} type="button" className="inline-flex items-center gap-1 rounded-lg border border-primary-200 bg-white px-2.5 py-1 font-medium text-primary-800" onClick={() => onChange(tag.clear)}>
                {tag.label}
                <X aria-hidden="true" className="h-3 w-3" />
                <span className="sr-only">Remove {tag.label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="font-semibold text-primary-700 underline underline-offset-2" onClick={() => onChange(CLEARED_EVENT_FILTERS)}>
            Reset all
          </button>
        </div>
      )}
    </div>
  );
};

export default EventFilters;
