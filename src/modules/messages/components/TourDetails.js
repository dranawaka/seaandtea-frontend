import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Calendar, LifeBuoy, MapPin, Star, Users } from 'lucide-react';
import { statusLabel } from '../../bookings/utils/bookingStatus';
import { counterpartLine, partyLabel, statusTone, tripWhen } from '../messageFormat';
import Avatar from './Avatar';

function ratingText(rating, count) {
  const reviews = Number(count || 0);
  const score = Number(rating || 0);
  if (!reviews && !score) return '';
  const shown = score.toFixed(1);
  return reviews ? `${shown} (${reviews} review${reviews === 1 ? '' : 's'})` : shown;
}

export default function TourDetails({ thread }) {
  if (!thread) {
    return (
      <aside className="hidden rounded-2xl border border-primary-100 bg-white p-6 text-sm text-gray-500 shadow-card lg:block">
        Tour details show here once you open a conversation.
      </aside>
    );
  }

  const label = statusLabel(thread);
  const when = tripWhen(thread);
  const party = partyLabel(thread);
  const guideName = thread.guideName || (!thread.staff ? thread.counterpartName : '');
  const guideAvatar = thread.guideAvatar || (!thread.staff ? thread.counterpartAvatar : '');
  const guideVerified = thread.guideVerified || (!thread.staff && thread.counterpartVerified);
  const guideLocation = thread.guideLocation || thread.counterpartLocation || thread.destination;
  const guideRating = ratingText(
    thread.guideRating ?? thread.counterpartRating,
    thread.guideReviewCount ?? thread.counterpartReviewCount
  );
  const languages = thread.guideLanguages || thread.counterpartLanguages || [];
  const guideRole = [guideVerified ? 'Verified local guide' : 'Local guide', guideLocation].filter(Boolean).join(' · ');
  const itinerary = Array.isArray(thread.itinerary) ? thread.itinerary.filter((day) => day && day.title) : [];
  const guideId = thread.guideId || thread.counterpartGuideId;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-card">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-900">{thread.tourTitle ? 'Tour details' : 'Details'}</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {thread.tourTitle ? (
          <div>
            {thread.tourImageUrl && (
              <img src={thread.tourImageUrl} alt="" className="mb-3 h-36 w-full rounded-xl object-cover" />
            )}
            <h3 className="font-display text-lg leading-snug text-ink">{thread.tourTitle}</h3>
            <div className="mt-2 space-y-1 text-sm text-gray-600">
              {when && (
                <p className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span>{when}</span>
                </p>
              )}
              {party && (
                <p className="flex items-center gap-2">
                  <Users className="h-4 w-4 shrink-0 text-gray-400" />
                  <span>{party}</span>
                </p>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {label && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(label)}`}>{label}</span>}
              {thread.reference && <span className="text-xs text-gray-500">Booking ID: {thread.reference}</span>}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <Avatar name={thread.counterpartName} src={thread.counterpartAvatar} size="lg" />
              <div>
                <p className="flex items-center gap-1 font-semibold text-gray-900">
                  {thread.counterpartName || 'Conversation'}
                  {thread.counterpartVerified && <BadgeCheck className="h-4 w-4 text-primary-600" aria-label="Verified" />}
                </p>
                <p className="text-sm text-gray-500">{counterpartLine(thread) || 'Direct message'}</p>
              </div>
            </div>
            {guideRating && (
              <p className="mt-3 flex items-center gap-1 text-sm text-gray-700">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {guideRating}
              </p>
            )}
            {languages.length > 0 && <p className="mt-1 text-sm text-gray-600">{languages.join(', ')}</p>}
          </div>
        )}

        {thread.tourTitle && guideName && (
          <div className="rounded-xl border border-gray-100 p-3">
            <div className="flex items-center gap-3">
              <Avatar name={guideName} src={guideAvatar} />
              <div className="min-w-0">
                <p className="flex items-center gap-1 font-semibold text-gray-900">
                  <span className="truncate">{guideName}</span>
                  {guideVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary-600" aria-label="Verified" />}
                </p>
                <p className="text-xs text-gray-500">{guideRole}</p>
              </div>
            </div>
            {guideRating && (
              <p className="mt-2 flex items-center gap-1 text-sm text-gray-700">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {guideRating}
              </p>
            )}
            {guideLocation && !guideRole.includes(guideLocation) && (
              <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                <MapPin className="h-4 w-4 text-gray-400" />
                {guideLocation}
              </p>
            )}
            {languages.length > 0 && (
              <p className="mt-1 text-sm text-gray-600">{languages.join(', ')}</p>
            )}
          </div>
        )}

        {itinerary.length > 0 && (
          <ol className="space-y-2 text-sm text-gray-700">
            {itinerary.map((day, index) => (
              <li key={`${day.day}-${day.title}`}>
                <span className="font-semibold text-gray-900">Day {day.day || index + 1}:</span> {day.title}
              </li>
            ))}
          </ol>
        )}

        <div className="space-y-2">
          {thread.tourId && (
            <Link to={`/tour/${thread.tourId}`} className="flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
              View itinerary
            </Link>
          )}
          {guideId && (
            <Link to={`/guide/${guideId}`} className="flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
              View guide
            </Link>
          )}
          <Link to="/contact" className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            <LifeBuoy className="h-4 w-4" />
            Contact support
          </Link>
        </div>
      </div>
    </aside>
  );
}
