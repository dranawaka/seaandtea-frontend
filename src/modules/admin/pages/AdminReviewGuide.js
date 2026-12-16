import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, Edit2, ExternalLink, ShieldCheck, XCircle } from 'lucide-react';
import { getGuideForAdmin, rejectGuideApi, verifyGuideApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { coverStyle } from '../../events/utils/cover';
import AdminShell from '../components/AdminShell';

const guideName = (guide) => {
  const combined = [guide?.userFirstName, guide?.userLastName].filter(Boolean).join(' ');
  return combined || guide?.companyName || (guide?.id ? `Guide #${guide.id}` : 'Guide');
};

const humanize = (value) => String(value || '')
  .toLowerCase()
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (char) => char.toUpperCase());

const money = (value) => {
  if (value == null || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return `$${number.toFixed(2)}`;
};

const fileLabel = (url) => {
  try {
    const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
    return name || 'Verification file';
  } catch {
    return 'Verification file';
  }
};

const isImage = (url) => /\.(png|jpe?g|gif|webp)(\?|$)/i.test(String(url || ''));

const formatWhen = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const statusMeta = (status) => {
  if (status === 'VERIFIED') return { label: 'Verified', className: 'bg-green-100 text-green-800' };
  if (status === 'REJECTED') return { label: 'Rejected', className: 'bg-red-100 text-red-800' };
  return { label: 'Pending review', className: 'bg-amber-100 text-amber-800' };
};

function Field({ label, children }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
      <div className="mt-1 text-sm text-ink">{children || <span className="text-gray-400">Not provided</span>}</div>
    </div>
  );
}

