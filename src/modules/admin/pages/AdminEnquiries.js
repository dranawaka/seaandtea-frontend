import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock, Download, Inbox, RefreshCw, Search, Shield } from 'lucide-react';
import {
  escalateEnquiryDeskApi,
  getEnquiryCaseApi,
  getEnquiryDeskApi,
  markEnquirySpamApi,
  replyEnquiryDeskApi,
  resolveEnquiryDeskApi,
  revealEnquiryContactApi
} from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'traveler', label: 'Traveler Enquiries' },
  { id: 'report', label: 'Guide / Agency Reports' },
  { id: 'resolved', label: 'Resolved' }
];

const CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'DISPUTE', label: 'Dispute' },
  { id: 'CUSTOM_TOUR', label: 'Custom Tour Inquiry' },
  { id: 'AGENCY_REPORT', label: 'Agency Report' },
  { id: 'BOOKING_ISSUE', label: 'Booking Issue' }
];

const PRIORITIES = [
  { id: 'ALL', label: 'All' },
  { id: 'HIGH', label: 'High' },
  { id: 'MEDIUM', label: 'Medium' },
  { id: 'NORMAL', label: 'Normal' }
];

const CATEGORY_LABEL = {
  DISPUTE: 'Dispute',
  CUSTOM_TOUR: 'Custom Tour Inquiry',
  AGENCY_REPORT: 'Agency Report',
  BOOKING_ISSUE: 'Booking Issue'
};

const CATEGORY_CLASS = {
  DISPUTE: 'bg-rose-50 text-rose-700',
  CUSTOM_TOUR: 'bg-sky-50 text-sky-700',
  AGENCY_REPORT: 'bg-violet-50 text-violet-700',
  BOOKING_ISSUE: 'bg-emerald-50 text-emerald-700'
};

const PRIORITY_CLASS = {
  HIGH: 'bg-rose-50 text-rose-700',
  MEDIUM: 'bg-amber-50 text-amber-800',
  NORMAL: 'bg-gray-100 text-gray-600'
};

const WORKFLOW_LABEL = {
  AWAITING_ADMIN: 'Awaiting Admin',
  OPEN: 'Open',
  UNDER_REVIEW: 'Under Review',
  RESOLVED: 'Resolved'
};

const WORKFLOW_CLASS = {
  AWAITING_ADMIN: 'bg-amber-50 text-amber-800',
  OPEN: 'bg-sky-50 text-sky-700',
  UNDER_REVIEW: 'bg-amber-50 text-amber-800',
  RESOLVED: 'bg-emerald-50 text-emerald-700'
};

