import React, { useState } from 'react';
import { priceModel, ticketLink } from '../utils/price';
import { statusView } from '../utils/eventStatus';
import { formatEventRange } from '../utils/dates';
import { useCart } from '../../../shared/context/CartContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { formatMoney } from '../../../shared/cart/cartModel';
import AddToCalendar from './AddToCalendar';
import SaveEventButton from './SaveEventButton';

function ticketAmount(event, occurrence) {
  const raw = occurrence && occurrence.priceFrom != null && occurrence.priceFrom !== ''
    ? occurrence.priceFrom
    : event && event.priceFrom;
  const amount = Number(raw);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

const EventPriceCard = ({ event, occurrence, onPlan }) => {
  const { addTicket } = useCart();
  const { cart } = useFeatures();
  const [quantity, setQuantity] = useState(1);
  const price = priceModel(event);
  const view = statusView(event, occurrence);
  const link = ticketLink(event, occurrence);
  const amount = ticketAmount(event, occurrence);
  const currency = (occurrence && occurrence.priceCurrency) || event.priceCurrency || 'LKR';
  const canAdd = cart && view.chip !== 'Cancelled' && event.free !== true && amount != null;
  const dateLabel = occurrence && occurrence.startDate ? formatEventRange(occurrence.startDate, occurrence.endDate) : '';

  const add = () => {
    addTicket({
      slug: event.slug,
      name: event.name,
      image: event.heroImageUrl || '',
      price: amount,
      currency,
      occurrenceId: occurrence && occurrence.id,
      subtitle: dateLabel ? `Event ticket · ${dateLabel}` : 'Event ticket',
      quantity
    });
  };

  return (
    <section className="card-modern overflow-hidden" aria-labelledby="plan-trip-heading">
      <div className={`px-5 py-4 text-white ${price.kind === 'free' ? 'bg-emerald-700' : 'bg-primary-700'}`}>
        <p className="font-display text-3xl">{price.band}</p>
        {price.detail && <p className="mt-1 text-sm text-white/90">{price.detail}</p>}
      </div>
      <div className="space-y-3 p-5">
        <h2 id="plan-trip-heading" className="sr-only">Plan a trip around this event</h2>
        <button type="button" className="btn-primary min-h-[44px] w-full" onClick={onPlan}>Plan a trip around this event</button>
        {canAdd && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">{formatMoney(amount, currency)} each</p>
              <div className="inline-flex items-center rounded-full border border-gray-300">
                <button type="button" className="min-h-[44px] px-3" aria-label="Fewer tickets" onClick={() => setQuantity((current) => Math.max(1, current - 1))}>−</button>
                <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                <button type="button" className="min-h-[44px] px-3" aria-label="More tickets" onClick={() => setQuantity((current) => Math.min(8, current + 1))}>+</button>
              </div>
            </div>
            <button type="button" className="btn-outline min-h-[44px] w-full" onClick={add}>Add to cart</button>
            <p className="text-sm text-gray-700 dark:text-gray-300">Starting price set by the organiser. The cart holds the tickets you want.</p>
          </div>
        )}
        {link && link.label.startsWith('Tickets') && (
          <>
            <a className="btn-outline inline-flex min-h-[44px] w-full items-center justify-center" href={link.href} target="_blank" rel="noopener noreferrer nofollow">{link.label}</a>
            {!canAdd && <p className="text-sm text-gray-700 dark:text-gray-300">Tickets are sold by the organiser, not by Sea & Tea.</p>}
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
