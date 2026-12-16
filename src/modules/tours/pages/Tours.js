import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ActivityCard from '../../../shared/components/ActivityCard';
import { leadFromSearch } from '../../guide-chat/guideChat';
import { DESTINATIONS, TOUR_CATEGORIES } from '../../../shared/data/destinations';
import { searchTours, getWishlist, addWishlist, removeWishlist } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { PAGES } from '../../../shared/seo/publicPages';

const SORTS = [
  { id: 'bookings', label: 'Popular' },
  { id: 'rating', label: 'Top rated' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'newest', label: 'Newest' }
];

const Tours = () => {
  const features = useFeatures();
  usePageMeta({
    title: PAGES.tours.title,
    description: PAGES.tours.description,
    canonical: PAGES.tours.path,
    image: PAGES.tours.image
  });
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tours, setTours] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(new Set());
  const [page, setPage] = useState(Number(searchParams.get('page') || 0));

  const q = searchParams.get('q') || '';
  const destination = searchParams.get('destination') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'bookings';
  const date = searchParams.get('date') || '';
  const guests = searchParams.get('guests') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const operator = (features.agencies && searchParams.get('operator')) || '';
  const lead = leadFromSearch(searchParams, { enquiries: features.enquiries });

  useEffect(() => {
    setPage(Number(searchParams.get('page') || 0));
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const sortBy = sort === 'price-asc' || sort === 'price-desc' ? 'price' : sort === 'newest' ? 'createdAt' : sort;
    const sortDirection = sort === 'price-asc' ? 'asc' : 'desc';
    setLoading(true);
    searchTours({
      searchTerm: q || undefined,
      destination: destination || undefined,
      category: category || undefined,
      maxPrice: maxPrice || undefined,
      sortBy,
      sortDirection,
      page,
      size: 12
    }).then((data) => {
      if (cancelled) return;
      setTours(data.content || []);
      setTotal(data.totalElements || 0);
      setError('');
    }).catch((err) => {
      if (!cancelled) {
        setTours([]);
        setError(err.message || 'Could not load tours');
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [q, destination, category, sort, maxPrice, page]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSaved(new Set());
      return;
    }
    getWishlist(token).then((items) => setSaved(new Set((items || []).map((item) => item.id)))).catch(() => setSaved(new Set()));
  }, [isAuthenticated, token]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const toggleSave = async (tourId) => {
    if (!token) {
      sessionStorage.setItem('postLoginPath', `/tours?${searchParams.toString()}`);
      navigate('/login');
      return;
    }
    const next = new Set(saved);
    if (next.has(tourId)) {
      await removeWishlist(tourId, token);
      next.delete(tourId);
    } else {
      await addWishlist(tourId, token);
      next.add(tourId);
    }
    setSaved(next);
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl md:text-4xl font-medium text-primary-900">
            {destination || q || 'Experiences in Sri Lanka'}
          </h1>
          <p className="text-ink/70 mt-1">{loading ? 'Looking for tours…' : `${total} experiences`}</p>
          {(date || guests) && (
            <p className="text-sm text-primary-700 mt-1">
              {date ? `Date to share with the guide: ${date}` : ''}
              {date && guests ? ' · ' : ''}
              {guests ? `${guests} ${Number(guests) === 1 ? 'guest' : 'guests'}` : ''}
            </p>
          )}
          {lead && (
            <section className="mt-4 rounded-2xl border border-primary-200 bg-primary-50 p-4" aria-label="Custom trip">
              <p className="font-semibold text-primary-900">Custom trip: {lead.summary}</p>
              <p className="mt-1 text-sm text-ink/80">
                {lead.guideName
                  ? `${lead.guideName} is a verified guide. The message is ready to send. Payment is arranged directly with them, in USD or LKR.`
                  : 'Browse verified guides, then message one on Sea & Tea. Payment is arranged directly, in USD or LKR.'}
              </p>
              <Link className="btn-primary mt-3 inline-flex min-h-[44px] items-center" to={lead.messageHref}>
                {lead.guideName ? `Message ${lead.guideName}` : 'Browse verified guides'}
              </Link>
            </section>
          )}
        </div>
        <div className="grid lg:grid-cols-4 gap-8">
          <aside className="card-modern p-5 h-fit space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Destination</label>
              <select className="input-field" value={destination} onChange={(event) => updateParam('destination', event.target.value)}>
                <option value="">Anywhere</option>
                {DESTINATIONS.map((place) => <option key={place.slug} value={place.name}>{place.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Category</label>
              <select className="input-field" value={category} onChange={(event) => updateParam('category', event.target.value)}>
                <option value="">All</option>
                {TOUR_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Max price (USD)</label>
              <select className="input-field" value={maxPrice} onChange={(event) => updateParam('maxPrice', event.target.value)}>
                <option value="">Any</option>
                <option value="50">Under $50</option>
                <option value="100">Under $100</option>
                <option value="200">Under $200</option>
              </select>
              <p className="mt-1 text-sm text-ink">Compared with the US dollar price stored on each tour.</p>
            </div>
            {features.agencies && <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Operator</label>
              <select className="input-field" value={operator} onChange={(event) => updateParam('operator', event.target.value)}>
                <option value="">Guides and agencies</option>
                <option value="guide">Guides</option>
                <option value="agency">Agencies</option>
              </select>
            </div>}
            <button type="button" className="text-sm font-semibold text-primary-700" onClick={() => setSearchParams({ ...(date ? { date } : {}), ...(guests ? { guests } : {}) })}>
              Clear filters
            </button>
          </aside>
          <div className="lg:col-span-3">
            <div className="flex justify-end mb-4">
              <select className="input-field w-auto" value={sort} onChange={(event) => updateParam('sort', event.target.value)} aria-label="Sort tours">
                {SORTS.filter((item) => features.reviews || item.id !== 'rating').map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
            {error && <p className="text-red-600 mb-4">{error}</p>}
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" /></div>
            ) : tours.filter((tour) => operator === 'agency' ? (tour.ownerType === 'AGENCY' || tour.agencyName) : operator === 'guide' ? (!tour.ownerType || tour.ownerType === 'GUIDE') : true).length === 0 ? (
              <div className="card-modern p-10 text-center text-gray-600">No experiences match those filters.</div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {tours.filter((tour) => operator === 'agency' ? (tour.ownerType === 'AGENCY' || tour.agencyName) : operator === 'guide' ? (!tour.ownerType || tour.ownerType === 'GUIDE') : true).map((tour) => (
                  <ActivityCard key={tour.id} tour={tour} date={date} guests={guests} saved={saved.has(tour.id)} onToggleSave={toggleSave} />
                ))}
              </div>
            )}
            {total > 12 && (
              <div className="flex justify-center gap-3 mt-8">
                <button type="button" className="btn-outline" disabled={page === 0} onClick={() => updateParam('page', String(page - 1))}>Previous</button>
                <button type="button" className="btn-outline" disabled={(page + 1) * 12 >= total} onClick={() => updateParam('page', String(page + 1))}>Next</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tours;
