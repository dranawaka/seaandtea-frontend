import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, listBookings } from '../../../shared/config/api';
import { formatLkr, formatUsd } from '../../../shared/data/destinations';
import { useAuth } from '../../../shared/context/AuthContext';
import { FEATURE_SITE_PAYMENTS } from '../../../shared/config/features';

const MyTrips = () => {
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

  return (
    <section id="trips" className="scroll-mt-24 bg-white rounded-2xl border border-primary-100 shadow-card">
      <div className="px-6 py-5 border-b border-primary-100">
        <h2 className="font-display text-2xl text-primary-900">My Trips</h2>
      </div>
      <div className="px-6 py-5">
        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
        {loading ? (
          <p className="text-ink/50">Loading trips…</p>
        ) : bookings.length === 0 ? (
          <p className="text-ink/70">
            {FEATURE_SITE_PAYMENTS
              ? <>No bookings yet. <Link to="/tours" className="font-semibold text-primary-700">Find an experience</Link></>
              : <>Trips are arranged directly with your local guide. <Link to="/guides" className="font-semibold text-primary-700">Message a guide</Link></>}
          </p>
        ) : (
          <ul className="divide-y divide-primary-100">
            {bookings.map((booking) => (
              <li key={booking.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <Link to={`/tour/${booking.tourId}`} className="font-semibold text-ink hover:text-primary-700">{booking.tourTitle}</Link>
                  <p className="text-sm text-ink/70">{booking.bookingDate} · {booking.destination} · {booking.numberOfPeople} people</p>
                  <p className="text-sm text-ink/50">
                    {booking.status}
                    {FEATURE_SITE_PAYMENTS ? ` · ${booking.paymentStatus}` : ''}
                    {' · '}{formatLkr(booking.totalAmount)} ({formatUsd(booking.totalAmount)})
                  </p>
                </div>
                <div className="flex gap-2">
                  {FEATURE_SITE_PAYMENTS && booking.paymentStatus !== 'PAID' && booking.status !== 'CANCELLED' && (
                    <Link to={`/checkout/${booking.id}`} className="btn-primary text-sm py-2">Pay</Link>
                  )}
                  {booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && (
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

export default MyTrips;
