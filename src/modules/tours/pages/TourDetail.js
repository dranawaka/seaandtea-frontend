import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Star, Calendar as CalendarIcon, Users, Clock, Check, X, Heart, Share2, Languages, ShieldCheck, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { API_CONFIG, buildApiUrl, getTourById, getTourReviews, getReviewsRating, submitReview, listBookings, getGuideProfileById, getTourAvailability, createBooking, getWishlist, addWishlist, removeWishlist } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { categoryLabel, destinationSummary, formatDuration, formatLkr, formatUsd, hasListedPrice, splitDestinations } from '../../../shared/data/destinations';
import { preferSriLankanPhoto } from '../../../shared/utils/imageUtils';
import ImagePicker from '../../../shared/components/ImagePicker';
import ItineraryMap, { buildItineraryStops, itineraryUsesWalking } from '../components/ItineraryMap';
import RouteMap from '../create/RouteMap';
import RouteTimeline from '../create/RouteTimeline';
import { MAX_TOUR_PHOTOS, galleryLayout, orderedPhotoUrls } from '../utils/tourPhotos';
import { absoluteAsset, CANONICAL_HOST, usePageMeta } from '../../../shared/hooks/usePageMeta';
import { breadcrumbJsonLd } from '../../../shared/seo/google';
import { SHARE_IMAGE } from '../../../shared/seo/publicPages';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1566296314736-6eaac1ca0cb9?auto=format&fit=crop&w=1400&q=80';

function isoDate(value) {
  if (!value) return '';
  if (Array.isArray(value)) {
    const [year, month, day] = value;
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

function formatClock(value) {
  if (!value) return '';
  if (Array.isArray(value)) {
    const [hour, minute] = value;
    return `${String(hour).padStart(2, '0')}:${String(minute || 0).padStart(2, '0')}`;
  }
  return String(value).slice(0, 5);
}

function operatorIdentity(source) {
  if (!source) return { name: 'Local operator', personName: '' };
  const person = [source.firstName || source.userFirstName, source.lastName || source.userLastName].filter(Boolean).join(' ')
    || (source.user?.firstName ? `${source.user.firstName} ${source.user.lastName || ''}`.trim() : '');
  const company = source.companyName || '';
  return {
    name: company || person || source.displayName || 'Local operator',
    personName: company && person ? person : ''
  };
}

function languageList(languages) {
  if (!Array.isArray(languages)) return '';
  return languages.map((item) => (typeof item === 'string' ? item : item.language)).filter(Boolean).join(', ');
}

function dateLabel(iso) {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function Stars({ value, className = 'h-4 w-4' }) {
  const score = Number(value) || 0;
  return (
    <span className="inline-flex">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`${className} ${score >= star ? 'text-accent-500 fill-accent-500' : 'text-primary-200'}`} />
      ))}
    </span>
  );
}