const ROLE_LABEL = {
  TRAVELER: 'Traveler',
  GUIDE: 'Guide',
  ADMIN: 'Admin',
  SYSTEM: 'System Alert',
  INTERNAL: 'Internal note'
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const inTab = (item, tab) => {
  if (tab === 'resolved') return item.resolved;
  if (item.resolved) return false;
  if (tab === 'traveler') return item.category === 'CUSTOM_TOUR';
  if (tab === 'report') return item.category === 'AGENCY_REPORT';
  return true;
};

const referenceWord = (item) => {
  if (item.category === 'AGENCY_REPORT') return 'Report';
  if (item.category === 'CUSTOM_TOUR') return 'Inquiry';
  return 'Booking';
};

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

const formatDay = (value) => {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  if (!year || !month || !day) return '';
  return `${String(day).padStart(2, '0')} ${MONTHS[Number(month) - 1] || ''} ${year}`;
};

const clock = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const auditStamp = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-GB', { month: 'short' });
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${day} ${month}, ${time}`;
};

const formatMinutes = (value) => {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const minutes = Math.max(0, Math.round(Number(value)));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const downloadCsv = (rows) => {
  const header = ['Reference', 'Category', 'Title', 'Parties', 'Summary', 'Priority', 'Status', 'Opened', 'SLA breach'];
  const lines = [
    header.join(','),
    ...rows.map((row) => [
      row.reference,
      CATEGORY_LABEL[row.category] || row.category,
      row.title,
      row.parties,
      row.summary,
      row.priority,
      WORKFLOW_LABEL[row.workflow] || row.workflow,
      row.activityAt,
      row.slaBreach ? 'Yes' : 'No'
    ].map(csvCell).join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'enquiries-reports.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const Pill = ({ className, children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{children}</span>
);

const KpiCard = ({ icon: Icon, iconClass, label, value, hint, hintClass }) => (
  <div className="rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <Icon className={`h-4 w-4 ${iconClass}`} aria-hidden="true" />
    </div>
    <p className="mt-2 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">{value}</p>
    {hint && <p className={`mt-1 text-xs font-medium ${hintClass || 'text-gray-500'}`}>{hint}</p>}
  </div>
);

export default function AdminEnquiries() {
  const { token } = useAuth();
  const [desk, setDesk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailNonce, setDetailNonce] = useState(0);
  const [reason, setReason] = useState('');
  const [contacts, setContacts] = useState(null);
  const [composer, setComposer] = useState('public');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async (quiet) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await getEnquiryDeskApi(token);
      setDesk(data || { kpis: {}, cases: [] });
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load the queue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load(false);
  }, [token, load]);

  const cases = useMemo(() => desk?.cases || [], [desk]);
  const kpis = desk?.kpis || {};
  const counts = useMemo(() => ({
    all: cases.filter((item) => inTab(item, 'all')).length,
    traveler: cases.filter((item) => inTab(item, 'traveler')).length,
    report: cases.filter((item) => inTab(item, 'report')).length,
    resolved: cases.filter((item) => inTab(item, 'resolved')).length
  }), [cases]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return cases.filter((item) => {
      if (!inTab(item, tab)) return false;
      if (category !== 'ALL' && item.category !== category) return false;
      if (priority !== 'ALL' && item.priority !== priority) return false;
      if (!needle) return true;
      const haystack = [item.reference, item.title, item.parties, item.travelerName, item.operatorName, item.summary]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [cases, tab, category, priority, query]);

  useEffect(() => {
    if (!cases.length) return;
    const current = cases.find((row) => row.key === selected);
    if (current && inTab(current, tab)) return;
    const first = cases.find((row) => inTab(row, tab));
    setSelected(first ? first.key : null);
  }, [cases, selected, tab]);

  const item = cases.find((row) => row.key === selected) || null;
  const caseKind = item?.kind;
  const caseId = item?.id;

  useEffect(() => {
    setContacts(null);
    setReason('');
    setDraft('');
    setActionError('');
    setNotice('');
  }, [selected]);

  useEffect(() => {
    if (!token || !caseKind || caseId == null) {
      setDetail(null);
      return undefined;
    }
    let cancelled = false;
    getEnquiryCaseApi(caseKind, caseId, token)
      .then((data) => { if (!cancelled) setDetail(data); })
      .catch((err) => { if (!cancelled) setActionError(err.message || 'Could not open this case.'); });
    return () => { cancelled = true; };
  }, [token, caseKind, caseId, detailNonce]);

  const run = async (name, action, success) => {
    setBusy(name);
    setActionError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
      setDetailNonce((value) => value + 1);
      await load(true);
    } catch (err) {
      setActionError(err.message || 'That action failed.');
    } finally {
      setBusy('');
    }
  };

  const reveal = () => {
    if (!item) return;
    if (reason.trim().length < 10) {
      setActionError('Give a reason of at least 10 characters.');
      setNotice('');
      return;
    }
    run('reveal', async () => {
      const revealed = await revealEnquiryContactApi(item.kind, item.id, reason.trim(), token);
      setContacts(revealed);
    }, 'Contact details revealed for this case.');
  };

  const send = () => {
    if (!item || !draft.trim()) return;
    const internal = composer === 'internal';
    run('send', async () => {
      await replyEnquiryDeskApi(item.kind, item.id, { body: draft.trim(), mode: internal ? 'INTERNAL' : 'PUBLIC' }, token);
      setDraft('');
    }, internal ? 'Internal note saved.' : 'Message sent to the parties.');
  };

  const delta = kpis.avgFirstResponseDeltaMinutes;
  const deltaHint = delta == null
    ? 'No prior day to compare'
    : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(Math.round(delta))}m from yesterday`;
  const revealAudit = contacts?.at ? { adminId: contacts.adminId, at: contacts.at } : detail?.reveal;
  const timeline = detail?.timeline || [];

  return (
    <AdminShell wide compact>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Enquiries & Reports</h1>
          <p className="mt-1 text-sm text-gray-500">Admin / Enquiries</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCsv(visible)}
            disabled={!visible.length}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Inbox}
          iconClass="text-gray-400"
          label="Open Enquiries"
          value={loading && !desk ? '…' : kpis.openEnquiries ?? 0}
          hint={kpis.slaBreaches ? `${kpis.slaBreaches} awaiting response > 2h` : 'None waiting over 2 hours'}
          hintClass={kpis.slaBreaches ? 'text-rose-600' : 'text-gray-500'}
        />
        <KpiCard
          icon={AlertTriangle}
          iconClass="text-amber-500"
          label="Active Reports / Disputes"
          value={loading && !desk ? '…' : kpis.activeDisputes ?? 0}
          hint={kpis.highPriority ? `${kpis.highPriority} high priority` : 'No high-priority cases'}
          hintClass={kpis.highPriority ? 'text-rose-600' : 'text-gray-500'}
        />
        <KpiCard
          icon={Shield}
          iconClass="text-gray-400"
          label="Contact Reveals Today"
          value={loading && !desk ? '…' : kpis.contactRevealsToday ?? 0}
          hint="Audited overrides"
        />
        <KpiCard
          icon={Clock}
          iconClass="text-emerald-500"
          label="Avg. First Response"
          value={loading && !desk ? '…' : formatMinutes(kpis.avgFirstResponseMinutes)}
          hint={deltaHint}
          hintClass={delta == null ? 'text-gray-500' : delta <= 0 ? 'text-emerald-600' : 'text-rose-600'}
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Queue">
          {TABS.map((entry) => {
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(entry.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                {entry.label} ({counts[entry.id] || 0})
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative block">
            <span className="sr-only">Search traveler, guide, booking ID</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search traveler, guide, booking ID..."
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none sm:w-72"
            />
          </label>
          <label className="text-sm text-gray-600">
            <span className="sr-only">Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm" aria-label="Category">
              {CATEGORIES.map((entry) => <option key={entry.id} value={entry.id}>Category: {entry.label}</option>)}
            </select>
          </label>
          <label className="text-sm text-gray-600">
            <span className="sr-only">Priority</span>
            <select value={priority} onChange={(event) => setPriority(event.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm" aria-label="Priority">
              {PRIORITIES.map((entry) => <option key={entry.id} value={entry.id}>Priority: {entry.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="max-h-[760px] space-y-3 overflow-y-auto pr-1" aria-label="Cases">
          {loading && !desk && <p className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500">Loading the queue…</p>}
          {!loading && visible.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">No cases match this view.</p>
          )}
          {visible.map((row) => {
            const active = row.key === selected;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() => setSelected(row.key)}
                aria-current={active ? 'true' : undefined}
                className={`w-full rounded-xl border px-4 py-3 text-left shadow-sm transition ${active ? 'border-gray-900 bg-gray-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill className={CATEGORY_CLASS[row.category] || 'bg-gray-100 text-gray-700'}>{CATEGORY_LABEL[row.category] || row.category}</Pill>
                      <span className="text-xs text-gray-500">{referenceWord(row)} #{row.reference}</span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-gray-900">{row.title || 'Untitled case'}</p>
                    {row.parties && <p className="mt-0.5 truncate text-xs text-gray-500">{row.parties}</p>}
                    {row.summary && <p className="mt-2 line-clamp-2 text-sm text-gray-600">{row.summary}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-xs text-gray-400">{shortAgo(row.activityAt)}</span>
                    <span className="text-[11px] uppercase tracking-wide text-gray-400">Priority</span>
                    <Pill className={PRIORITY_CLASS[row.priority] || PRIORITY_CLASS.NORMAL}>{row.priority === 'HIGH' ? 'High' : row.priority === 'MEDIUM' ? 'Medium' : 'Normal'}</Pill>
                    <Pill className={WORKFLOW_CLASS[row.workflow] || WORKFLOW_CLASS.OPEN}>{WORKFLOW_LABEL[row.workflow] || row.workflow}</Pill>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm" aria-label="Thread inspector">
          {!item ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">Select a case to inspect it.</p>
          ) : (
            <div className="flex h-full flex-col">
              <div className="border-b border-gray-100 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">{`Thread Inspector — ${referenceWord(item)} #${item.reference}`}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {item.title}
                      {item.tourDate ? ` · ${formatDay(item.tourDate)}` : ''}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {item.travelerName ? `Traveler: ${item.travelerName}` : 'Traveler not named'}
                      {item.operatorName ? ` · ${item.operatorRole || 'Guide'}: ${item.operatorName}${item.place ? ` (${item.place})` : ''}` : ''}
                    </p>
                  </div>
                  <Pill className={item.priority === 'HIGH' ? 'bg-rose-50 text-rose-700' : item.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-800' : 'bg-gray-100 text-gray-600'}>
                    {`${item.priority === 'HIGH' ? 'Urgent' : item.priority === 'MEDIUM' ? 'Medium' : 'Normal'} · ${CATEGORY_LABEL[item.category] || 'Case'} · ${WORKFLOW_LABEL[item.workflow] || ''}`}
                  </Pill>
                </div>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Contact Reveal Policy Control</p>
                      <p className="mt-1 max-w-md text-xs text-gray-500">Require a reason to reveal telephone or email. This keeps contact details off the public thread and limits off-platform fee circumvention.</p>
                    </div>
                    <p className="text-xs font-medium text-gray-500">Current: {contacts ? 'ON (Visible)' : 'OFF (Hidden)'}</p>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={contacts ? 'true' : 'false'}
                      aria-label="Reveal contact info"
                      onClick={() => { if (contacts) setContacts(null); else reveal(); }}
                      className={`relative h-6 w-11 rounded-full transition ${contacts ? 'bg-gray-900' : 'bg-gray-200'}`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${contacts ? 'left-5' : 'left-0.5'}`} />
                    </button>
                    <span className="text-sm text-gray-700">Reveal Contact Info</span>
                  </div>
                  <label className="mt-3 block text-xs font-medium text-gray-500" htmlFor="reveal-reason">Reason to open a thread / reveal contact</label>
                  <textarea
                    id="reveal-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    rows={2}
                    placeholder="Enter administrative reason for thread escalation or contact reveal..."
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                  />
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-gray-500">
                      {revealAudit?.at
                        ? `Audit log: Last revealed by Admin #${revealAudit.adminId} on ${auditStamp(revealAudit.at)}`
                        : 'Audit log: No contact reveal has been recorded for this case.'}
                    </p>
                    <button
                      type="button"
                      onClick={reveal}
                      disabled={busy === 'reveal' || reason.trim().length < 10}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      {contacts ? 'Reveal again' : 'Toggle Reveal'}
                    </button>
                  </div>
                  {contacts && (
                    <dl className="mt-3 grid gap-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-800 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">Traveler</dt>
                        <dd>{contacts.travelerPhone || 'No telephone on file'}</dd>
                        <dd>{contacts.travelerEmail || 'No email on file'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">{contacts.operatorRole || 'Guide'}</dt>
                        <dd>{contacts.operatorPhone || 'No telephone on file'}</dd>
                        <dd>{contacts.operatorEmail || 'No email on file'}</dd>
                      </div>
                    </dl>
                  )}
                </div>

                <div className="max-h-64 space-y-3 overflow-y-auto pr-1" aria-label="Timeline">
                  {timeline.length === 0 && <p className="text-sm text-gray-500">No messages on this case yet.</p>}
                  {timeline.map((entry) => (
                    <div key={entry.id} className={`flex gap-3 ${entry.role === 'INTERNAL' ? 'rounded-lg bg-amber-50/70 px-2 py-2' : ''}`}>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600" aria-hidden="true">
                        {(entry.author || '?').slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-gray-900">
                            {ROLE_LABEL[entry.role] || entry.role}
                            {entry.author && entry.role !== 'SYSTEM' && entry.author !== ROLE_LABEL[entry.role] ? ` · ${entry.author}` : ''}
                          </p>
                          <time className="shrink-0 text-xs text-gray-400" dateTime={entry.at}>{clock(entry.at)}</time>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-700">{entry.body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex gap-4 border-b border-gray-100" role="tablist" aria-label="Composer">
                    <button type="button" role="tab" aria-selected={composer === 'internal'} onClick={() => setComposer('internal')} className={`pb-2 text-sm font-medium ${composer === 'internal' ? 'border-b-2 border-gray-900 text-gray-900' : 'text-gray-500'}`}>Internal Admin Notes</button>
                    <button type="button" role="tab" aria-selected={composer === 'public'} onClick={() => setComposer('public')} className={`pb-2 text-sm font-medium ${composer === 'public' ? 'border-b-2 border-gray-900 text-gray-900' : 'text-gray-500'}`}>Send Response</button>
                  </div>
                  <label className="sr-only" htmlFor="case-draft">{composer === 'internal' ? 'Internal note' : 'Reply to the parties'}</label>
                  <textarea
                    id="case-draft"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    rows={3}
                    placeholder="Type message to traveler & guide, or log internal note..."
                    className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                  />
                  {actionError && <p role="alert" className="mt-2 text-sm text-rose-700">{actionError}</p>}
                  {notice && <p role="status" className="mt-2 text-sm text-emerald-700">{notice}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={send}
                      disabled={!draft.trim() || busy === 'send'}
                      className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      {composer === 'internal' ? 'Save Internal Note' : 'Send Message to Parties'}
                    </button>
                    <button
                      type="button"
                      onClick={() => item && run('escalate', () => escalateEnquiryDeskApi(item.kind, item.id, token), 'Case escalated for review.')}
                      disabled={busy === 'escalate' || item.resolved}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 disabled:opacity-40"
                    >
                      Escalate Dispute
                    </button>
                    <button
                      type="button"
                      onClick={() => item && run('resolve', () => resolveEnquiryDeskApi(item.kind, item.id, composer === 'internal' ? draft.trim() : '', token), 'Case marked resolved.')}
                      disabled={busy === 'resolve' || item.resolved}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 disabled:opacity-40"
                    >
                      Mark Resolved
                    </button>
                    {item.kind === 'enquiry' && !item.resolved && (
                      <button
                        type="button"
                        onClick={() => run('spam', () => markEnquirySpamApi(item.id, token), 'Enquiry marked as spam.')}
                        disabled={busy === 'spam'}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:text-gray-800 disabled:opacity-40"
                      >
                        Mark spam
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
