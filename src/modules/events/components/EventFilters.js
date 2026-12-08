import React from 'react';
import { EVENT_TYPES, TRADITIONS, pretty } from '../../thingstodo/utils/labels';
import { Chip } from '../../thingstodo/components/FilterBar';

const WHEN = [
  ['upcoming', 'Upcoming'],
  ['next30', 'Next 30 days'],
  ['month', 'This month'],
  ['next3', 'Next 3 months'],
  ['year', 'This year'],
  ['pick', 'Pick a month']
];

const EventFilters = ({ values, destinations, onChange }) => (
  <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
    <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Search
      <input className="input-field mt-1" value={values.q || ''} onChange={(event) => onChange({ q: event.target.value })} />
    </label>
    <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Destination
      <select className="input-field mt-1" value={values.destination || ''} onChange={(event) => onChange({ destination: event.target.value })}>
        <option value="">Anywhere</option>
        {(destinations || []).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>
    </label>
    <fieldset>
      <legend className="text-sm font-semibold text-gray-900 dark:text-gray-100">When</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {WHEN.map(([id, label]) => (
          <Chip key={id} pressed={(values.when || 'upcoming') === id} onClick={() => onChange({ when: id })}>{label}</Chip>
        ))}
      </div>
      {values.when === 'pick' && (
        <label className="mt-2 block text-sm">Month
          <input className="input-field mt-1" type="month" value={values.month || ''} onChange={(event) => onChange({ month: event.target.value })} />
        </label>
      )}
    </fieldset>
    <fieldset>
      <legend className="text-sm font-semibold">Ticket price</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[['','Any'],['free','Free'],['paid','Paid']].map(([id, label]) => (
          <Chip key={label} pressed={(values.price || '') === id} onClick={() => onChange({ price: id })}>{label}</Chip>
        ))}
      </div>
    </fieldset>
    <fieldset>
      <legend className="text-sm font-semibold">Category</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        <Chip pressed={!values.type} onClick={() => onChange({ type: '' })}>All</Chip>
        {EVENT_TYPES.map((type) => (
          <Chip key={type} pressed={values.type === type} onClick={() => onChange({ type })}>{pretty(type)}</Chip>
        ))}
      </div>
    </fieldset>
    <fieldset>
      <legend className="text-sm font-semibold">Tradition</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {TRADITIONS.map((item) => (
          <Chip key={item} pressed={values.tradition === item} onClick={() => onChange({ tradition: values.tradition === item ? '' : item })}>{pretty(item)}</Chip>
        ))}
      </div>
    </fieldset>
    <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
      <input type="checkbox" checked={values.confirmed === '1'} onChange={(event) => onChange({ confirmed: event.target.checked ? '1' : '' })} />
      Dates confirmed only
    </label>
    <button type="button" className="btn-outline min-h-[44px]" onClick={() => onChange({ q: '', destination: '', when: '', month: '', price: '', type: '', tradition: '', tag: '', confirmed: '', page: '' })}>Clear filters</button>
  </form>
);

export default EventFilters;