export function PhotoGrid({ images, title }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const photos = images.length ? images : [FALLBACK_IMAGE];
  const layout = galleryLayout(photos);
  const current = photos[Math.min(active, photos.length - 1)];
  const openAt = (index) => {
    setActive(index);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowRight') setActive((index) => (index + 1) % photos.length);
      if (event.key === 'ArrowLeft') setActive((index) => (index - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, photos.length]);

  return (
    <>
      <div className={`grid gap-2 ${layout.side.length ? 'md:h-[440px] md:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]' : ''}`}>
        <button
          type="button"
          onClick={() => openAt(0)}
          aria-label={`View cover photo${photos.length > 1 ? `, 1 of ${photos.length}` : ''}`}
          className={`relative overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${layout.side.length ? 'h-64 md:h-full' : 'h-72 md:h-[440px]'}`}
        >
          <img src={layout.hero} alt={title} width={1200} height={800} fetchpriority="high" decoding="async" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.src = FALLBACK_IMAGE; }} />
        </button>
        {layout.side.length > 0 && (
          <div className={`grid h-32 gap-2 md:h-full ${layout.side.length > 1 ? 'grid-cols-2 md:grid-cols-1 md:grid-rows-2' : ''}`}>
            {layout.side.map((src, position) => {
              const index = position + 1;
              const showCount = position === layout.side.length - 1 && layout.extra > 0;
              return (
                <div key={`${src}-${index}`} className="relative h-full min-h-0 overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    onClick={() => openAt(index)}
                    aria-label={`View photo ${index + 1} of ${photos.length}`}
                    className="block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <img src={src} alt="" width={600} height={400} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.src = FALLBACK_IMAGE; }} />
                  </button>
                  {showCount && (
                    <button
                      type="button"
                      onClick={() => openAt(layout.firstHidden)}
                      aria-label={`Show ${layout.extra} more ${layout.extra === 1 ? 'photo' : 'photos'}`}
                      className="absolute bottom-2 right-2 z-10 rounded-lg bg-black/70 px-3 py-1.5 text-sm font-semibold text-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:bottom-3 md:right-3"
                    >
                      +{layout.extra} {layout.extra === 1 ? 'Photo' : 'Photos'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/90 p-4" role="dialog" aria-modal="true" aria-label="Tour photos" onClick={() => setOpen(false)}>
          <button type="button" className="absolute right-4 top-4 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white" onClick={() => setOpen(false)}>Close</button>
          {photos.length > 1 && (
            <button type="button" aria-label="Previous photo" className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white" onClick={(event) => { event.stopPropagation(); setActive((index) => (index - 1 + photos.length) % photos.length); }}>
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          <img src={current} alt={title} className="max-h-[80vh] max-w-5xl rounded-2xl object-contain" onClick={(event) => event.stopPropagation()} />
          {photos.length > 1 && (
            <button type="button" aria-label="Next photo" className="absolute right-16 top-4 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white md:right-4 md:top-1/2 md:-translate-y-1/2 md:p-3" onClick={(event) => { event.stopPropagation(); setActive((index) => (index + 1) % photos.length); }}>
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
          {photos.length > 1 && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm font-semibold text-white">{active + 1} / {photos.length}</p>
          )}
        </div>
      )}
    </>
  );
}

const TourDetail = () => {
  const features = useFeatures();
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token, isAuthenticated, user } = useAuth();
  const [tour, setTour] = useState(null);
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || '');
  const guestCount = Number(searchParams.get('guests'));
  const [participants, setParticipants] = useState(Number.isFinite(guestCount) && guestCount > 0 ? guestCount : 2);
  const [availability, setAvailability] = useState([]);
  const [bookingError, setBookingError] = useState('');
  const [booking, setBooking] = useState(false);
  const [requested, setRequested] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewForm, setReviewForm] = useState({ bookingId: null, rating: 5, comment: '' });
  const [completedBookings, setCompletedBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [draftPhotos, setDraftPhotos] = useState(null);
  const [draftPrimary, setDraftPrimary] = useState(0);
  const [photoStatus, setPhotoStatus] = useState('');
  const [photoError, setPhotoError] = useState('');
  const draftRef = useRef(null);
  const primaryRef = useRef(0);
  const saveTimer = useRef(null);
  const saveChain = useRef(Promise.resolve());
  const saveGeneration = useRef(0);
  const savePhotosRef = useRef(async () => {});

  const normalizeTour = (t) => {
    if (!t) return t;
    const itinerary = Array.isArray(t.itinerary) ? t.itinerary.map((day) => ({
      ...day,
      activities: Array.isArray(day?.activities) ? day.activities : []
    })) : [];
    const images = Array.isArray(t.images) ? t.images : [];
    const primaryOrFirst = images.length > 0 ? (images.find((img) => img.isPrimary) || images[0]) : null;
    const imageUrlFromArray = primaryOrFirst ? (primaryOrFirst.imageUrl || primaryOrFirst.url) : null;
    const placeLine = destinationSummary(t.destination || t.location || '');
    return {
      ...t,
      rating: t.averageRating ?? t.rating ?? 0,
      reviews: t.totalReviews ?? t.reviewCount ?? t.reviews ?? 0,
      price: t.pricePerPerson ?? t.price,
      image: preferSriLankanPhoto(t.imageUrl ?? imageUrlFromArray ?? t.image),
      location: placeLine || t.meetingPoint || 'Sri Lanka',
      destination: t.destination || t.location || '',
      meetingPoint: t.meetingPoint || '',
      cancellationPolicy: t.cancellationPolicy || (features.payments
        ? 'Free cancellation up to 48 hours before departure'
        : 'Arrange changes with the guide. Sea and Tea does not take payment.'),
      duration: t.durationHours ? formatDuration(t.durationHours) : (t.duration || ''),
      durationHours: t.durationHours,
      groupSize: t.maxGroupSize ?? t.groupSize,
      maxGroupSize: t.maxGroupSize ?? t.groupSize ?? 8,
      highlights: Array.isArray(t.highlights) ? t.highlights : [],
      languages: Array.isArray(t.languages) ? t.languages : [],
      itinerary,
      images,
      included: Array.isArray(t.includedItems) ? t.includedItems : (Array.isArray(t.included) ? t.included : []),
      notIncluded: Array.isArray(t.excludedItems) ? t.excludedItems : (Array.isArray(t.notIncluded) ? t.notIncluded : [])
    };
  };

  savePhotosRef.current = async (urls, primaryIndex) => {
    if (!tour?.id || !token) return;
    const generation = saveGeneration.current;
    setPhotoError('');
    setPhotoStatus('Saving photos…');
    try {
      const url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.UPDATE, { id: tour.id });
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          imageUrls: urls,
          primaryImageIndex: urls.length ? primaryIndex : 0
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not save photos');
      if (generation !== saveGeneration.current) return;
      setTour(normalizeTour(data));
      if ((draftRef.current || []).join('|') === urls.join('|') && primaryRef.current === primaryIndex) {
        setDraftPhotos(null);
      }
      setPhotoStatus('Photos saved');
      window.setTimeout(() => setPhotoStatus((current) => (current === 'Photos saved' ? '' : current)), 2000);
    } catch (error) {
      if (generation !== saveGeneration.current) return;
      setPhotoStatus('');
      setPhotoError(error.message || 'Could not save photos');
    }
  };

  const queuePhotoSave = (urls, primaryIndex) => {
    const limited = orderedPhotoUrls(urls);
    const primary = limited.length ? Math.max(0, Math.min(limited.length - 1, Number(primaryIndex) || 0)) : 0;
    saveGeneration.current += 1;
    draftRef.current = limited;
    primaryRef.current = primary;
    setDraftPhotos(limited);
    setDraftPrimary(primary);
    setPhotoError('');
    setPhotoStatus('Saving photos…');
    clearTimeout(saveTimer.current);
    const generation = saveGeneration.current;
    saveTimer.current = setTimeout(() => {
      if (generation !== saveGeneration.current) return;
      saveChain.current = saveChain.current
        .catch(() => {})
        .then(() => savePhotosRef.current(limited, primary));
    }, 400);
  };

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const loadTourData = async () => {
    setLoading(true);
    try {
      const tourData = await getTourById(id);
      if (tourData) {
        const normalized = normalizeTour(tourData);
        setTour(normalized);
        const embedded = tourData.guide;
        if (embedded) {
          const identity = operatorIdentity(embedded);
          setGuide({
            id: embedded.id,
            userId: embedded.userId ?? embedded.user?.id ?? tourData.guideUserId,
            name: identity.name,
            personName: identity.personName,
            image: embedded.profilePictureUrl,
            location: embedded.location || destinationSummary(tourData.destination) || 'Sri Lanka',
            rating: embedded.averageRating ?? 0,
            reviews: embedded.totalReviews ?? 0,
            tours: embedded.totalTours ?? embedded.tourCount ?? 0,
            bio: embedded.bio || embedded.shortBio || '',
            verified: Boolean(embedded.isVerified)
          });
        }
        setLoading(false);
        const guideId = tourData.guideId ?? embedded?.id;
        if (guideId != null) {
          try {
            const guideData = await getGuideProfileById(guideId, token);
            const identity = operatorIdentity(guideData);
            setGuide((current) => ({
              id: guideData.id ?? current?.id,
              userId: guideData.userId ?? guideData.user?.id ?? current?.userId,
              name: identity.name || current?.name || 'Local operator',
              personName: identity.personName,
              image: guideData.profilePictureUrl || guideData.user?.profilePictureUrl || current?.image,
              location: guideData.address || guideData.location || current?.location || destinationSummary(tourData.destination) || 'Sri Lanka',
              rating: guideData.averageRating ?? current?.rating ?? 0,
              reviews: guideData.totalReviews ?? current?.reviews ?? 0,
              tours: guideData.tourCount ?? guideData.totalTours ?? current?.tours ?? 0,
              bio: guideData.bio || guideData.shortBio || current?.bio || '',
              website: guideData.website || '',
              verified: guideData.verificationStatus === 'VERIFIED' || current?.verified || false
            }));
          } catch (e) {
            console.warn('Could not load guide:', e);
          }
        }
      } else {
        setTour(null);
      }
    } catch (error) {
      console.error('Error loading tour data:', error);
      setTour(null);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = useCallback(async () => {
    if (!id) return;
    setReviewsLoading(true);
    setReviewError(null);
    try {
      const data = await getTourReviews(id, 0, 50);
      const content = data.content ?? data.reviews ?? (Array.isArray(data) ? data : []);
      setReviews(content);
    } catch (error) {
      console.error('Error loading reviews:', error);
      setReviewError(error.message || 'Failed to load reviews');
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadTourData();
  }, [id, token]);

  useEffect(() => {
    if (!id) return;
    const from = new Date().toISOString().split('T')[0];
    const end = new Date();
    end.setDate(end.getDate() + 60);
    const to = end.toISOString().split('T')[0];
    getTourAvailability(id, from, to)
      .then((days) => setAvailability(Array.isArray(days) ? days : []))
      .catch(() => setAvailability([]));
  }, [id]);

  useEffect(() => {
    if (!token || !id) return;
    getWishlist(token)
      .then((items) => setIsFavorite((items || []).some((item) => String(item.id) === String(id))))
      .catch(() => setIsFavorite(false));
  }, [token, id]);

  const spotsForDate = availability.find((day) => isoDate(day.date) === selectedDate);
  const remainingSpots = spotsForDate ? Number(spotsForDate.remainingSpots) : (tour?.maxGroupSize || 8);
  const participantOptions = Math.max(0, Math.min(remainingSpots || 0, tour?.maxGroupSize || 8));
  const openDays = availability.filter((day) => Number(day.remainingSpots) > 0).slice(0, 6);

  useEffect(() => {
    if (participantOptions > 0 && participants > participantOptions) {
      setParticipants(participantOptions);
    }
  }, [participantOptions, participants]);

  const loadRatingSummary = useCallback(async () => {
    if (!tour?.id) return;
    try {
      const data = await getReviewsRating({ tourId: Number(tour.id) });
      setRatingSummary(data);
    } catch {
      setRatingSummary(null);
    }
  }, [tour?.id]);

  useEffect(() => {
    if (tour?.id && features.reviews) {
      loadReviews();
      loadRatingSummary();
    }
  }, [tour?.id, features.reviews, loadReviews, loadRatingSummary]);

  const loadCompletedBookingsForReview = useCallback(async () => {
    if (!token || !tour?.id) return;
    setBookingsLoading(true);
    try {
      const bookings = await listBookings(token);
      const tourIdNum = Number(tour.id);
      const completed = (bookings || []).filter(
        (b) =>
          String(b.status || '').toUpperCase() === 'COMPLETED' &&
          (Number(b.tourId) === tourIdNum || Number(b.tour?.id) === tourIdNum)
      );
      setCompletedBookings(completed);
      if (completed.length === 1) setReviewForm((f) => ({ ...f, bookingId: completed[0].id }));
    } catch {
      setCompletedBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, [token, tour?.id]);

  useEffect(() => {
    if (isAuthenticated && token && tour?.id && features.reviews) {
      loadCompletedBookingsForReview();
    }
  }, [isAuthenticated, token, tour?.id, features.reviews, loadCompletedBookingsForReview]);

  const contactGuide = () => {
    if (!guide?.userId || !features.messages) {
      if (guide?.id) navigate(`/guide/${guide.id}`);
      return;
    }
    if (!token) {
      sessionStorage.setItem('postLoginPath', `/tour/${id}`);
      navigate('/login');
      return;
    }
    if (features.enquiries && guide?.id) {
      if (!token) {
        sessionStorage.setItem('postLoginPath', `/messages/new?providerType=GUIDE&providerId=${guide.id}`);
        navigate('/login');
        return;
      }
      navigate(`/messages/new?providerType=GUIDE&providerId=${guide.id}`);
      return;
    }
    navigate('/messages', {
      state: {
        startConversation: {
          partnerId: guide.userId,
          partnerName: guide.name,
          partnerRole: 'GUIDE'
        }
      }
    });
  };

  // A tour without a listed price has nothing to charge, so it stays a request to the guide.
  const payOnline = features.payments && hasListedPrice(tour?.price);

  const handleBooking = async () => {
    if (features.enquiries) {
      if (!token) {
        sessionStorage.setItem('postLoginPath', `/tour/${id}/enquiry`);
        navigate('/login');
        return;
      }
      navigate(`/tour/${id}/enquiry`);
      return;
    }
    if (!selectedDate) {
      document.getElementById('book-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!token) {
      sessionStorage.setItem('postLoginPath', `/tour/${id}?date=${selectedDate}`);
      navigate('/login');
      return;
    }
    setBooking(true);
    setBookingError('');
    try {
      const created = await createBooking({
        tourId: Number(id),
        date: selectedDate,
        numberOfPeople: participants,
        kind: 'BOOKING'
      }, token);
      if (payOnline) navigate(`/checkout/${created.id}`);
      else setRequested(true);
    } catch (err) {
      setBookingError(err.message || 'Could not book this tour');
    } finally {
      setBooking(false);
    }
  };

  const toggleFavorite = async () => {
    if (!token) {
      sessionStorage.setItem('postLoginPath', `/tour/${id}`);
      navigate('/login');
      return;
    }
    try {
      if (isFavorite) await removeWishlist(id, token);
      else await addWishlist(Number(id), token);
      setIsFavorite(!isFavorite);
    } catch (err) {
      setBookingError(err.message || 'Could not update wishlist');
    }
  };

  const shareTour = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: tour?.title, url });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!token || !reviewForm.bookingId) {
      setReviewError('Please select a completed booking to review.');
      return;
    }
    setSubmittingReview(true);
    setReviewError(null);
    try {
      await submitReview(
        {
          bookingId: Number(reviewForm.bookingId),
          rating: Number(reviewForm.rating),
          comment: (reviewForm.comment || '').trim()
        },
        token
      );
      setReviewForm({ bookingId: null, rating: 5, comment: '' });
      await loadReviews();
      await loadRatingSummary();
      await loadTourData();
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const reviewDisplayName = (review) => {
    return review.touristName || (review.user?.firstName ? [review.user?.firstName, review.user?.lastName].filter(Boolean).join(' ') : null) || review.userName || review.authorName || 'Traveler';
  };

  const reviewDate = (review) => {
    const d = review.createdAt ?? review.date;
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  };

  const calculateTotalPrice = () => {
    if (!tour) return 0;
    return tour.price * participants;
  };

  const tourDescription = tour
    ? (tour.description || 'Message the guide to arrange this trip. Sea & Tea does not take payment.')
    : 'This experience is not on Sea & Tea.';
  const tourUrl = `${CANONICAL_HOST}/tour/${id}`;
  usePageMeta({
    title: tour ? `${tour.title} | Sea & Tea` : 'Experience | Sea & Tea',
    description: tourDescription,
    canonical: `/tour/${id}`,
    image: tour?.image || SHARE_IMAGE,
    noindex: !loading && !tour,
    jsonLd: tour ? [
      {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: tour.title,
        description: tourDescription,
        url: tourUrl,
        image: absoluteAsset(tour.image || SHARE_IMAGE),
        provider: { '@id': `${CANONICAL_HOST}/#organization` }
      },
      breadcrumbJsonLd([
        { name: 'Home', url: `${CANONICAL_HOST}/` },
        { name: 'Experiences', url: `${CANONICAL_HOST}/tours` },
        { name: tour.title, url: tourUrl }
      ])
    ] : null
  });

  if (loading) {
    return (
      <div className="pb-24 lg:pb-16">
        <p className="sr-only">Loading experience</p>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" aria-hidden="true">
          <div className="lg:grid lg:grid-cols-3 lg:gap-x-10 lg:items-start">
            <div className="lg:col-span-2">
              <div className="h-4 w-56 rounded bg-primary-100" />
              <div className="mt-4 h-10 w-4/5 max-w-xl rounded bg-primary-100" />
              <div className="mt-3 h-5 w-72 rounded bg-primary-100" />
              <div className="mt-5 h-72 rounded-2xl bg-primary-100 md:h-[420px]" />
            </div>
            <div className="mt-6 lg:mt-0">
              <div className="h-64 rounded-2xl bg-primary-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="min-h-screen py-16">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h1 className="text-3xl font-extrabold text-ink mb-4">Experience not found</h1>
          <p className="text-ink/70 mb-8">This tour is not available.</p>
          <Link to="/tours" className="btn-primary">Browse experiences</Link>
        </div>
      </div>
    );
  }

  const score = Number(ratingSummary?.averageRating ?? tour.rating ?? 0);
  const reviewCount = ratingSummary?.totalCount ?? tour.reviews ?? reviews.length;
  const savedPhotos = orderedPhotoUrls(tour.images);
  const photos = draftPhotos ?? (savedPhotos.length ? savedPhotos : (tour.image ? [tour.image] : []));
  const editablePhotos = draftPhotos ?? savedPhotos;
  const ownsTour = Boolean(
    isAuthenticated && user && (
      user.role === 'ADMIN'
      || (guide?.userId != null && String(user.id) === String(guide.userId))
    )
  );
  const spoken = languageList(tour.languages);
  const departure = formatClock(tour.departureTime);
  const details = tour.listingDetails || {};
  const routeStops = Array.isArray(details.routeStops) ? details.routeStops : [];
  const pinnedRoute = routeStops.some((stop) => stop.lat != null && stop.lng != null);
  const feeNotes = [
    details.includeParkPermits ? 'Park permits are included in the base rate.' : null,
    details.includeTrainTickets ? 'Train tickets are included in the base rate.' : null,
    details.includeBottledTea ? 'Bottled water and Ceylon tea are included in the base rate.' : null,
    details.hotelPickupEnabled ? `Hotel pickup is ${details.pickupOffsetMinutes || 45} minutes before the ${departure || 'start'} departure (Asia/Colombo).` : null
  ].filter(Boolean);
  const difficultyLabel = { EASY: 'Easy', MODERATE: 'Moderate', STRENUOUS: 'Strenuous' }[details.difficulty];
  const facts = [
    tour.duration ? { icon: Clock, label: 'Duration', value: tour.duration } : null,
    tour.groupSize ? { icon: Users, label: 'Group size', value: `Up to ${tour.groupSize}` } : null,
    spoken ? { icon: Languages, label: 'Live guide', value: spoken } : null,
    tour.meetingPoint ? { icon: MapPin, label: 'Meeting point', value: routeStops.length > 1 ? `${routeStops[0]?.name || tour.meetingPoint} · ${routeStops.length} stops` : tour.meetingPoint } : null,
    difficultyLabel ? { icon: Users, label: 'Difficulty', value: difficultyLabel } : null,
    { icon: ShieldCheck, label: 'Cancellation', value: tour.cancellationPolicy },
    departure ? { icon: CalendarIcon, label: 'Departs', value: departure } : null
  ].filter(Boolean);
  const plan = tour.itinerary.length > 0
    ? tour.itinerary.map((day, dayIndex) => {
        const description = day.description
          || (Array.isArray(day.activities) ? day.activities.filter((item) => item && item !== day.title).join('\n') : '');
        return {
          marker: `Day ${day.day || dayIndex + 1}`,
          title: day.title || `Day ${day.day || dayIndex + 1}`,
          detail: [description, day.notes].filter(Boolean).join('\n\n')
        };
      })
    : [
        { marker: 'Start', title: tour.meetingPoint || tour.location, detail: departure ? `Meet at ${departure}` : 'Meet your guide' },
        { marker: 'Experience', title: tour.title, detail: tour.duration ? `${tour.duration} in ${tour.location}` : tour.location },
        { marker: 'End', title: tour.location, detail: 'The experience ends where your guide confirms' }
      ];
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);
  const mapStops = buildItineraryStops(tour);
  const walkingRoute = itineraryUsesWalking(tour);
  const places = splitDestinations(tour.destination);
  const placeLabel = destinationSummary(tour.destination) || tour.location;

  const contactLabel = features.messages ? 'Contact guide' : 'Guide contact details';
  const bookLabel = !selectedDate ? 'Check availability' : payOnline ? 'Book now' : 'Request booking';

  const bookPanel = !features.bookings ? (
    <div id="book-panel" className="card-modern p-5 scroll-mt-24">
      <p className="text-sm text-ink/60">{hasListedPrice(tour.price) ? 'Listed from' : 'Price'}</p>
      <p className="text-3xl font-extrabold text-ink">{hasListedPrice(tour.price) ? formatLkr(tour.price) : 'Price on request'}</p>
      {hasListedPrice(tour.price) && <p className="text-sm text-ink/60 mb-4">{formatUsd(tour.price)} per person, paid to the guide</p>}
      {!hasListedPrice(tour.price) && <p className="text-sm text-ink/60 mb-4">The guide confirms the price directly.</p>}
      <p className="text-sm text-ink/80">Sea and Tea does not take payment. {features.messages ? 'Register, then message the guide to arrange the trip.' : 'Contact the guide to arrange the trip.'}</p>
      <button type="button" onClick={contactGuide} className="btn-primary mt-4 w-full py-3 text-base inline-flex items-center justify-center gap-2">
        <MessageSquare className="h-4 w-4" />
        {contactLabel}
      </button>
      {features.enquiries && (
        <button type="button" onClick={handleBooking} className="btn-outline mt-3 w-full py-3 text-base">Ask about this tour</button>
      )}
    </div>
  ) : requested ? (
    <div id="book-panel" className="card-modern p-5 scroll-mt-24" role="status">
      <p className="text-xl font-extrabold text-ink">Request sent</p>
      <p className="mt-2 text-sm text-ink/80">
        {guide?.name || 'The guide'} will confirm {dateLabel(selectedDate)} for {participants} {participants === 1 ? 'person' : 'people'}. You pay the guide directly.
      </p>
      <Link to="/profile" className="btn-primary mt-4 w-full py-3 text-base inline-flex items-center justify-center">My trips</Link>
      {features.messages && (
        <button type="button" onClick={contactGuide} className="btn-outline mt-3 w-full py-3 text-base">Message the guide</button>
      )}
      <button type="button" onClick={() => { setRequested(false); setSelectedDate(''); }} className="mt-4 w-full text-sm font-semibold text-primary-700 underline">Request another date</button>
    </div>
  ) : (
    <div id="book-panel" className="card-modern p-5 scroll-mt-24">
      <p className="text-sm text-ink/60">{hasListedPrice(tour.price) ? 'From' : 'Price'}</p>
      <p className="text-3xl font-extrabold text-ink">{hasListedPrice(tour.price) ? formatLkr(tour.price) : 'Price on request'}</p>
      {hasListedPrice(tour.price) && <p className="text-sm text-ink/60 mb-4">{formatUsd(tour.price)} per person</p>}
      {openDays.length > 0 && (
        <div className="mb-4">
          <p className="text-sm font-bold text-ink mb-2">Upcoming dates</p>
          <div className="flex flex-wrap gap-2">
            {openDays.map((day) => {
              const iso = isoDate(day.date);
              const selected = iso === selectedDate;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`inline-flex min-h-12 items-center rounded-full border px-4 text-sm font-semibold ${selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-primary-100 bg-sand text-ink hover:border-primary-400'}`}
                >
                  {dateLabel(iso)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <label className="block text-sm font-bold text-ink mb-1">Date</label>
      <input
        type="date"
        value={selectedDate}
        onChange={(event) => setSelectedDate(event.target.value)}
        className="input-field mb-3"
        min={new Date().toISOString().split('T')[0]}
      />
      <label className="block text-sm font-bold text-ink mb-1">Travelers</label>
      <select
        value={participants}
        onChange={(event) => setParticipants(parseInt(event.target.value, 10))}
        className="input-field"
        disabled={participantOptions < 1}
      >
        {Array.from({ length: Math.max(participantOptions, 1) }, (_, index) => index + 1).map((num) => (
          <option key={num} value={num} disabled={num > participantOptions}>
            {num} {num === 1 ? 'person' : 'people'}
          </option>
        ))}
      </select>
      {selectedDate && (
        <p className="text-xs text-ink/60 mt-1">{remainingSpots > 0 ? `${remainingSpots} spots left` : 'Sold out on this date'}</p>
      )}
      {hasListedPrice(tour.price) && <div className="mt-4 border-t border-primary-100 pt-4 space-y-1 text-sm">
        <div className="flex justify-between"><span className="text-ink/70">{participants} × {formatLkr(tour.price)}</span><span className="font-bold">{formatLkr(calculateTotalPrice())}</span></div>
        <p className="text-xs text-ink/50">{payOnline ? 'Charged as ' : ''}{formatUsd(calculateTotalPrice())}</p>
      </div>}
      {!payOnline && (
        <p className="mt-4 text-sm text-ink/80">
          {hasListedPrice(tour.price) ? 'The guide confirms your request. You pay the guide directly.' : 'The guide confirms your request and agrees the price with you. You pay the guide directly.'}
        </p>
      )}
      {bookingError && <p className="text-sm text-red-600 mt-3">{bookingError}</p>}
      <button
        type="button"
        onClick={handleBooking}
        disabled={booking || (Boolean(selectedDate) && remainingSpots < 1)}
        className="btn-primary mt-4 w-full py-3 text-base disabled:opacity-50"
      >
        {booking ? 'Sending…' : bookLabel}
      </button>
      <p className="text-center text-sm text-ink/60 mt-3">{tour.cancellationPolicy}</p>
    </div>
  );

  return (
    <div className="pb-24 lg:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="lg:grid lg:grid-cols-3 lg:gap-x-10 lg:items-start">
          <div className="lg:col-span-2">
            <nav className="mb-3 flex flex-wrap items-center gap-x-2 text-sm text-ink" aria-label="Breadcrumb">
              <Link to="/" className="inline-flex min-h-11 items-center hover:text-primary-800">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/tours" className="inline-flex min-h-11 items-center hover:text-primary-800">Experiences</Link>
              {placeLabel && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link to={places[0] ? `/tours?destination=${encodeURIComponent(places[0])}` : '/tours'} className="inline-flex min-h-11 items-center hover:text-primary-800">{placeLabel}</Link>
                </>
              )}
            </nav>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl md:text-4xl font-extrabold text-ink leading-tight">{tour.title}</h1>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={shareTour} className="inline-flex min-h-12 items-center gap-1 rounded-full border border-primary-100 bg-white px-4 text-sm font-bold text-ink" aria-label="Share">
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
                </button>
                <button type="button" onClick={toggleFavorite} className="inline-flex min-h-12 items-center gap-1 rounded-full border border-primary-100 bg-white px-4 text-sm font-bold text-ink" aria-label={isFavorite ? 'Remove from wishlist' : 'Save'}>
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-accent-500 text-accent-500' : ''}`} />
                  <span className="hidden sm:inline">{isFavorite ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {features.reviews && <span className="inline-flex items-center gap-1 font-bold text-ink">
                <Stars value={score} />
                {score.toFixed(1)}
                <a href="#reviews" className="font-semibold text-primary-700 underline-offset-2 hover:underline">({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})</a>
              </span>}
              <Link to={`/tours?category=${tour.category}`} className="rounded-full bg-primary-50 px-3 py-1 font-bold text-primary-800">{categoryLabel(tour.category)}</Link>
              <span className="inline-flex items-center text-ink"><MapPin className="h-4 w-4 mr-1" />{placeLabel}</span>
            </div>
            <div className="mt-5">
              <PhotoGrid images={photos} title={tour.title} />
              {ownsTour && (
                <section className="mt-4 rounded-2xl border border-primary-100 bg-white p-4">
                  <h2 className="text-lg font-extrabold text-ink">Photos</h2>
                  <ImagePicker
                    label=""
                    helpText={`Add up to ${MAX_TOUR_PHOTOS} photos. The cover is the large photo. The next two sit beside it, and the rest open from the photo count.`}
                    value={editablePhotos}
                    onChange={(urls) => queuePhotoSave(urls, primaryRef.current)}
                    primaryIndex={draftPhotos ? draftPrimary : 0}
                    onPrimaryChange={(index) => queuePhotoSave(draftRef.current || savedPhotos, index)}
                    maxFiles={MAX_TOUR_PHOTOS}
                    enableUpload
                    allowUrlInput
                    tourId={Number(tour.id)}
                    onTourUpdated={(updated) => {
                      if (updated?.images) setTour(normalizeTour(updated));
                    }}
                  />
                  {photoStatus && <p className="text-sm font-semibold text-primary-800">{photoStatus}</p>}
                  {photoError && <p className="text-sm text-red-600">{photoError}</p>}
                </section>
              )}
            </div>
          </div>

          <aside className="mt-6 lg:mt-0 lg:col-start-3 lg:row-start-1 lg:row-span-2 lg:self-stretch">
            <div className="lg:sticky lg:top-24">
              {bookPanel}
            </div>
          </aside>

          <div className="lg:col-span-2 mt-8 space-y-10">
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-primary-100 py-6">
              {facts.map((fact) => (
                <div key={fact.label} className="flex gap-3">
                  <fact.icon className="h-5 w-5 text-primary-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-ink">{fact.label}</p>
                    <p className="text-sm text-ink/70">{fact.value}</p>
                  </div>
                </div>
              ))}
            </section>

            <section>
              <h2 className="text-2xl font-extrabold text-ink mb-3">About this activity</h2>
              {details.shortSummary && <p className="mb-3 text-lg font-semibold text-ink">{details.shortSummary}</p>}
              <p className="text-ink/80 text-lg leading-relaxed whitespace-pre-line">{tour.description}</p>
              {feeNotes.length > 0 && (
                <ul className="mt-4 space-y-1 text-sm text-ink/80">
                  {feeNotes.map((note) => <li key={note}>{note}</li>)}
                </ul>
              )}
            </section>

            {tour.highlights.length > 0 && (
              <section>
                <h2 className="text-2xl font-extrabold text-ink mb-4">Highlights</h2>
                <ul className="space-y-3">
                  {tour.highlights.map((highlight) => (
                    <li key={highlight} className="flex gap-3 text-ink/80">
                      <Check className="h-5 w-5 text-secondary-500 shrink-0 mt-0.5" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(tour.included.length > 0 || tour.notIncluded.length > 0) && (
              <section className="grid md:grid-cols-2 gap-8">
                <div>
                  <h2 className="text-2xl font-extrabold text-ink mb-4">Includes</h2>
                  <ul className="space-y-2">
                    {tour.included.map((item) => (
                      <li key={item} className="flex gap-2 text-ink/80"><Check className="h-4 w-4 text-secondary-500 mt-1 shrink-0" />{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-ink mb-4">Not included</h2>
                  <ul className="space-y-2">
                    {tour.notIncluded.map((item) => (
                      <li key={item} className="flex gap-2 text-ink/80"><X className="h-4 w-4 text-accent-500 mt-1 shrink-0" />{item}</li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <section>
              <h2 className="text-2xl font-extrabold text-ink mb-4">{routeStops.length > 0 ? 'Route' : (tour.itinerary.length > 0 ? 'Itinerary' : 'How the day runs')}</h2>
              {routeStops.length > 0 ? (
                <RouteTimeline stops={routeStops} />
              ) : (
                <ol className="relative border-l-2 border-primary-100 ml-3 space-y-6">
                  {plan.map((step, index) => (
                    <li key={`${step.marker}-${step.title}-${index}`} className="pl-6">
                      <span className="absolute -left-[9px] mt-1 h-4 w-4 rounded-full bg-primary-600 ring-4 ring-sand" />
                      {step.marker && <p className="text-xs font-bold uppercase tracking-wide text-primary-700">{step.marker}</p>}
                      <p className="font-bold text-ink">{step.title}</p>
                      {step.detail && step.detail !== step.title && <p className="text-sm text-ink/70 mt-1 whitespace-pre-line">{step.detail}</p>}
                    </li>
                  ))}
                </ol>
              )}
              {pinnedRoute ? (
                <div className="mt-4"><RouteMap stops={routeStops} roundTrip={Boolean(details.roundTrip)} readOnly /></div>
              ) : (
                <ItineraryMap stops={mapStops} walking={walkingRoute} />
              )}
            </section>

            {((Array.isArray(details.whatToBring) && details.whatToBring.length > 0) || details.accessibilityNotes) && (
              <section>
                <h2 className="text-2xl font-extrabold text-ink mb-4">What to bring</h2>
                <ul className="space-y-2">
                  {(details.whatToBring || []).map((item) => (
                    <li key={item} className="flex gap-2 text-ink/80"><Check className="h-4 w-4 text-secondary-500 mt-1 shrink-0" />{item}</li>
                  ))}
                </ul>
                {details.accessibilityNotes && <p className="mt-4 text-sm text-ink/70">{details.accessibilityNotes}</p>}
              </section>
            )}

            {guide && (
              <section>
                <h2 className="text-2xl font-extrabold text-ink mb-4">Activity provider</h2>
                <div className="card-modern p-5 flex gap-4">
                  {guide.image ? (
                    <img src={guide.image} alt="" className="h-16 w-16 rounded-full object-cover" />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center text-xl font-extrabold text-primary-800">
                      {(guide.name || 'G').charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-ink">{guide.name}</h3>
                      {guide.personName && <p className="text-sm text-ink/70">{guide.personName}</p>}
                      {guide.verified && <span className="rounded-full bg-secondary-50 px-2 py-0.5 text-xs font-bold text-secondary-700">Verified</span>}
                    </div>
                    <p className="text-sm text-ink/70">{guide.location} · {guide.tours} experiences</p>
                    {guide.bio && <p className="text-sm text-ink/80 mt-2">{guide.bio}</p>}
                    {guide.id && guide.verified && (
                      <Link to={`/guide/${guide.id}`} className="inline-block mt-3 text-sm font-bold text-primary-700">View profile</Link>
                    )}
                    {guide.id && !guide.verified && user?.id && guide.userId && String(user.id) === String(guide.userId) && (
                      <Link to="/guide/verification" className="inline-block mt-3 text-sm font-bold text-primary-700">Your public profile is not live yet</Link>
                    )}
                  </div>
                </div>
              </section>
            )}

            {features.reviews && <section id="reviews">
              <h2 className="text-2xl font-extrabold text-ink mb-4">Reviews</h2>
              {reviewError && <p className="mb-3 text-sm text-red-600">{reviewError}</p>}
              <div className="flex flex-wrap items-end gap-6 mb-6">
                <div>
                  <p className="text-4xl font-extrabold text-ink">{score.toFixed(1)}</p>
                  <Stars value={score} className="h-5 w-5" />
                  <p className="text-sm text-ink/60 mt-1">{reviewCount} reviews</p>
                </div>
                {ratingSummary?.ratingBreakdown && (
                  <div className="flex-1 min-w-[220px] space-y-1">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = ratingSummary.ratingBreakdown[String(star)] ?? 0;
                      const total = ratingSummary.totalCount || 1;
                      return (
                        <div key={star} className="flex items-center gap-2 text-sm">
                          <span className="w-4 text-ink/70">{star}</span>
                          <div className="flex-1 h-2 rounded-full bg-primary-100 overflow-hidden">
                            <div className="h-full bg-accent-500" style={{ width: `${(count / total) * 100}%` }} />
                          </div>
                          <span className="w-6 text-ink/50">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {isAuthenticated && token && (
                <div className="card-modern p-5 mb-6">
                  <h3 className="font-extrabold text-ink mb-3">Write a review</h3>
                  {bookingsLoading ? (
                    <p className="text-sm text-ink/60">Checking your bookings…</p>
                  ) : completedBookings.length === 0 ? (
                    <p className="text-sm text-ink/70">You can review this experience after you complete it.</p>
                  ) : (
                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <select
                        required
                        className="input-field"
                        value={reviewForm.bookingId ?? ''}
                        onChange={(event) => setReviewForm((form) => ({ ...form, bookingId: event.target.value ? Number(event.target.value) : null }))}
                      >
                        <option value="">Choose a completed booking</option>
                        {completedBookings.map((item) => (
                          <option key={item.id} value={item.id}>
                            Booking #{item.id}{item.tourDate ? ` · ${new Date(item.tourDate).toLocaleDateString()}` : ''}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} type="button" onClick={() => setReviewForm((form) => ({ ...form, rating: star }))} aria-label={`${star} stars`} className="inline-flex h-12 w-12 items-center justify-center">
                            <Star className={`h-7 w-7 ${reviewForm.rating >= star ? 'text-accent-500 fill-accent-500' : 'text-primary-300'}`} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={reviewForm.comment}
                        onChange={(event) => setReviewForm((form) => ({ ...form, comment: event.target.value }))}
                        rows={3}
                        maxLength={2000}
                        className="input-field"
                        placeholder="How was the experience?"
                      />
                      <button type="submit" disabled={submittingReview || !reviewForm.bookingId} className="btn-primary disabled:opacity-50">
                        {submittingReview ? 'Submitting…' : 'Submit review'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {reviewsLoading ? (
                <p className="text-ink/60">Loading reviews…</p>
              ) : reviews.length === 0 ? (
                <p className="text-ink/60">No reviews yet.</p>
              ) : (
                <div className="space-y-5">
                  {visibleReviews.map((review) => (
                    <article key={review.id} className="border-b border-primary-100 pb-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-800">
                            {(reviewDisplayName(review) || '?').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-ink">{reviewDisplayName(review)}</p>
                            <p className="text-xs text-ink/50">{reviewDate(review)}</p>
                          </div>
                        </div>
                        <Stars value={review.rating} />
                      </div>
                      {review.comment && <p className="mt-3 text-ink/80">{review.comment}</p>}
                    </article>
                  ))}
                  {reviews.length > 3 && (
                    <button type="button" className="btn-outline" onClick={() => setShowAllReviews((open) => !open)}>
                      {showAllReviews ? 'Show fewer reviews' : `See all ${reviews.length} reviews`}
                    </button>
                  )}
                </div>
              )}
            </section>}
          </div>
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-primary-100 bg-white px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-ink/60">{hasListedPrice(tour.price) ? 'From' : 'Price'}</p>
          <p className="text-lg font-extrabold text-ink">{hasListedPrice(tour.price) ? formatLkr(tour.price) : 'On request'}</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            if (!features.bookings) {
              contactGuide();
              return;
            }
            if (selectedDate && !requested) handleBooking();
            else document.getElementById('book-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
        >
          {!features.bookings ? contactLabel : requested ? 'Request sent' : bookLabel}
        </button>
      </div>
    </div>
  );
};

export default TourDetail;
