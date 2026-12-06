import React, { useEffect, useState } from 'react';
import {
  getAdminSettingApi,
  listAdminEnquiriesApi,
  listAdminReportsApi,
  loadReportThreadApi,
  markEnquirySpamApi,
  overrideEnquiryApi,
  putAdminSettingApi
} from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';
import { statusLabel } from '../../bookings/utils/bookingStatus';

export default function AdminEnquiries() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [reports, setReports] = useState([]);
  const [reason, setReason] = useState('');
  const [thread, setThread] = useState([]);
  const [setting, setSetting] = useState('OFF');
  const [error, setError] = useState('');

  const load = () => {
    listAdminEnquiriesApi(token, { page: 0, size: 20 }).then((page) => setRows(page?.content || [])).catch((err) => setError(err.message));
    listAdminReportsApi(token).then(setReports).catch(() => {});
    getAdminSettingApi('contact.reveal', token).then((row) => setSetting(row?.value || 'OFF')).catch(() => {});
  };

  useEffect(() => { if (token) load(); }, [token]);

  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-semibold">Enquiries</h1>
      {error && <p role="alert">{error}</p>}
      <ul className="mb-6 space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded border bg-white p-3">
            <p>{row.reference} · {row.tourTitle} · {statusLabel(row)} · {row.travellerName}</p>
            <button type="button" className="btn-outline mr-2 mt-2 min-h-[44px]" onClick={() => markEnquirySpamApi(row.id, token).then(load)}>Mark spam</button>
            <button type="button" className="btn-outline mt-2 min-h-[44px]" onClick={() => overrideEnquiryApi(row.id, 'CANCELLED', reason || 'Admin override', token).then(load)}>Override to not proceeding</button>
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-xl font-semibold">Reports</h2>
      <label className="mb-2 block text-sm">Reason to open a thread
        <input className="input-field" value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <ul className="space-y-2">
        {reports.map((report) => (
          <li key={report.id} className="rounded border bg-white p-3">
            <p>{report.type} · {report.status} · {report.excerpts} excerpts</p>
            <button type="button" className="btn-outline mt-2 min-h-[44px]" onClick={() => loadReportThreadApi(report.id, reason, token).then(setThread).catch((err) => setError(err.message))}>Open thread</button>
          </li>
        ))}
      </ul>
      {thread.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {thread.map((message) => <li key={message.id}>{message.kind}: {message.body || message.systemEventType}</li>)}
        </ul>
      )}
      <h2 className="mb-2 mt-6 text-xl font-semibold">Contact reveal</h2>
      <p className="text-sm text-gray-700">Current: {setting}</p>
      <button type="button" className="btn-outline mt-2 min-h-[44px]" onClick={() => putAdminSettingApi('contact.reveal', setting === 'OFF' ? '"AFTER_ARRANGED"' : '"OFF"', token).then(load)}>Toggle reveal</button>
    </AdminShell>
  );
}