function FileLink({ url }) {
  const label = fileLabel(url);
  if (isImage(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block">
        <img src={url} alt={label} className="max-h-48 rounded-lg border border-primary-100 object-contain" />
        <span className="mt-1 block text-xs font-medium text-primary-800">{label}</span>
      </a>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-800 hover:underline"
    >
      {label}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

const AdminReviewGuide = () => {
  const { id: guideId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!guideId || !token) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const data = await getGuideForAdmin(guideId, token);
        if (!cancelled) setGuide(data);
      } catch (err) {
        if (!cancelled) setMessage({ type: 'error', text: err.message || 'Failed to load guide profile' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [guideId, token]);

  const approve = async () => {
    try {
      setActing(true);
      setMessage({ type: '', text: '' });
      const updated = await verifyGuideApi(guideId, token);
      setGuide((current) => ({ ...current, ...updated, verificationStatus: updated?.verificationStatus || 'VERIFIED' }));
      setMessage({ type: 'success', text: 'Guide approved. Their public profile is now live.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to approve guide.' });
    } finally {
      setActing(false);
    }
  };

  const reject = async () => {
    if (!window.confirm('Reject this guide profile? They will stay in the system as rejected.')) return;
    try {
      setActing(true);
      setMessage({ type: '', text: '' });
      const updated = await rejectGuideApi(guideId, token, 'Rejected during admin review');
      setGuide((current) => ({ ...current, ...updated, verificationStatus: updated?.verificationStatus || 'REJECTED' }));
      setMessage({ type: 'success', text: 'Guide rejected.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to reject guide.' });
    } finally {
      setActing(false);
    }
  };

  const name = guide ? guideName(guide) : '';
  const status = statusMeta(guide?.verificationStatus);
  const pending = guide?.verificationStatus === 'PENDING' || !guide?.verificationStatus;
  const submitted = formatWhen(guide?.createdAt);
  const documents = Array.isArray(guide?.verificationDocuments) ? guide.verificationDocuments.filter(Boolean) : [];
  const specialties = Array.isArray(guide?.specialties) ? guide.specialties : [];
  const languages = Array.isArray(guide?.languages) ? guide.languages : [];
  const picture = guide?.profilePictureUrl || '';
  const hourly = money(guide?.hourlyRate);
  const daily = money(guide?.dailyRate);

  return (
    <AdminShell
      title={guide ? `Review ${name}` : 'Review guide'}
      description="Read the profile, licence, and verification files before you approve or reject this guide."
      actions={(
        <button
          type="button"
          onClick={() => navigate('/admin/guides')}
          className="text-sm font-semibold text-ink/70 hover:text-primary-800"
        >
          Back to guides
        </button>
      )}
    >
      {message.text && (
        <div className={`mb-6 flex items-start rounded-xl p-4 ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.type === 'success'
            ? <CheckCircle className="mr-2 mt-0.5 h-5 w-5 shrink-0" />
            : <AlertCircle className="mr-2 mt-0.5 h-5 w-5 shrink-0" />}
          <p className="text-sm">{message.text}</p>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-primary-100 bg-white px-6 py-16 text-center shadow-card">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-b-2 border-primary-600" />
          <p className="text-sm text-ink/60">Loading guide profile...</p>
        </div>
      ) : !guide ? (
        <div className="rounded-2xl border border-primary-100 bg-white px-6 py-16 text-center shadow-card">
          <p className="text-sm text-ink/70">Guide profile not found.</p>
          <button type="button" onClick={() => navigate('/admin/guides')} className="mt-4 text-sm font-semibold text-primary-800 hover:underline">
            Back to guides
          </button>
        </div>
      ) : (
        <article className="overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-card">
          <div className="flex flex-col gap-6 border-b border-primary-100 px-6 py-6 sm:flex-row sm:items-start">
            <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-2xl bg-primary-100">
              {picture ? (
                <img src={picture} alt="" className="h-full w-full object-cover" style={coverStyle(guide)} />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-primary-700">
                  {(name || 'G').charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-ink">{name}</h2>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {status.label}
                </span>
              </div>
              {guide.companyName && guide.companyName !== name && (
                <p className="mt-1 text-sm text-gray-600">{guide.companyName}</p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                {[guide.userEmail, submitted ? `Submitted ${submitted}` : null].filter(Boolean).join(' · ') || 'No account email'}
              </p>
              {guide.bio ? (
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-gray-700">{guide.bio}</p>
              ) : (
                <p className="mt-4 text-sm text-gray-400">No bio yet.</p>
              )}
            </div>
          </div>

          <div className="grid gap-8 px-6 py-6 lg:grid-cols-2">
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">What travelers will see</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Hourly rate">{hourly}</Field>
                <Field label="Daily rate">{daily}</Field>
                <Field label="Response time">{guide.responseTimeHours != null ? `${guide.responseTimeHours} hours` : null}</Field>
                <Field label="Availability">{guide.isAvailable === false ? 'Not accepting inquiries' : 'Available'}</Field>
                <Field label="Place">{guide.address || guide.companyName}</Field>
                <Field label="Website">
                  {guide.website ? (
                    <a href={guide.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-800 hover:underline">
                      {guide.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                    </a>
                  ) : null}
                </Field>
              </div>
              <div className="mt-5">
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Specialties</p>
                {specialties.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-400">None added</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {specialties.map((item, index) => {
                      const label = typeof item === 'string' ? item : item?.specialty;
                      const years = typeof item === 'object' ? item?.yearsExperience : null;
                      const certificate = typeof item === 'object' ? item?.certificationUrl : null;
                      return (
                        <li key={`${label}-${index}`} className="text-sm text-ink">
                          <span className="font-medium">{label || 'Specialty'}</span>
                          {years != null && years !== '' ? <span className="text-gray-500"> · {years} years</span> : null}
                          {certificate ? (
                            <span className="mt-1 block">
                              <FileLink url={certificate} />
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="mt-5">
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Languages</p>
                {languages.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-400">None added</p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {languages.map((item, index) => {
                      const label = typeof item === 'string' ? item : item?.language;
                      const level = typeof item === 'object' ? item?.proficiencyLevel : null;
                      return (
                        <li key={`${label}-${index}`} className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                          {label}{level ? ` · ${humanize(level)}` : ''}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">Kept off the public profile</h3>
              <p className="mt-2 text-xs text-gray-500">National ID, licence number, and verification files are for this review only.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="National ID">{guide.nationalId}</Field>
                <Field label="Licence number">{guide.licenceNumber || guide.publicLicenceLabel}</Field>
                <Field label="Account email">{guide.userEmail}</Field>
                <Field label="Public phone">{guide.publicPhone}</Field>
                <Field label="Second phone">{guide.publicPhoneSecondary}</Field>
                <Field label="Public email">{guide.publicEmail}</Field>
              </div>
              <div className="mt-5">
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Verification files</p>
                {documents.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-400">No verification files uploaded.</p>
                ) : (
                  <ul className="mt-2 space-y-3">
                    {documents.map((url) => (
                      <li key={url}>
                        <FileLink url={url} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-primary-100 px-6 py-4">
            {pending && (
              <button
                type="button"
                onClick={approve}
                disabled={acting}
                className="inline-flex items-center rounded-md border border-green-300 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-50 disabled:opacity-50"
              >
                <CheckCircle className="mr-1 h-4 w-4" />
                {acting ? 'Saving…' : 'Approve'}
              </button>
            )}
            {guide.verificationStatus !== 'REJECTED' && (
              <button
                type="button"
                onClick={reject}
                disabled={acting}
                className="inline-flex items-center rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <XCircle className="mr-1 h-4 w-4" />
                Reject
              </button>
            )}
            <Link
              to={`/admin/guide/${guide.id}/edit`}
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Edit2 className="mr-1 h-4 w-4" />
              Edit
            </Link>
            <Link
              to={`/guide/${guide.id}`}
              className="inline-flex items-center rounded-md border border-primary-200 px-3 py-2 text-sm font-medium text-primary-800 hover:bg-primary-50"
            >
              Preview public page
            </Link>
          </div>
        </article>
      )}
    </AdminShell>
  );
};

export default AdminReviewGuide;
