import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ActivityCard from '../../../shared/components/ActivityCard';
import OptimizedImage from '../../../shared/components/OptimizedImage';
import { destinationBySlug } from '../../../shared/data/destinations';
import { addWishlist, getWishlist, listThingsDestinations, removeWishlist, searchTours } from '../../../shared/config/api';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { useAuth } from '../../../shared/context/AuthContext';

const Destination = () => {
  const features = useFeatures();
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const place = destinationBySlug(slug);
  const date = searchParams.get('date') || '';
  const guests = searchParams.get('guests') || '';
  const category = searchParams.get('category') || '';
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(new Set());
  const [hasThings, setHasThings] = useState(false);

  useEffect(() => {
    if (!place) return undefined;
    let cancelled = false;
    setLoading(true);
    const names = place.destinations?.length ? place.destinations : [place.name];
    Promise.all(names.map((name) => (
      searchTours({ destination: name, category: category || undefined, sortBy: 'bookings', sortDirection: 'desc', size: 24 })
        .then((data) => data.content || [])
        .catch(() => [])
    ))).then((lists) => {
      if (cancelled) return;
      const seen = new Set();
      const merged = [];
      lists.flat().forEach((tour) => {
        if (!seen.has(tour.id)) {
          seen.add(tour.id);
          merged.push(tour);
        }
      });
      setTours(merged);
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [place, category]);

  useEffect(() => {
    if (!token) {
      setSaved(new Set());
      return;
    }
    getWishlist(token).then((items) => setSaved(new Set((items || []).map((item) => item.id)))).catch(() => setSaved(new Set()));
  }, [token]);

  useEffect(() => {
    if (!features.thingsToDo || !slug) return undefined;
    let cancelled = false;
    listThingsDestinations()
      .then((items) => {
        if (!cancelled) setHasThings((items || []).some((item) => item.slug === slug));
      })
      .catch(() => {
        if (!cancelled) setHasThings(false);
      });
    return () => { cancelled = true; };
  }, [slug, features.thingsToDo]);

  const toggleSave = async (tourId) => {
    if (!token) {
      sessionStorage.setItem('postLoginPath', `/destinations/${slug}`);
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

  if (!place) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold mb-3">Destination not found</h1>
        <Link to="/tours" className="btn-primary">Browse experiences</Link>
      </div>
    );
  }

  return (
    <div>
      <section className="relative h-72">
        <OptimizedImage
          src={place.image}
          alt={place.name}
          sizes="100vw"
          priority
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 text-white">
            <p className="text-sm uppercase tracking-wide">Sri Lanka</p>
            <h1 className="text-4xl md:text-5xl font-bold">{place.name}</h1>
          </div>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h2 className={`text-2xl font-bold ${date || guests ? 'mb-2' : 'mb-6'}`}>Things to do in {place.name}</h2>
        {(date || guests) && (
          <p className="mb-6 text-sm text-primary-700">
            {date ? `Date saved for booking: ${date}` : ''}
            {date && guests ? ' · ' : ''}
            {guests ? `${guests} ${Number(guests) === 1 ? 'guest' : 'guests'}` : ''}
          </p>
        )}
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" /></div>
        ) : tours.length === 0 ? (
          <p className="text-gray-600">No published tours in {place.name} yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tours.map((tour) => (
              <ActivityCard key={tour.id} tour={tour} date={date} guests={guests} saved={saved.has(tour.id)} onToggleSave={toggleSave} />
            ))}
          </div>
        )}
        {hasThings && (
          <section className="mt-10 rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-2xl font-bold">Events, activities and restaurants in {place.name}</h2>
            <Link to={`/things-to-do/in/${slug}`} className="mt-3 inline-flex font-semibold text-primary-800 underline">
              Browse the catalogue
            </Link>
          </section>
        )}
      </section>
    </div>
  );
};

export default Destination;
