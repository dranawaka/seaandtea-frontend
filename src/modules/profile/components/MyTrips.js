import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, listBookings } from '../../../shared/config/api';
import { formatLkr, formatUsd } from '../../../shared/data/destinations';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';

const STATUS_TEXT = { PENDING: 'Waiting for the guide', REPLIED: 'The guide replied', CONFIRMED: 'Confirmed', DECLINED: 'Declined by the guide', CANCELLED: 'Cancelled', COMPLETED: 'Completed' };
const OPEN = ['PENDING', 'REPLIED', 'CONFIRMED'];
const CLOSED = ['DECLINED', 'CANCELLED'];

/** Trips someone already has stay listed when the Bookings switch is off. */
const MyTrips = () => {
  const features = useFeatures();
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    if (!token) return;
    setLoading(true);
    listBookings(token)
      .then((items) => setBookings(items || []))
      .catch((err) => setError(err.message || 'Could not load trips'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    setLoading(true);
    listBookings(token)
      .then((items) => { if (!cancelled) setBookings(items || []); })
      .catch((err) => { if (!cancelled) setError(err.message || 'Could not load trips'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  const cancel = async (id) => {
    setError('');
    try {
      await cancelBooking(id, token);
      load();
    } catch (err) {
      setError(err.message || 'Could not cancel this trip');
    }
  };

  if (!features.bookings && !loading && !error && bookings.length === 0) return <ArrangeTrip messages={features.messages} />;

  return (
    <section id="trips" className="scroll-mt-24 bg-white rounded-2xl border border-primary-100 shadow-card">
      <div className="px-6 py-5 border-b border-primary-100">
        <h2 className="font-display text-2xl text-primary-900">My Trips</h2>
      </div>
      <div className="px-6 py-5">
        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
        {loading ? (
          <p className="text-ink/50">Loading trips…</p>
        ) : bookings.length === 0 ? !error && (
          <p className="text-ink/70">
            No bookings yet. <Link to="/tours" className="font-semibold text-primary-700">Find an experience</Link>
          </p>
        ) : (
          <ul className="divide-y divide-primary-100">
            {bookings.map((booking) => (
              <li key={booking.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  {features.tours
                    ? <Link to={`/tour/${booking.tourId}`} className="font-semibold text-ink hover:text-primary-700">{booking.tourTitle}</Link>
                    : <p className="font-semibold text-ink">{booking.tourTitle}</p>}
                  <p className="text-sm text-ink/70">{booking.bookingDate} · {booking.destination} · {booking.numberOfPeople} people</p>
                  <p className="text-sm text-ink/50">
                    {STATUS_TEXT[booking.status] || booking.status}
                    {booking.paymentStatus === 'PAID' ? (CLOSED.includes(booking.status) ? ' · Paid, refund due' : ' · Paid') : ''}
                    {' · '}{booking.totalAmount ? `${formatLkr(booking.totalAmount)} (${formatUsd(booking.totalAmount)})` : 'Price agreed with the guide'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {features.payments && Boolean(booking.totalAmount) && !booking.threadId && booking.paymentStatus === 'PENDING' && OPEN.includes(booking.status) && (
                    <Link to={`/checkout/${booking.id}`} className="btn-primary text-sm py-2">Pay</Link>
                  )}
                  {OPEN.includes(booking.status) && (
                    <button type="button" className="btn-outline text-sm py-2" onClick={() => cancel(booking.id)}>Cancel</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

const ArrangeTrip = ({ messages }) => (
  <section id="trips" className="scroll-mt-24 bg-white rounded-2xl border border-primary-100 shadow-card">
    <div className="px-6 py-5 border-b border-primary-100">
      <h2 className="font-display text-2xl text-primary-900">Plan a trip</h2>
    </div>
    <p className="px-6 py-5 text-ink/70">
      Trips are arranged with the guide. <Link to="/guides" className="text-primary-700 font-semibold">{messages ? 'Message a guide' : 'Find a guide'}</Link>
    </p>
  </section>
);

export default MyTrips;
