import React from 'react';
import { priceModel, ticketLink } from '../utils/price';
import { statusView } from '../utils/eventStatus';
import AddToCalendar from './AddToCalendar';
import SaveEventButton from './SaveEventButton';

const EventPriceCard = ({ event, occurrence, onPlan }) => {
  const price = priceModel(event);
  const view = statusView(event, occurrence);
  const link = ticketLink(event, occurrence);
  return (
    <section className="card-modern overflow-hidden" aria-labelledby="plan-trip-heading">
      <div className={`px-5 py-4 text-white ${price.kind === 'free' ? 'bg-emerald-700' : 'bg-primary-700'}`}>
        <p className="font-display text-3xl">{price.band}</p>
        {price.detail && <p className="mt-1 text-sm text-white/90">{price.detail}</p>}
      </div>
      <div className="space-y-3 p-5">
        <h2 id="plan-trip-heading" className="sr-only">Plan a trip around this event</h2>
        <button type="button" className="btn-primary min-h-[44px] w-full" onClick={onPlan}>Plan a trip around this event</button>
        {link && link.label.startsWith('Tickets') && (
          <>
            <a className="btn-outline inline-flex min-h-[44px] w-full items-center justify-center" href={link.href} target="_blank" rel="noopener noreferrer nofollow">{link.label}</a>
            <p className="text-sm text-gray-700 dark:text-gray-300">Tickets are sold by the organiser, not by Sea & Tea.</p>
          </>
        )}
        {link && !link.label.startsWith('Tickets') && (
          <a className="text-sm text-primary-800 underline dark:text-accent-200" href={link.href} target="_blank" rel="noopener noreferrer nofollow">{link.label}</a>
        )}
        <SaveEventButton slug={event.slug} count={event.interestCount} />
        <AddToCalendar event={event} occurrence={occurrence} allowed={view.allowCalendar} />
      </div>
    </section>
  );
};

export default EventPriceCard;
