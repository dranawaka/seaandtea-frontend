import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import OptimizedImage from '../../../shared/components/OptimizedImage';
import { coverPosition } from '../utils/cover';
import DateBlock from './DateBlock';
import Lightbox from './Lightbox';

const widthOf = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 100;
  return Math.min(100, Math.max(40, Math.round(number)));
};

export function eventPhotos(event) {
  const gallery = event.gallery || [];
  const hero = event.heroImageUrl;
  const rest = gallery.filter((item) => item?.url && item.url !== hero);
  const cover = gallery.find((item) => item?.url === hero);
  const photos = [];
  if (hero) {
    photos.push({
      url: hero,
      alt: event.heroImageAlt || event.name,
      credit: event.heroImageCredit || cover?.credit || '',
      displayWidth: widthOf(cover?.displayWidth)
    });
  }
  rest.forEach((item) => {
    photos.push({
      url: item.url,
      alt: item.altText || event.name,
      credit: item.credit || '',
      displayWidth: widthOf(item.displayWidth)
    });
  });
  return photos;
}

const EventCover = ({ event, occurrence }) => {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const photos = eventPhotos(event);
  const openAt = (next) => {
    setIndex(next);
    setOpen(true);
  };
  if (!event.heroImageUrl) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 to-primary-600 lg:aspect-[5/2]" role="img" aria-label={`${event.name} cover`}>
        <CalendarDays aria-hidden="true" className="absolute left-6 top-6 h-16 w-16 text-white/80" />
        <div className="absolute bottom-4 left-4"><DateBlock occurrence={occurrence} event={event} /></div>
      </div>
    );
  }
  const cover = photos[0];
  return (
    <div>
      <div className="max-w-full" style={{ width: `${cover.displayWidth}%` }}>
        <button type="button" className="block w-full text-left" onClick={() => openAt(0)} aria-label="View complete image">
          <OptimizedImage src={event.heroImageUrl} alt={event.heroImageAlt || event.name} width={1280} height={512} priority className="aspect-[4/3] w-full rounded-2xl object-cover lg:aspect-[5/2]" style={{ objectPosition: coverPosition(event) }} />
        </button>
      </div>
      {event.heroImageCredit && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{event.heroImageCredit}</p>}
      {photos.length > 1 && (
        <ul className="mt-4 flex flex-wrap gap-3">
          {photos.slice(1).map((photo, photoIndex) => (
            <li key={photo.url} className="max-w-full" style={{ width: `${photo.displayWidth}%` }}>
              <button type="button" className="block w-full" onClick={() => openAt(photoIndex + 1)} aria-label={`View complete image ${photoIndex + 2}`}>
                <img src={photo.url} alt={photo.alt || ''} className="aspect-[4/3] w-full rounded-xl object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <Lightbox images={photos} index={index} onClose={() => setOpen(false)} onIndex={setIndex} />}
    </div>
  );
};

export default EventCover;
