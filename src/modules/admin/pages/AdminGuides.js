import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Download, RefreshCw, Star, UserCheck, XCircle } from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import { getAdminGuides } from '../../../shared/config/api';
import { REGIONS } from '../../../shared/data/destinations';
import AdminShell from '../components/AdminShell';
import GuideApprovalQueue from '../components/GuideApprovalQueue';

const FILTERS = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'VERIFIED', label: 'Verified' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'ALL', label: 'All' }
];

const countOf = (guides, status) => (
  status === 'ALL' ? guides.length : guides.filter((guide) => guide.verificationStatus === status).length
);

const averageWaitHours = (pending) => {
  const hours = pending
    .map((guide) => (Date.now() - new Date(guide.createdAt).getTime()) / 36e5)
    .filter((value) => Number.isFinite(value) && value >= 0);
  if (!hours.length) return null;
  return Math.round(hours.reduce((sum, value) => sum + value, 0) / hours.length);
};

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const specialtyName = (item) => (typeof item === 'string' ? item : item?.specialty);

const AdminGuides = () => {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('status');
  const status = FILTERS.some((filter) => filter.id === requested) ? requested : 'PENDING';
  const query = searchParams.get('q') || '';
  const [region, setRegion] = useState('ALL');
  const [specialty, setSpecialty] = useState('ALL');
  const [guides, setGuides] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [visible, setVisible] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!token || typeof getAdminGuides !== 'function') return undefined;
    let cancelled = false;
    setLoaded(false);
    getAdminGuides(token)
      .then((list) => {
        if (!cancelled) setGuides(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setGuides([]);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, refreshKey]);

  const specialties = useMemo(() => {
    const names = new Set();
    guides.forEach((guide) => {
      (guide.specialties || []).forEach((item) => {
        const name = specialtyName(item);
        if (name) names.add(name);
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [guides]);

  const pending = guides.filter((guide) => guide.verificationStatus === 'PENDING');
  const verified = guides.filter((guide) => guide.verificationStatus === 'VERIFIED');
  const reviewed = verified.filter((guide) => Number(guide.totalReviews) > 0);
  const topRated = reviewed.filter((guide) => Number(guide.averageRating) >= 4.5);
  const ratingAverage = reviewed.length
    ? reviewed.reduce((sum, guide) => sum + Number(guide.averageRating), 0) / reviewed.length
    : null;
  const reviewTotal = reviewed.reduce((sum, guide) => sum + Number(guide.totalReviews || 0), 0);
  const wait = averageWaitHours(pending);
  const now = new Date();
  const newThisMonth = verified.filter((guide) => {
    const created = new Date(guide.createdAt);
    return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth();
  }).length;

  const setStatus = (next) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'PENDING') params.delete('status');
    else params.set('status', next);
    setSearchParams(params);
  };

  const exportCsv = () => {
    const header = ['Name', 'Email', 'Status', 'Specialties', 'Languages', 'Licence', 'Place', 'Rating', 'Reviews'];
    const rows = visible.map((guide) => [
      [guide.userFirstName, guide.userLastName].filter(Boolean).join(' '),
      guide.userEmail || '',
      guide.verificationStatus || '',
      (guide.specialties || []).map(specialtyName).filter(Boolean).join('; '),
      (guide.languages || []).map((item) => (typeof item === 'string' ? item : item?.language)).filter(Boolean).join('; '),
      guide.publicLicenceLabel || '',
      guide.companyName || guide.address || '',
      guide.averageRating ?? '',
      guide.totalReviews ?? ''
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'guides.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const dash = loaded ? null : '—';

  return (
    <AdminShell
      wide
      title="Guides"
      description="Approve guides who are waiting, or review verified and rejected profiles across Sri Lanka."
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending review"
          value={dash ?? pending.length}
          hint={pending.length === 0 ? 'All caught up' : (wait == null ? 'Waiting for review' : `Avg wait: ${wait}h`)}
          icon={Clock}
        />
        <StatCard
          label="Active verified guides"
          value={dash ?? verified.length}
          hint={newThisMonth > 0 ? `${newThisMonth} new this month` : 'Verified profiles'}
          hintClass={newThisMonth > 0 ? 'text-accent-700' : 'text-gray-500'}
          icon={UserCheck}
        />
        <StatCard
          label="Top rated"
          value={dash ?? topRated.length}
          hint={ratingAverage == null ? 'No reviews yet' : `${ratingAverage.toFixed(1)} ★ rating · ${reviewTotal} reviews`}
          icon={Star}
          iconClass="bg-accent-50 text-accent-700"
        />
        <StatCard
          label="Rejected"
          value={dash ?? countOf(guides, 'REJECTED')}
          hint="Profiles that were not approved"
          icon={XCircle}
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-1 border-b border-primary-100">
        {FILTERS.map((filter) => {
          const active = status === filter.id;
          const count = loaded ? countOf(guides, filter.id) : null;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatus(filter.id)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${
                active ? 'border-primary-800 text-ink' : 'border-transparent text-gray-500 hover:text-ink'
              }`}
            >
              {filter.label}
              {count != null && (
                <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs ${active ? 'bg-primary-100 text-primary-800' : 'text-gray-400'}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <p className="sr-only">Filters apply to the list below. The search box in the header filters by name, email, licence, and place.</p>
        <label className="min-w-0 flex-1 text-sm text-gray-600">
          <span className="sr-only">Region</span>
          <select
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="w-full rounded-lg border border-primary-100 bg-white px-3 py-2 text-sm text-ink"
            aria-label="Region"
          >
            <option value="ALL">Region: All Sri Lanka</option>
            {REGIONS.map((item) => (
              <option key={item.slug} value={(item.destinations || [item.name]).join('|')}>{item.name}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0 flex-1 text-sm text-gray-600">
          <span className="sr-only">Specialty</span>
          <select
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            className="w-full rounded-lg border border-primary-100 bg-white px-3 py-2 text-sm text-ink"
            aria-label="Specialty"
          >
            <option value="ALL">Specialty: All activities</option>
            {specialties.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          className="inline-flex items-center justify-center rounded-lg border border-primary-100 bg-white p-2 text-gray-600 hover:bg-primary-50"
          aria-label="Refresh guides"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!visible.length}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-100 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-primary-50 disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <GuideApprovalQueue
        token={token}
        status={status}
        query={query}
        region={region}
        specialty={specialty}
        refreshKey={refreshKey}
        onListed={setVisible}
        onViewVerified={() => setStatus('VERIFIED')}
        onChanged={() => setRefreshKey((value) => value + 1)}
      />
    </AdminShell>
  );
};

function StatCard({ label, value, hint, icon: Icon, hintClass, iconClass }) {
  return (
    <article className="rounded-xl border border-primary-100 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-gray-500">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconClass || 'bg-primary-50 text-primary-700'}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint && <p className={`mt-1 text-xs ${hintClass || 'text-gray-500'}`}>{hint}</p>}
    </article>
  );
}

export default AdminGuides;
