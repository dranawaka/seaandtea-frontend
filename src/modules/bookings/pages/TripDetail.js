import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingActionApi, getThreadApi, listBookings } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import ThreadView from '../../messages/components/ThreadView';
import TravellerArrangement from '../components/TravellerArrangement';
import { statusLabel } from '../utils/bookingStatus';
import { DISCLAIMER } from '../utils/policy';

export default function TripDetail() {
  const { reference } = useParams();
  const { token } = useAuth();
  const { messages } = useFeatures();
  const [booking, setBooking] = useState(null);
  const [thread, setThread] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    return listBookings(token)
      .then((rows) => {
        const match = (rows || []).find((row) => row.reference === reference || String(row.id) === reference);
        setBooking(match || null);
        if (match?.threadId && messages) return getThreadApi(match.threadId, token).then(setThread);
        return null;
      })
      .catch((err) => setError(err.message));
  }, [reference, token, messages]);

  useEffect(() => { load(); }, [load]);

  const act = async (action, body) => {
    try {
      await bookingActionApi(booking.id, action, body, token);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link className="text-sm text-primary-700" to="/trips">All trips</Link>
      <h1 className="my-3 text-3xl font-semibold text-gray-900">{booking?.tourTitle || 'Trip'}</h1>
      {booking && <p className="mb-2 text-gray-800">{booking.reference} · {statusLabel(booking)}</p>}
      <p className="mb-4 text-sm text-gray-700">{DISCLAIMER}</p>
      {error && <p role="alert">{error}</p>}
      {messages && thread && <ThreadView thread={thread} onChanged={load} />}
      {!messages && booking && <TravellerArrangement status={booking.status} arrangedState={booking.arrangedState} onAct={act} />}
    </div>
  );
}
