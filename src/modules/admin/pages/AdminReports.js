import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, Flag, RefreshCw, Search } from 'lucide-react';
import {
  escalateEnquiryDeskApi,
  getAdminReportApi,
  listAdminReportsApi,
  loadReportThreadApi,
  resolveEnquiryDeskApi
} from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const STATUSES = [
  { id: 'OPEN', label: 'Open' },
  { id: 'IN_REVIEW', label: 'In review' },
  { id: 'RESOLVED', label: 'Resolved' },
  { id: 'ALL', label: 'All' }
];

const TYPE_LABEL = {
  SPAM: 'Spam',
  SCAM_OR_PAYMENT_CONCERN: 'Scam or payment',
  HARASSMENT: 'Harassment',
  NOT_ARRANGED: 'Not arranged',
  OTHER: 'Other',
  AUTO_FLAG: 'Automatic flag'
};

const STATUS_LABEL = {
  OPEN: 'Open',
  IN_REVIEW: 'In review',
  RESOLVED: 'Resolved'
};

const STATUS_CLASS = {
  OPEN: 'bg-amber-50 text-amber-800',
  IN_REVIEW: 'bg-sky-50 text-sky-700',
  RESOLVED: 'bg-emerald-50 text-emerald-700'
};

const SEVERE = new Set(['HARASSMENT', 'SCAM_OR_PAYMENT_CONCERN']);

const statusFromQuery = (value) => (STATUSES.some((entry) => entry.id === value) ? value : 'OPEN');

const typeLabel = (type) => TYPE_LABEL[type] || 'Report';

