import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listBookings } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { statusLabel } from '../utils/bookingStatus';

export default function TripsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    listBookings(token).then(setRows).catch((err) => setError(err.message));
  }, [token]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-semibold text-gray-900">Your trips</h1>
      {error && <p role="alert">{error}</p>}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded border p-3">
            <Link className="font-medium text-gray-900" to={`/trips/${row.reference || row.id}`}>{row.tourTitle}</Link>
            <p className="text-sm text-gray-700">{row.reference} · {row.bookingDate} · {statusLabel(row)}</p>
            {row.hint && <p className="text-sm text-gray-600">{row.hint}</p>}
          </li>
        ))}
        {!rows.length && <li className="text-gray-700">You have no enquiries yet.</li>}
      </ul>
    </div>
  );
}
