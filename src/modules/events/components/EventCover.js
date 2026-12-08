import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import OptimizedImage from '../../../shared/components/OptimizedImage';
import { coverPosition } from '../utils/cover';
import DateBlock from './DateBlock';
import Lightbox from './Lightbox';

const EventCover = ({ event, occurrence }) => {
  const [open, setOpen] = useState(false);
  const gallery = event.gallery || [];
  const images = event.heroImageUrl
    ? [{ url: event.heroImageUrl, alt: event.heroImageAlt || event.name, credit: event.heroImageCredit }, ...gallery]
    : gallery;
  if (!event.heroImageUrl) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 to-primary-600 lg:aspect-[5/2]" role="img" aria-label={`${event.name} cover`}>
        <CalendarDays aria-hidden="true" className="absolute left-6 top-6 h-16 w-16 text-white/80" />
        <div className="absolute bottom-4 left-4"><DateBlock occurrence={occurrence} event={event} /></div>
      </div>
    );
  }
  return (
    <div>
      <button type="button" className="block w-full text-left" onClick={() => images.length > 1 && setOpen(true)} aria-label={images.length > 1 ? 'View larger image' : event.heroImageAlt || event.name}>
        <OptimizedImage src={event.heroImageUrl} alt={event.heroImageAlt || event.name} width={1280} height={512} priority className="aspect-[4/3] w-full rounded-2xl object-cover lg:aspect-[5/2]" style={{ objectPosition: coverPosition(event) }} />
      </button>
      {event.heroImageCredit && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{event.heroImageCredit}</p>}
      {open && <Lightbox images={images} index={0} onClose={() => setOpen(false)} onIndex={() => {}} />}
    </div>
  );
};

export default EventCover;
