import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Edit2, Eye, RefreshCw, UserCheck, XCircle } from 'lucide-react';
import { getAdminGuides, rejectGuideApi, verifyGuideApi } from '../../../shared/config/api';
import { useDialog } from '../../../shared/context/DialogContext';

const statusClass = (status) => {
  if (status === 'VERIFIED') return 'bg-green-100 text-green-800';
  if (status === 'REJECTED') return 'bg-red-100 text-red-800';
  return 'bg-amber-100 text-amber-800';
};

const joinLabels = (items, key) => {
  if (!Array.isArray(items) || items.length === 0) return '—';
  const labels = items
    .map((item) => (typeof item === 'string' ? item : item?.[key]))
    .filter(Boolean);
  return labels.length ? labels.join(', ') : '—';
};

const guideName = (guide) =>
  [guide.userFirstName, guide.userLastName].filter(Boolean).join(' ') || guide.userEmail || 'Guide';

const specialtyName = (item) => (typeof item === 'string' ? item : item?.specialty);

const matchesGuide = (guide, { query, region, specialty }) => {
  const needle = (query || '').trim().toLowerCase();
  if (needle) {
    const haystack = [
      guideName(guide),
      guide.userEmail,
      guide.publicLicenceLabel,
      guide.address,
      guide.companyName
    ].filter(Boolean).join(' ').toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  if (region && region !== 'ALL') {
    const place = `${guide.address || ''} ${guide.companyName || ''}`.toLowerCase();
    const parts = region.split('|').map((part) => part.trim().toLowerCase()).filter(Boolean);
    if (!parts.some((part) => place.includes(part))) return false;
  }
  if (specialty && specialty !== 'ALL') {
    const names = (guide.specialties || []).map(specialtyName).filter(Boolean);
    if (!names.some((name) => name.toLowerCase() === specialty.toLowerCase())) return false;
  }
  return true;
};

const EmptyQueue = ({ onViewVerified }) => (
  <div className="px-6 py-14 text-center">
    <EmptyMark />
    <h3 className="mt-4 text-lg font-semibold text-ink">No guides waiting for approval</h3>
    <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
      All pending applications have been processed. Review verified profiles across Sri Lanka.
    </p>
    {onViewVerified && (
      <button
        type="button"
        onClick={onViewVerified}
        className="mt-6 rounded-lg border border-primary-200 bg-white px-4 py-2 text-sm font-semibold text-primary-800 hover:bg-primary-50"
      >
        View verified guides
      </button>
    )}
  </div>
);

const EmptyMark = () => (
  <svg viewBox="0 0 160 110" className="mx-auto h-24 w-36" aria-hidden="true">
    <rect x="46" y="18" width="68" height="80" rx="8" fill="#F4F7FB" stroke="#1B3358" strokeWidth="2" />
    <rect x="58" y="10" width="44" height="16" rx="4" fill="#E6EDF6" stroke="#1B3358" strokeWidth="2" />
    <path d="M60 44h40M60 56h32M60 68h24" stroke="#93A9C9" strokeWidth="3" strokeLinecap="round" />
    <circle cx="112" cy="78" r="16" fill="#FBF6E8" stroke="#A67C12" strokeWidth="2" />
    <circle cx="112" cy="78" r="6" fill="none" stroke="#1B3358" strokeWidth="2" />
    <path d="M122 88l10 10" stroke="#1B3358" strokeWidth="2" strokeLinecap="round" />
    <path d="M28 72c8-16 18-16 22 0" fill="#E6EDF6" stroke="#2C4A73" strokeWidth="2" />
    <path d="M34 70c6-10 12-10 14 0" fill="#F4F7FB" stroke="#2C4A73" strokeWidth="2" />
  </svg>
);

const GuideApprovalQueue = ({
  token,
  status = 'PENDING',
  onChanged,
  variant = 'table',
  previewLimit = 4,
  query = '',
  region = 'ALL',
  specialty = 'ALL',
  refreshKey = 0,
  onListed,
  onViewVerified
}) => {
  const { confirm } = useDialog();
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [actingId, setActingId] = useState(null);

  const load = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      const list = await getAdminGuides(token, status === 'ALL' ? null : status);
      setGuides(list);
    } catch (err) {
      setGuides([]);
      setError(err.message || 'Failed to load guides.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, status, refreshKey]);

  const shown = guides.filter((guide) => matchesGuide(guide, { query, region, specialty }));
  const filtersActive = Boolean((query || '').trim()) || (region && region !== 'ALL') || (specialty && specialty !== 'ALL');

  useEffect(() => {
    if (onListed) onListed(shown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guides, query, region, specialty, status]);

  const flash = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 3000);
  };

  const approve = async (guideId) => {
    try {
      setActingId(guideId);
      setError(null);
      await verifyGuideApi(guideId, token);
      setGuides((prev) => (
        status === 'PENDING'
          ? prev.filter((guide) => guide.id !== guideId)
          : prev.map((guide) => (guide.id === guideId ? { ...guide, verificationStatus: 'VERIFIED' } : guide))
      ));
      flash('Guide approved.');
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || 'Failed to approve guide.');
    } finally {
      setActingId(null);
    }
  };

  const reject = async (guideId) => {
    if (!(await confirm({
      title: 'Reject this guide profile?',
      message: 'The guide stays in the system as rejected.',
      confirmLabel: 'Reject guide',
      danger: true
    }))) return;
    try {
      setActingId(guideId);
      setError(null);
      await rejectGuideApi(guideId, token, 'Rejected during admin review');
      setGuides((prev) => (
        status === 'PENDING' || status === 'VERIFIED'
          ? prev.filter((guide) => guide.id !== guideId)
          : prev.map((guide) => (guide.id === guideId ? { ...guide, verificationStatus: 'REJECTED' } : guide))
      ));
      flash('Guide rejected.');
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || 'Failed to reject guide.');
    } finally {
      setActingId(null);
    }
  };

  const title = status === 'PENDING'
    ? 'Guide approval queue'
    : status === 'VERIFIED'
      ? 'Verified guides'
      : status === 'REJECTED'
        ? 'Rejected guides'
        : 'All guides';

  const empty = status === 'PENDING'
    ? 'No guides are waiting for approval.'
    : 'No guides match this filter.';

  const placeOf = (guide) => (guide.companyName || guide.address || '').trim();

  const subtitleOf = (guide) => {
    const specialties = joinLabels(guide.specialties, 'specialty');
    const languages = joinLabels(guide.languages, 'language');
    const lead = specialties !== '—' ? specialties : (guide.publicLicenceLabel || '');
    return [lead, languages !== '—' ? languages : ''].filter(Boolean).join(' · ');
  };

  if (variant === 'compact') {
    const preview = guides.slice(0, previewLimit);
    return (
      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            {title}
            <span className="ml-2 inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
              {guides.length}
            </span>
          </h2>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && <p className="px-5 pb-2 text-sm text-red-700">{error}</p>}
        {success && <p className="px-5 pb-2 text-sm text-green-700">{success}</p>}

        {loading ? (
          <div className="px-5 pb-6 text-sm text-gray-500">Loading guides...</div>
        ) : guides.length === 0 ? (
          <div className="px-5 pb-6 text-sm text-gray-500">{empty}</div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {preview.map((guide) => {
              const pending = guide.verificationStatus === 'PENDING';
              const acting = actingId === guide.id;
              const place = placeOf(guide);
              const subtitle = subtitleOf(guide);
              return (
                <li key={guide.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-primary-100">
                    {guide.profilePictureUrl ? (
                      <img src={guide.profilePictureUrl} alt="" className="h-10 w-10 object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center">
                        <UserCheck className="h-5 w-5 text-primary-600" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      <Link to={`/admin/guide/${guide.id}`} className="hover:underline">
                        {guideName(guide)}
                      </Link>
                      {place ? <span className="font-medium text-gray-700"> — {place}</span> : null}
                    </p>
                    {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
                  </div>
                  <div className="flex flex-shrink-0 flex-col gap-1.5">
                    {pending && (
                      <button
                        type="button"
                        onClick={() => approve(guide.id)}
                        disabled={acting}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {acting ? 'Approving…' : 'Approve'}
                      </button>
                    )}
                    <Link
                      to={`/admin/guide/${guide.id}`}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-center text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Review
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-gray-100">
          <Link
            to="/admin/guides"
            className="block px-5 py-3 text-center text-sm text-gray-500 hover:text-gray-800"
          >
            {status === 'PENDING' ? 'View all pending queue' : 'View all guides'}
          </Link>
        </div>
      </section>
    );
  }

  const heading = status === 'PENDING'
    ? `Guide approval queue (${shown.length} pending)`
    : `${title} (${shown.length})`;

  return (
    <div className="mb-8 overflow-hidden rounded-xl border border-primary-100 bg-white shadow-card">
      <div className="border-b border-primary-100 px-5 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">{heading}</h2>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Refresh"
            className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="m-4 p-4 bg-red-50 border border-red-200 rounded-md flex">
          <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="m-4 p-4 bg-green-50 border border-green-200 rounded-md flex">
          <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
          <p className="ml-3 text-sm text-green-800">{success}</p>
        </div>
      )}

      {loading ? (
        <div className="p-6 text-center text-sm text-gray-500">
          <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-b-2 border-primary-700" />
          Loading guides...
        </div>
      ) : shown.length === 0 ? (
        error ? null : status === 'PENDING' && !filtersActive ? (
          <EmptyQueue onViewVerified={onViewVerified} />
        ) : (
          <div className="p-6 text-center text-sm text-gray-500">{filtersActive ? 'No guides match this search.' : empty}</div>
        )
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Guide</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Specialties</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Languages</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {shown.map((guide) => {
                const pending = guide.verificationStatus === 'PENDING';
                const acting = actingId === guide.id;
                return (
                  <tr key={guide.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-100 overflow-hidden flex items-center justify-center">
                          {guide.profilePictureUrl ? (
                            <img src={guide.profilePictureUrl} alt="" className="h-10 w-10 object-cover" />
                          ) : (
                            <UserCheck className="h-5 w-5 text-primary-600" />
                          )}
                        </div>
                        <div className="ml-4">
                          <Link to={`/admin/guide/${guide.id}`} className="text-sm font-medium text-primary-800 hover:underline">
                            {guideName(guide)}
                          </Link>
                          <div className="text-sm text-gray-500">{guide.userEmail || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 max-w-xs">{joinLabels(guide.specialties, 'specialty')}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 max-w-xs">{joinLabels(guide.languages, 'language')}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass(guide.verificationStatus)}`}>
                        {guide.verificationStatus || 'PENDING'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/guide/${guide.id}`}
                          className="inline-flex items-center px-3 py-2 border border-primary-300 text-sm font-medium rounded-md text-primary-800 bg-white hover:bg-primary-50"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Review
                        </Link>
                        {pending && (
                          <button
                            type="button"
                            onClick={() => approve(guide.id)}
                            disabled={acting}
                            className="inline-flex items-center px-3 py-2 border border-green-300 text-green-700 text-sm font-medium rounded-md hover:bg-green-50 disabled:opacity-50"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </button>
                        )}
                        {guide.verificationStatus !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => reject(guide.id)}
                            disabled={acting}
                            className="inline-flex items-center px-3 py-2 border border-red-300 text-red-700 text-sm font-medium rounded-md hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </button>
                        )}
                        <Link
                          to={`/admin/guide/${guide.id}/edit`}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                          <Edit2 className="h-4 w-4 mr-1" />
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default GuideApprovalQueue;