const shortAgo = (value) => {
  if (!value) return '';
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return '';
  const minutes = Math.max(0, Math.round((Date.now() - then.getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
};

const whenLabel = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const Pill = ({ className, children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{children}</span>
);

export default function AdminReports() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = statusFromQuery(searchParams.get('status'));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [reason, setReason] = useState('');
  const [thread, setThread] = useState(null);
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async (quiet) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await listAdminReportsApi(token);
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load reports.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load(false);
  }, [token, load]);

  const counts = useMemo(() => ({
    OPEN: rows.filter((row) => row.status === 'OPEN').length,
    IN_REVIEW: rows.filter((row) => row.status === 'IN_REVIEW').length,
    RESOLVED: rows.filter((row) => row.status === 'RESOLVED').length,
    ALL: rows.length
  }), [rows]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (!needle) return true;
      const haystack = [row.id, row.type, row.description, row.reporterName, row.bookingId, row.conversationId]
        .filter((part) => part != null)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [rows, status, query]);

  useEffect(() => {
    if (!visible.length) {
      setSelectedId(null);
      return;
    }
    if (!visible.some((row) => row.id === selectedId)) setSelectedId(visible[0].id);
  }, [visible, selectedId]);

  useEffect(() => {
    if (!token || selectedId == null) {
      setDetail(null);
      return undefined;
    }
    let cancelled = false;
    setDetail(null);
    setDetailError('');
    setThread(null);
    getAdminReportApi(selectedId, token)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) setDetailError(err.message || 'Could not load this report.');
      });
    return () => {
      cancelled = true;
    };
  }, [token, selectedId]);

  const setStatus = (next) => {
    setNotice('');
    setActionError('');
    const params = new URLSearchParams(searchParams);
    params.set('status', next);
    setSearchParams(params);
  };

  const applyStatus = (id, nextStatus, resolutionNote) => {
    setRows((current) => current.map((row) => (
      row.id === id ? { ...row, status: nextStatus, resolutionNote: resolutionNote ?? row.resolutionNote } : row
    )));
    setDetail((current) => (
      current && current.id === id ? { ...current, status: nextStatus, resolutionNote: resolutionNote ?? current.resolutionNote } : current
    ));
  };

  const markInReview = async () => {
    if (!detail || detail.status === 'RESOLVED') return;
    setBusy('review');
    setActionError('');
    setNotice('');
    try {
      await escalateEnquiryDeskApi('report', detail.id, token);
      applyStatus(detail.id, 'IN_REVIEW');
      setNotice('Marked in review.');
    } catch (err) {
      setActionError(err.message || 'Could not update this report.');
    } finally {
      setBusy('');
    }
  };

  const resolve = async () => {
    if (!detail || detail.status === 'RESOLVED') return;
    setBusy('resolve');
    setActionError('');
    setNotice('');
    try {
      const note = resolution.trim();
      await resolveEnquiryDeskApi('report', detail.id, note, token);
      applyStatus(detail.id, 'RESOLVED', note || detail.resolutionNote);
      setResolution('');
      setNotice('Report resolved.');
    } catch (err) {
      setActionError(err.message || 'Could not resolve this report.');
    } finally {
      setBusy('');
    }
  };

  const openThread = async () => {
    if (!detail) return;
    if (reason.trim().length < 10) {
      setActionError('Give a reason of at least 10 characters.');
      setNotice('');
      return;
    }
    setBusy('thread');
    setActionError('');
    setNotice('');
    try {
      const messages = await loadReportThreadApi(detail.id, reason.trim(), token);
      setThread(Array.isArray(messages) ? messages : []);
      setNotice('Conversation opened. A moderation notice was added to the thread.');
    } catch (err) {
      setActionError(err.message || 'Could not open the conversation.');
    } finally {
      setBusy('');
    }
  };

  const selected = detail && detail.id === selectedId ? detail : rows.find((row) => row.id === selectedId);

  return (
    <AdminShell
      title="Reports"
      description="Review conversation reports, open the thread when you need the full exchange, and mark each one handled."
      actions={(
        <button
          type="button"
          onClick={() => load(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      )}
    >
      {error && (
        <p role="alert" className="mb-4 flex items-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mr-2 h-4 w-4 flex-shrink-0" />
          {error}
        </p>
      )}
      {actionError && <p role="alert" className="mb-4 text-sm text-rose-700">{actionError}</p>}
      {notice && <p className="mb-4 text-sm text-emerald-700">{notice}</p>}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Report status">
          {STATUSES.map((entry) => {
            const active = status === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(entry.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                {entry.label} ({counts[entry.id] || 0})
              </button>
            );
          })}
        </div>
        <label className="relative block">
          <span className="sr-only">Search reports</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search reporter, type, or booking…"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none lg:w-72"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="max-h-[760px] space-y-3 overflow-y-auto pr-1" aria-label="Reports">
          {loading && <p className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500">Loading reports…</p>}
          {!loading && visible.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">No reports match this view.</p>
          )}
          {visible.map((row) => {
            const active = row.id === selectedId;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => {
                  setNotice('');
                  setActionError('');
                  setSelectedId(row.id);
                }}
                aria-current={active ? 'true' : undefined}
                className={`w-full rounded-xl border px-4 py-3 text-left shadow-sm transition ${active ? 'border-gray-900 bg-gray-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill className={SEVERE.has(row.type) ? 'bg-rose-50 text-rose-700' : 'bg-violet-50 text-violet-700'}>{typeLabel(row.type)}</Pill>
                      <span className="text-xs text-gray-500">Report #{row.id}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-gray-800">{row.description || 'No description'}</p>
                    <p className="mt-1 truncate text-xs text-gray-500">
                      {[row.reporterName ? `Reported by ${row.reporterName}` : 'Reporter not named', row.bookingId ? `Booking ${row.bookingId}` : ''].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-xs text-gray-400">{shortAgo(row.createdAt)}</span>
                    <Pill className={STATUS_CLASS[row.status] || STATUS_CLASS.OPEN}>{STATUS_LABEL[row.status] || row.status}</Pill>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm" aria-label="Report detail">
          {!selected ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">Select a report to review it.</p>
          ) : (
            <div>
              <div className="border-b border-gray-100 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
                      <Flag className="h-4 w-4 text-gray-400" aria-hidden="true" />
                      Report #{selected.id}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {typeLabel(selected.type)}
                      {selected.createdAt ? ` · ${whenLabel(selected.createdAt)}` : ''}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {selected.reporterName ? `Reported by ${selected.reporterName}` : 'Reporter not named'}
                      {selected.conversationId ? ` · Conversation ${selected.conversationId}` : ''}
                      {selected.bookingId ? ` · Booking ${selected.bookingId}` : ''}
                    </p>
                  </div>
                  <Pill className={STATUS_CLASS[selected.status] || STATUS_CLASS.OPEN}>{STATUS_LABEL[selected.status] || selected.status}</Pill>
                </div>
              </div>

              <div className="space-y-5 px-5 py-4">
                {detailError && <p role="alert" className="text-sm text-rose-700">{detailError}</p>}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">What was reported</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">{selected.description || 'No description was included.'}</p>
                </div>

                {selected.resolutionNote && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Resolution</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">{selected.resolutionNote}</p>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Saved excerpts</h3>
                  {!detail && !detailError && <p className="mt-2 text-sm text-gray-500">Loading excerpts…</p>}
                  {detail && (!detail.excerpts || detail.excerpts.length === 0) && (
                    <p className="mt-2 text-sm text-gray-500">No message excerpts were saved with this report.</p>
                  )}
                  {detail?.excerpts?.length > 0 && (
                    <ul className="mt-2 space-y-2">
                      {detail.excerpts.map((excerpt) => (
                        <li key={excerpt.messageId || excerpt.body} className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-800">
                          {excerpt.body || 'Empty message'}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {selected.status !== 'RESOLVED' && (
                  <div className="space-y-3 border-t border-gray-100 pt-4">
                    <label className="block text-sm text-gray-700">
                      Resolution note
                      <textarea
                        value={resolution}
                        onChange={(event) => setResolution(event.target.value)}
                        rows={2}
                        placeholder="Optional note kept on the report"
                        className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {selected.status === 'OPEN' && (
                        <button
                          type="button"
                          onClick={markInReview}
                          disabled={Boolean(busy) || !detail}
                          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {busy === 'review' ? 'Updating…' : 'Mark in review'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={resolve}
                        disabled={Boolean(busy) || !detail}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                      >
                        <CheckCircle className="h-4 w-4" aria-hidden="true" />
                        {busy === 'resolve' ? 'Resolving…' : 'Resolve'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3 border-t border-gray-100 pt-4">
                  <label className="block text-sm text-gray-700">
                    Reason to open the conversation
                    <textarea
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      rows={2}
                      aria-label="Reason to open the conversation"
                      placeholder="At least 10 characters. This is stored in the audit log."
                      className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                    />
                  </label>
                  <p className="text-xs text-gray-500">Opening the conversation adds a moderation notice that the parties can see.</p>
                  <button
                    type="button"
                    onClick={openThread}
                    disabled={Boolean(busy) || !detail || reason.trim().length < 10}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {busy === 'thread' ? 'Opening…' : 'Open conversation'}
                  </button>
                  {thread && (
                    <ul className="max-h-72 space-y-2 overflow-y-auto" aria-label="Conversation">
                      {thread.length === 0 && <li className="text-sm text-gray-500">This conversation has no messages.</li>}
                      {thread.map((message) => (
                        <li key={message.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-800">
                          <p className="text-xs text-gray-400">{message.kind === 'SYSTEM' ? (message.systemEventType || 'System') : `User ${message.senderId || ''}`} · {whenLabel(message.createdAt)}</p>
                          <p className="mt-1 whitespace-pre-wrap">{message.body || (message.kind === 'SYSTEM' ? 'System notice' : '')}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
