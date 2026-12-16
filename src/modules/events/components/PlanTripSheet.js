import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { useAuth } from '../../../shared/context/AuthContext';
import { apiRequest, createBooking, getEventTours, openThreadApi } from '../../../shared/config/api';
import { addDays, formatEventRange } from '../utils/dates';

const PlanTripSheet = ({ event, occurrence, open, onClose }) => {
  const features = useFeatures();
  const { token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const titleId = useId();
  const panel = useRef(null);
  const [tours, setTours] = useState([]);
  const [guides, setGuides] = useState([]);
  const [choice, setChoice] = useState('');
  const [arrive, setArrive] = useState('');
  const [leave, setLeave] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const dates = occurrence && occurrence.startDate ? formatEventRange(occurrence.startDate, occurrence.endDate) : 'the usual season';
    setMessage(`Hi, I'm planning to be in ${event.destination?.name || 'Sri Lanka'} for ${event.name} (${dates}). Could you help me plan a trip around it?`);
    if (occurrence && occurrence.dateStatus === 'CONFIRMED' && occurrence.startDate) {
      setArrive(addDays(occurrence.startDate, -1));
      setLeave(addDays(occurrence.endDate || occurrence.startDate, 1));
    }
    Promise.resolve(getEventTours(event.slug, { occurrenceId: occurrence?.id })).then((data) => {
      setTours(data?.tours || []);
      setGuides(data?.guides || []);
    }).catch(() => {
      setTours([]);
      setGuides([]);
    });
    panel.current?.focus();
  }, [open, event, occurrence]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (keyEvent) => {
      if (keyEvent.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const destination = event.destination?.name || '';

  const signIn = () => {
    sessionStorage.setItem('postLoginPath', `${window.location.pathname}${window.location.search}`);
    navigate('/login');
  };

  const submit = async (formEvent) => {
    formEvent.preventDefault();
    setError('');
    if (!features.enquiries) {
      navigate(`/guides?destination=${encodeURIComponent(destination)}`);
      return;
    }
    try {
      if (choice.startsWith('tour:')) {
        const tourId = Number(choice.slice(5));
        const booking = await createBooking({
          tourId,
          kind: 'ENQUIRY',
          date: arrive,
          numberOfPeople: Number(adults) + Number(children),
          adults: Number(adults),
          children: Number(children),
          message,
          eventOccurrenceId: occurrence?.id || null,
          eventSlug: event.slug,
          eventName: event.name,
          eventDates: formatEventRange(occurrence?.startDate, occurrence?.endDate)
        }, token);
        const threadId = booking?.threadId || booking?.thread?.id;
        navigate(threadId ? `/messages/t/${threadId}` : '/messages');
        return;
      }
      const guideId = Number(choice.slice(6));
      const thread = await openThreadApi({ providerType: 'GUIDE', providerId: guideId }, token);
      const threadId = thread?.id || thread?.threadId;
      if (threadId) {
        await apiRequest(`/threads/${threadId}/messages`, {
          method: 'POST',
          token,
          body: { body: message, payload: { context: { type: 'EVENT', slug: event.slug, occurrenceId: occurrence?.id || null } } }
        });
      }
      navigate(threadId ? `/messages/t/${threadId}` : '/messages');
    } catch (submitError) {
      setError(submitError.message || 'Could not send that message');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 lg:items-center" role="presentation">
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 text-gray-900 dark:bg-primary-900 dark:text-gray-100 lg:max-w-lg lg:rounded-2xl">
        <h2 id={titleId} className="font-display text-2xl">Plan a trip around this event</h2>
        <button type="button" className="btn-outline mt-3 min-h-[44px]" onClick={onClose}>Close</button>
        {!isAuthenticated && features.enquiries && (
          <div className="mt-4">
            <p>Sign in to message a guide</p>
            <button type="button" className="btn-primary mt-3 min-h-[44px]" onClick={signIn}>Sign in to message a guide</button>
          </div>
        )}
        {!features.enquiries && (
          <Link className="btn-primary mt-4 inline-flex min-h-[44px] items-center" to={`/guides?destination=${encodeURIComponent(destination)}`}>{features.messages ? 'Message a guide' : 'Find a guide'}</Link>
        )}
        {isAuthenticated && features.enquiries && (
          <form className="mt-4 space-y-3" onSubmit={submit}>
            <fieldset>
              <legend className="font-semibold">Choose</legend>
              {tours.map((tour) => (
                <label key={tour.id} className="mt-2 flex gap-2">
                  <input type="radio" name="choice" value={`tour:${tour.id}`} checked={choice === `tour:${tour.id}`} onChange={() => setChoice(`tour:${tour.id}`)} />
                  <span>{tour.title} · {tour.guide?.firstName || tour.guideFirstName || 'Guide'} · listed price — confirm in the chat</span>
                </label>
              ))}
              {guides.map((guide) => (
                <label key={guide.id} className="mt-2 flex gap-2">
                  <input type="radio" name="choice" value={`guide:${guide.id}`} checked={choice === `guide:${guide.id}`} onChange={() => setChoice(`guide:${guide.id}`)} />
                  <span>Ask {guide.firstName} near {destination}</span>
                </label>
              ))}
              {tours.length === 0 && guides.length === 0 && (
                <p className="mt-2">No Sea & Tea guides offer this near {destination || 'this place'} yet. <Link className="underline" to="/contact">Tell us what you need</Link></p>
              )}
            </fieldset>
            <label className="block text-sm">Arrive<input className="input-field mt-1" type="date" value={arrive} onChange={(event) => setArrive(event.target.value)} /></label>
            <label className="block text-sm">Leave<input className="input-field mt-1" type="date" value={leave} onChange={(event) => setLeave(event.target.value)} /></label>
            <label className="block text-sm">Adults<input className="input-field mt-1" type="number" min="1" value={adults} onChange={(event) => setAdults(event.target.value)} /></label>
            <label className="block text-sm">Children<input className="input-field mt-1" type="number" min="0" value={children} onChange={(event) => setChildren(event.target.value)} /></label>
            <label className="block text-sm">Message<textarea className="input-field mt-1" rows={4} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
            <p className="text-sm">Phone numbers and e-mails are hidden. Do not type them here.</p>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button type="submit" className="btn-primary min-h-[44px]" disabled={!choice}>Send</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PlanTripSheet;
