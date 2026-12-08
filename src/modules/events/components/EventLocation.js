import React from 'react';
import { MapPin } from 'lucide-react';
import { directionsUrl, largerMapUrl, osmEmbedUrl } from '../utils/maps';

const EventLocation = ({ event }) => {
  const directions = directionsUrl({ lat: event.latitude, lng: event.longitude, mapQuery: event.mapQuery || event.venueAddress || event.venueName });
  return (
    <section className="mt-8" aria-labelledby="event-location">
      <h2 id="event-location" className="text-xs font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300">Location</h2>
      {event.islandWide ? (
        <p className="mt-3 text-lg font-semibold text-gray-900 dark:text-gray-100">Held across the island</p>
      ) : event.latitude != null && event.longitude != null ? (
        <div className="mt-3 overflow-hidden rounded-2xl">
          <iframe title={`Map of ${event.venueName || event.name}`} className="h-64 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={osmEmbedUrl(event.latitude, event.longitude)} />
          <a className="mt-2 inline-flex text-sm text-primary-800 underline dark:text-accent-200" href={largerMapUrl(event.latitude, event.longitude)} target="_blank" rel="noopener noreferrer">View larger map</a>
        </div>
      ) : (
        <div className="card-modern mt-3 flex gap-3 p-4">
          <MapPin aria-hidden="true" className="h-5 w-5 text-primary-800" />
          <div>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{event.venueName || 'Venue to be announced'}</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{event.venueAddress || event.mapQuery || event.destination?.name}</p>
          </div>
        </div>
      )}
      {!event.islandWide && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{event.venueName}</p>
            {event.venueAddress && <p className="text-sm text-gray-700 dark:text-gray-300">{event.venueAddress}</p>}
          </div>
          {directions && <a className="btn-outline inline-flex min-h-[44px] items-center" href={directions} target="_blank" rel="noopener noreferrer">Get directions ↗</a>}
        </div>
      )}
    </section>
  );
};

export default EventLocation;
