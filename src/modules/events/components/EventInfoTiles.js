import React from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { formatEventRange, formatSriLankaTime, usualMonths, viewerTimeLine } from '../utils/dates';
import { priceModel } from '../utils/price';
import { statusView } from '../utils/eventStatus';
import StatusChip from './StatusChip';

const Tile = ({ icon: Icon, label, children }) => (
  <div className="card-modern p-4">
    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300">
      <Icon aria-hidden="true" className="h-4 w-4" />
      {label}
    </dt>
    <dd className="mt-2 text-gray-900 dark:text-gray-100">{children}</dd>
  </div>
);

const EventInfoTiles = ({ event, occurrence }) => {
  const view = statusView(event, occurrence);
  const price = priceModel(event);
  const dateText = view.showDate ? formatEventRange(occurrence.startDate, occurrence.endDate) : (view.usual || usualMonths(event));
  const time = occurrence && occurrence.startTime ? formatSriLankaTime(occurrence.startTime) : '';
  const local = occurrence && occurrence.startTime ? viewerTimeLine(occurrence.startDate, occurrence.startTime) : '';
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <Tile icon={Calendar} label="Date">
        <span className={view.banner ? 'line-through' : ''}>{dateText}</span>
        {time && <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">{time}</span>}
        {view.note && <span className="mt-1 block text-sm">{view.note}</span>}
        {view.movedFrom && <span className="mt-1 block text-sm">Moved from {view.movedFrom}</span>}
        <span className="mt-2 block"><StatusChip label={view.chip} tone={view.tone} /></span>
      </Tile>
      <Tile icon={MapPin} label="Venue">
        <span className="font-semibold">{event.islandWide ? 'Held across the island' : (event.venueName || event.destination?.name || 'Sri Lanka')}</span>
        {!event.islandWide && event.venueAddress && <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">{event.venueAddress}</span>}
      </Tile>
      <Tile icon={Ticket} label="Price">
        <span className="font-semibold">{price.band}</span>
        {price.detail && <span className="mt-1 block text-sm text-gray-700 dark:text-gray-300">{price.detail}</span>}
      </Tile>
      {local && <p className="sm:col-span-3 text-sm text-gray-700 dark:text-gray-300">{local}</p>}
    </dl>
  );
};

export default EventInfoTiles;
