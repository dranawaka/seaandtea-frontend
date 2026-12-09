import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { REGIONS, TOUR_CATEGORIES } from '../data/destinations';

const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function localDateInputValue(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const fieldClass = 'w-full appearance-none bg-transparent py-1 text-sm text-ink focus:outline-none';

const SearchBar = ({ onSubmit, className = '' }) => {
  const navigate = useNavigate();
  const [regionSlug, setRegionSlug] = useState('');
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState('');
  const [category, setCategory] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (category) params.set('category', category);
    if (guests) params.set('guests', guests);
    if (onSubmit) onSubmit();

    const region = REGIONS.find((item) => item.slug === regionSlug);
    if (region && region.destinations.length > 1) {
      navigate(`/destinations/${region.slug}${params.toString() ? `?${params}` : ''}`);
      return;
    }
    if (region?.destinations?.[0]) params.set('destination', region.destinations[0]);
    navigate(`/tours${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <form
      onSubmit={submit}
      className={`keep-light flex flex-col gap-1 rounded-3xl bg-white p-2 shadow-[0_10px_30px_rgba(8,18,32,0.18)] sm:flex-row sm:items-stretch sm:gap-0 sm:rounded-full sm:p-1.5 ${className}`}
    >
      <label className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2 sm:px-4">
        <MapPin className="h-5 w-5 shrink-0 text-primary-800" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-800">Location / Region</span>
          <select
            value={regionSlug}
            onChange={(event) => setRegionSlug(event.target.value)}
            className={fieldClass}
            aria-label="Location or region"
          >
            <option value="">Anywhere in Sri Lanka</option>
            {REGIONS.map((region) => (
              <option key={region.slug} value={region.slug}>{region.name}</option>
            ))}
          </select>
        </span>
      </label>

      <label className="flex min-w-0 flex-1 items-center gap-3 border-t border-gray-200 px-3 py-2 sm:border-l sm:border-t-0 sm:px-4">
        <Calendar className="h-5 w-5 shrink-0 text-primary-800" aria-hidden="true" />
        <span className="relative min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-800">Dates</span>
          <input
            type="date"
            value={date}
            min={localDateInputValue()}
            onChange={(event) => setDate(event.target.value)}
            className={`${fieldClass} hero-date`}
            aria-label="Dates"
          />
        </span>
      </label>

      <label className="flex min-w-0 flex-1 items-center gap-3 border-t border-gray-200 px-3 py-2 sm:border-l sm:border-t-0 sm:px-4">
        <Users className="h-5 w-5 shrink-0 text-primary-800" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-800">Guests / Category</span>
          <span className="flex min-w-0 gap-2">
            <select
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className={`${fieldClass} w-[4.5rem] shrink-0`}
              aria-label="Guests"
            >
              <option value="">Any</option>
              {GUEST_OPTIONS.map((count) => (
                <option key={count} value={String(count)}>{count}</option>
              ))}
            </select>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className={`${fieldClass} min-w-0 flex-1`}
              aria-label="Category"
            >
              <option value="">Any category</option>
              {TOUR_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </span>
        </span>
      </label>

      <button
        type="submit"
        className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-accent-400 px-7 py-3 text-base font-semibold text-primary-900 transition-colors duration-200 hover:bg-accent-500 sm:mt-0 sm:self-center"
      >
        <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
        Search
      </button>
    </form>
  );
};

export default SearchBar;
