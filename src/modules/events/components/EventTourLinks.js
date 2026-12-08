import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { getTourThingLinks, listEvents, setTourThingLinks } from '../../../shared/config/api';

const EventTourLinks = ({ tourId, readOnly }) => {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    listEvents({ size: 50 }).then((page) => setEvents(page?.content || [])).catch(() => setEvents([]));
    if (!tourId || !token) return;
    getTourThingLinks(tourId, token).then((links) => {
      setSelected((links || []).filter((link) => link.type === 'EVENT').map((link) => link.slug));
    }).catch(() => setSelected([]));
  }, [tourId, token]);

  const toggle = (slug) => {
    setSelected((current) => (current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]));
  };

  const save = async () => {
    const existing = tourId ? await getTourThingLinks(tourId, token) : [];
    const kept = (existing || []).filter((link) => link.type !== 'EVENT');
    const next = [
      ...kept.map((link) => ({ type: link.type, id: link.id })),
      ...selected.map((slug) => ({ type: 'EVENT', slug }))
    ];
    await setTourThingLinks(tourId, next, token);
    setNotice('Event links saved');
  };

  if (!tourId) return <p className="text-sm text-gray-700">Save the tour first, then link it to events.</p>;

  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold text-gray-900">Link this tour to events</legend>
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {events.map((event) => (
          <label key={event.slug} className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" disabled={readOnly} checked={selected.includes(event.slug)} onChange={() => toggle(event.slug)} />
            {event.name}
          </label>
        ))}
      </div>
      {!readOnly && <button type="button" className="btn-outline min-h-[44px]" onClick={save}>Save event links</button>}
      <p className="text-sm" aria-live="polite">{notice}</p>
    </fieldset>
  );
};

export default EventTourLinks;
