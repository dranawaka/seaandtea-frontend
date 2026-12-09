import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { listAdminContactMessages } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { isSafeEmail } from '../../../shared/utils/contactText';
import AdminContactDetails from '../components/AdminContactDetails';
import AdminShell from '../components/AdminShell';

const whenLabel = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
};

export default function AdminContact() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    setLoading(true);
    listAdminContactMessages(token)
      .then((data) => {
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load messages.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AdminShell title="Contact" description="Emails, phone numbers, and the address shown on the site, plus messages from the contact form.">
      <AdminContactDetails token={token} />
      {error && (
        <p className="mb-4 flex items-center text-red-700" role="alert">
          <AlertCircle className="mr-2 h-5 w-5" />
          {error}
        </p>
      )}
      {loading && <p className="text-gray-600">Loading messages…</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-gray-600">No messages yet.</p>
      )}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-gray-900">{row.subject}</h2>
              <p className="text-sm text-gray-500">{whenLabel(row.createdAt)}</p>
            </div>
            <p className="mt-1 text-sm text-gray-700">
              {row.name} · {isSafeEmail(row.email)
                ? <a className="text-primary-700 underline" href={`mailto:${encodeURIComponent(row.email.trim())}`}>{row.email}</a>
                : row.email}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-gray-800">{row.message}</p>
            {!row.emailed && (
              <p className="mt-3 text-sm text-amber-800">Saved here. It was not emailed to the inbox.</p>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
