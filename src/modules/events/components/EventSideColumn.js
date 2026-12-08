import React from 'react';
import EventDateCard from './EventDateCard';
import EventOrganizerCard from './EventOrganizerCard';
import EventPriceCard from './EventPriceCard';

const EventSideColumn = ({ event, occurrence, onPlan }) => (
  <div className="space-y-4 lg:sticky lg:top-24">
    <EventPriceCard event={event} occurrence={occurrence} onPlan={onPlan} />
    <EventDateCard event={event} occurrence={occurrence} />
    <EventOrganizerCard event={event} />
  </div>
);

export default EventSideColumn;
