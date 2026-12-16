import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listThreadsApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import DashboardShell from '../../../shared/components/dashboard/DashboardShell';
import { statusLabel } from '../utils/bookingStatus';
import { INBOX_FILTERS } from '../utils/inboxFilters';
import { DISCLAIMER } from '../utils/policy';

export default function EnquiryInbox({ scope, agencyId, children }) {
  const { token } = useAuth();
  const [filter, setFilter] = useState(scope === 'agency' ? 'unassigned' : 'needsReply');
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    listThreadsApi(token, { scope, agencyId, filter })
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message));
  }, [token, scope, agencyId, filter]);

  useEffect(() => { load(); }, [load]);

  return (
    <DashboardShell title={scope === 'agency' ? 'Agency inbox' : 'Enquiries'}>
      <p className="mb-3 text-sm text-gray-700">{DISCLAIMER}</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {INBOX_FILTERS.map((item) => (
          <button key={item.id} type="button" className={`min-h-[44px] rounded border px-3 ${filter === item.id ? 'border-primary-700 bg-primary-50 font-semibold text-primary-900' : ''}`} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded border bg-white p-3">
            <Link className="font-semibold text-gray-900" to={scope === 'agency' || !row.bookingId ? `/messages/t/${row.id}` : `/guide/bookings/${row.bookingId}`}>{row.tourTitle || row.counterpartName}</Link>
            <p className="text-sm text-gray-800">{row.reference} · {statusLabel(row)} · {row.preview}</p>
          </li>
        ))}
        {!rows.length && <li>No enquiries in this view.</li>}
      </ul>
      {children}
    </DashboardShell>
  );
}
