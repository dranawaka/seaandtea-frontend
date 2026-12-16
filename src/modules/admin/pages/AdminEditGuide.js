import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, Plus, ShieldCheck, X } from 'lucide-react';
import { buildApiUrl, API_CONFIG, getGuideForAdmin } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import ProfilePictureUpload from '../../../shared/components/ProfilePictureUpload';
import GuideCardPhotoEditor from '../components/GuideCardPhotoEditor';
import { axis, zoomAxis } from '../../events/utils/cover';
import AdminShell from '../components/AdminShell';

const GUIDE_LANGUAGES = [
  'English', 'Sinhala', 'Tamil', 'Hindi', 'Arabic', 'Chinese', 'French', 'German',
  'Italian', 'Japanese', 'Korean', 'Russian', 'Spanish', 'Dutch', 'Portuguese'
];

const LANGUAGE_FLAGS = {
  english: '🇺🇸', sinhala: '🇱🇰', sinhalese: '🇱🇰', tamil: '🇱🇰', french: '🇫🇷', german: '🇩🇪',
  spanish: '🇪🇸', hindi: '🇮🇳', japanese: '🇯🇵', chinese: '🇨🇳', arabic: '🇸🇦', portuguese: '🇵🇹',
  italian: '🇮🇹', russian: '🇷🇺', dutch: '🇳🇱', korean: '🇰🇷'
};

const fieldClass = (invalid) => `input-field py-2.5 ${invalid ? 'border-red-400 focus:border-red-400 focus:ring-red-200' : ''}`;

function languageFlag(name) {
  return LANGUAGE_FLAGS[String(name || '').trim().toLowerCase()] || '';
}

function yearsFromSpecialties(specialties) {
  const years = (Array.isArray(specialties) ? specialties : [])
    .map((item) => (item && typeof item === 'object' ? Number(item.yearsExperience) : NaN))
    .filter((value) => Number.isFinite(value) && value >= 0);
  return years.length ? String(Math.max(...years)) : '';
}

function textList(items, key) {
  return (Array.isArray(items) ? items : [])
    .map((item) => (typeof item === 'string' ? item : item?.[key] || ''))
    .filter(Boolean);
}

function guideName(guide) {
  const first = guide?.userFirstName || guide?.firstName || guide?.user?.firstName || '';
  const last = guide?.userLastName || guide?.lastName || guide?.user?.lastName || '';
  const combined = `${first} ${last}`.trim();
  return combined || guide?.fullName || (guide?.id ? `Guide #${guide.id}` : 'Guide');
}

function Field({ label, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-ink/80">{label}</label>
      {children}
      {error ? <p className="mt-1.5 text-sm text-red-600">{error}</p> : null}
      {hint ? <p className="mt-1.5 text-xs text-ink/50">{hint}</p> : null}
    </div>
  );
}

const emptyForm = () => ({
  bio: '',
  hourlyRate: '',
  dailyRate: '',
  responseTimeHours: '24',
  isAvailable: true,
  specialties: [],
  languages: [],
  address: '',
  nationalId: '',
  licenceNumber: '',
  yearsExperience: '',
  imageFocusX: 50,
  imageFocusY: 50,
  imageFocusZoom: 100
});

const formFromGuide = (data) => ({
  bio: data.bio || '',
  hourlyRate: data.hourlyRate != null ? String(data.hourlyRate) : '',
  dailyRate: data.dailyRate != null ? String(data.dailyRate) : '',
  responseTimeHours: data.responseTimeHours != null ? String(data.responseTimeHours) : '24',
  isAvailable: data.isAvailable !== false,
  specialties: textList(data.specialties, 'specialty'),
  languages: textList(data.languages, 'language'),
  address: data.address || '',
  nationalId: data.nationalId || '',
  licenceNumber: data.licenceNumber || '',
  yearsExperience: yearsFromSpecialties(data.specialties),
  imageFocusX: axis(data.imageFocusX),
  imageFocusY: axis(data.imageFocusY),
  imageFocusZoom: zoomAxis(data.imageFocusZoom)
});

const AdminEditGuide = () => {
  const { id: guideId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [guide, setGuide] = useState(null);
  const [pictureUrl, setPictureUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [specialtyDraft, setSpecialtyDraft] = useState('');
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!guideId || !token) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const data = await getGuideForAdmin(guideId, token);
        if (cancelled) return;
        setGuide(data);
        setPictureUrl(data.profilePictureUrl || '');
        setForm(formFromGuide(data));
      } catch (err) {
        if (!cancelled) setMessage({ type: 'error', text: err.message || 'Failed to load guide' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [guideId, token]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const commitTag = (field, draft, clearDraft) => {
    const value = draft.trim();
    if (!value) return;
    setForm((prev) => {
      const existing = (prev[field] || []).filter((item) => item.trim());
      if (existing.some((item) => item.toLowerCase() === value.toLowerCase())) return prev;
      return { ...prev, [field]: [...existing, value] };
    });
    clearDraft('');
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const removeTag = (field, index) => {
    setForm((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((_, i) => i !== index)
    }));
  };

  const validate = () => {
    const next = {};
    if (!(form.bio || '').trim()) next.bio = 'Bio is required';
    else if (form.bio.trim().length < 50) next.bio = 'Bio must be at least 50 characters';

    if (!form.hourlyRate || Number.isNaN(parseFloat(form.hourlyRate)) || parseFloat(form.hourlyRate) <= 0) {
      next.hourlyRate = 'Hourly rate must be greater than 0';
    }
    if (form.dailyRate !== '' && (Number.isNaN(parseFloat(form.dailyRate)) || parseFloat(form.dailyRate) <= 0)) {
      next.dailyRate = 'Daily rate must be greater than 0, or left empty';
    }
    const responseTime = Number(form.responseTimeHours);
    if (!Number.isInteger(responseTime) || responseTime < 1 || responseTime > 168) {
      next.responseTimeHours = 'Response time must be between 1 and 168 hours';
    }
    if (!(form.address || '').trim()) next.address = 'Address is required';
    else if (form.address.trim().length > 500) next.address = 'Address cannot exceed 500 characters';

    const years = Number(form.yearsExperience);
    if (form.yearsExperience === '' || !Number.isInteger(years) || years < 0 || years > 50) {
      next.yearsExperience = 'Enter years of experience from 0 to 50';
    }
    if ((form.nationalId || '').trim().length > 32) next.nationalId = 'National ID cannot exceed 32 characters';
    if ((form.licenceNumber || '').trim().length > 64) next.licenceNumber = 'Licence number cannot exceed 64 characters';

    const specialties = (form.specialties || []).filter((item) => item.trim());
    if (specialties.length === 0) next.specialties = 'At least one specialty is required';
    else if (specialties.length > 10) next.specialties = 'Maximum 10 specialties allowed';

    const languages = (form.languages || []).filter((item) => item.trim());
    if (languages.length === 0) next.languages = 'At least one language is required';
    else if (languages.length > 5) next.languages = 'Maximum 5 languages allowed';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const yearsExperience = Number(form.yearsExperience);
      const requestBody = {
        bio: form.bio.trim(),
        address: form.address.trim(),
        nationalId: form.nationalId.trim(),
        licenceNumber: form.licenceNumber.trim(),
        hourlyRate: parseFloat(form.hourlyRate),
        dailyRate: form.dailyRate ? parseFloat(form.dailyRate) : null,
        responseTimeHours: parseInt(form.responseTimeHours, 10),
        isAvailable: form.isAvailable,
        imageFocusX: axis(form.imageFocusX),
        imageFocusY: axis(form.imageFocusY),
        imageFocusZoom: zoomAxis(form.imageFocusZoom),
        verificationDocuments: Array.isArray(guide?.verificationDocuments) ? guide.verificationDocuments : [],
        specialties: form.specialties.filter((item) => item.trim()).map((specialty) => {
          const existing = (guide?.specialties || []).find((item) => (
            (typeof item === 'string' ? item : item?.specialty) === specialty.trim()
          ));
          return {
            specialty: specialty.trim(),
            yearsExperience,
            certificationUrl: existing && typeof existing === 'object' ? existing.certificationUrl || null : null
          };
        }),
        languages: form.languages.filter((item) => item.trim()).map((language) => {
          const existing = (guide?.languages || []).find((item) => (
            (typeof item === 'string' ? item : item?.language) === language.trim()
          ));
          const proficiency = existing && typeof existing === 'object' && existing.proficiencyLevel
            ? existing.proficiencyLevel
            : 'FLUENT';
          return { language: language.trim(), proficiencyLevel: proficiency };
        })
      };
      const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.UPDATE, { id: guideId });
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Failed to update guide');
      setGuide(data);
      setPictureUrl(data.profilePictureUrl || pictureUrl);
      setForm(formFromGuide({ ...data, profilePictureUrl: data.profilePictureUrl || pictureUrl }));
      setMessage({ type: 'success', text: 'Guide profile updated.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update guide' });
    } finally {
      setSaving(false);
    }
  };

  const name = guideName(guide);
  const specialtyCount = form.specialties.filter((item) => item.trim()).length;
  const languageCount = form.languages.filter((item) => item.trim()).length;
  const verified = guide?.verificationStatus === 'VERIFIED';

  return (
    <AdminShell
      title={guide ? `Edit ${name}` : 'Edit guide'}
      description="Update this guide’s profile the same way they can: photo, bio, rates, languages, and contact details stored on the account."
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
        <div className={`mb-6 flex items-start rounded-xl p-4 ${message.type === 'success' ? 'bg-primary-50 text-primary-800' : 'bg-red-50 text-red-800'}`}>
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
          <p className="text-sm text-ink/70">Guide not found.</p>
          <button type="button" onClick={() => navigate('/admin/guides')} className="mt-4 text-sm font-semibold text-primary-800 hover:underline">
            Back to guides
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-primary-100 bg-white shadow-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-primary-100 px-6 py-4">
            <ShieldCheck className="h-4 w-4 text-primary-700" />
            <h2 className="font-display text-xl text-primary-900">Guide Profile</h2>
            <span className="rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
              {verified ? 'Certified Guide' : guide.verificationStatus === 'REJECTED' ? 'Not approved' : 'Verification pending'}
            </span>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6 px-6 py-6">
            <div className="flex flex-col items-center border-b border-primary-100 pb-6">
              <ProfilePictureUpload
                variant="sidebar"
                currentImageUrl={pictureUrl}
                onImageUpdate={(url) => {
                  const next = url || '';
                  setPictureUrl(next);
                  setForm((current) => ({ ...current, imageFocusX: 50, imageFocusY: 50, imageFocusZoom: 100 }));
                  setGuide((current) => (current ? { ...current, profilePictureUrl: next || null } : current));
                }}
                guideId={guideId}
                userRole="GUIDE"
                disabled={saving}
              />
              <h3 className="mt-4 text-lg font-semibold text-ink">{name}</h3>
              {guide.userEmail && <p className="mt-1 text-sm text-ink/50">{guide.userEmail}</p>}
              <div className="mt-6 w-full text-left">
                <GuideCardPhotoEditor
                  url={pictureUrl}
                  alt={name}
                  name={name}
                  badgeLabel={verified ? 'Certified Guide' : guide.verificationStatus === 'REJECTED' ? 'Not approved' : 'Verification pending'}
                  dailyRate={form.dailyRate}
                  hourlyRate={form.hourlyRate}
                  focusX={form.imageFocusX}
                  focusY={form.imageFocusY}
                  zoom={form.imageFocusZoom}
                  idPrefix="guide-image"
                  emptyLabel="Upload a photo to position it"
                  onChange={(imageFocusX, imageFocusY, imageFocusZoom) => {
                    setForm((current) => ({ ...current, imageFocusX, imageFocusY, imageFocusZoom }));
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Address" error={errors.address} className="md:col-span-2">
                <input
                  value={form.address}
                  onChange={(event) => handleChange('address', event.target.value)}
                  placeholder="Street, city, and district"
                  className={fieldClass(errors.address)}
                />
              </Field>
              <Field label="National ID" hint="Stored on the account. It is not shown on the public profile." error={errors.nationalId}>
                <input
                  value={form.nationalId}
                  onChange={(event) => handleChange('nationalId', event.target.value)}
                  placeholder="NIC or national ID"
                  className={fieldClass(errors.nationalId)}
                />
              </Field>
              <Field label="Guide licence number" hint="Optional. Add it if they already have a tourism licence." error={errors.licenceNumber}>
                <input
                  value={form.licenceNumber}
                  onChange={(event) => handleChange('licenceNumber', event.target.value)}
                  placeholder="Licence number"
                  className={fieldClass(errors.licenceNumber)}
                />
              </Field>
              <Field label="Years of experience" error={errors.yearsExperience}>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="1"
                  value={form.yearsExperience}
                  onChange={(event) => handleChange('yearsExperience', event.target.value)}
                  placeholder="5"
                  className={fieldClass(errors.yearsExperience)}
                />
              </Field>
            </div>

            <Field label="Bio" error={errors.bio}>
              <textarea
                rows={4}
                value={form.bio}
                onChange={(event) => handleChange('bio', event.target.value)}
                placeholder="Tell travelers about this guide’s experience, expertise, and what makes them a great guide..."
                className={fieldClass(errors.bio)}
              />
              <p className="mt-1.5 text-right text-xs text-ink/45">{form.bio.length} characters · minimum 50</p>
            </Field>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <Field label="Hourly Rate" error={errors.hourlyRate}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">$</span>
                  <input type="number" min="0" step="0.01" value={form.hourlyRate} onChange={(event) => handleChange('hourlyRate', event.target.value)} placeholder="25.00" className={`${fieldClass(errors.hourlyRate)} pl-7 pr-14`} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-ink/40">USD</span>
                </div>
              </Field>
              <Field label="Daily Rate" error={errors.dailyRate}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">$</span>
                  <input type="number" min="0" step="0.01" value={form.dailyRate} onChange={(event) => handleChange('dailyRate', event.target.value)} placeholder="200.00" className={`${fieldClass(errors.dailyRate)} pl-7 pr-14`} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-ink/40">USD</span>
                </div>
              </Field>
              <Field label="Response Time" hint="Typically responds within" error={errors.responseTimeHours}>
                <div className="relative">
                  <input type="number" min="1" max="168" value={form.responseTimeHours} onChange={(event) => handleChange('responseTimeHours', event.target.value)} className={`${fieldClass(errors.responseTimeHours)} pr-16`} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink/40">hours</span>
                </div>
              </Field>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink/80">Specialties</p>
              <div className="flex flex-wrap gap-2">
                {form.specialties.map((specialty, index) => (
                  specialty.trim() ? (
                    <span key={`${specialty}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-sm text-primary-800">
                      {specialty}
                      <button type="button" onClick={() => removeTag('specialties', index)} className="text-primary-400 hover:text-primary-800" aria-label={`Remove ${specialty}`}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ) : null
                ))}
                {specialtyCount < 10 && (
                  <span className="inline-flex items-center rounded-full border border-dashed border-primary-300 pl-3 pr-1">
                    <input
                      value={specialtyDraft}
                      onChange={(event) => setSpecialtyDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          commitTag('specialties', specialtyDraft, setSpecialtyDraft);
                        }
                      }}
                      placeholder="+ Add Specialty"
                      className="w-32 bg-transparent py-1 text-sm text-ink placeholder:text-primary-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => commitTag('specialties', specialtyDraft, setSpecialtyDraft)} className="rounded-full p-1 text-primary-700 hover:bg-primary-50" aria-label="Add specialty">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              </div>
              {errors.specialties && <p className="mt-1.5 text-sm text-red-600">{errors.specialties}</p>}
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink/80">Languages</p>
              <div className="flex flex-wrap gap-2">
                {form.languages.map((language, index) => (
                  language.trim() ? (
                    <span key={`${language}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-sm text-primary-800">
                      {languageFlag(language) && <span aria-hidden>{languageFlag(language)}</span>}
                      {language}
                      <button type="button" onClick={() => removeTag('languages', index)} className="text-primary-400 hover:text-primary-800" aria-label={`Remove ${language}`}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ) : null
                ))}
                {languageCount < 5 && (
                  <select
                    aria-label="Add a language"
                    value=""
                    onChange={(event) => {
                      if (event.target.value) commitTag('languages', event.target.value, () => {});
                    }}
                    className="rounded-full border border-dashed border-primary-300 bg-white px-3 py-1 text-sm text-primary-800"
                  >
                    <option value="">Add a language</option>
                    {GUIDE_LANGUAGES.filter((language) => !form.languages.some((item) => item.toLowerCase() === language.toLowerCase())).map((language) => (
                      <option key={language} value={language}>{language}</option>
                    ))}
                  </select>
                )}
              </div>
              {errors.languages && <p className="mt-1.5 text-sm text-red-600">{errors.languages}</p>}
            </div>

            <div className="flex items-start gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.isAvailable}
                onClick={() => handleChange('isAvailable', !form.isAvailable)}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${form.isAvailable ? 'bg-primary-800' : 'bg-primary-200'}`}
              >
                <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${form.isAvailable ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
              <div>
                <p className="text-sm font-medium text-ink">Available for new tour bookings</p>
                <p className="text-xs text-ink/50">Show this profile in guide searches and accept traveler inquiries</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={saving} className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50">
                {saving ? 'Saving...' : 'Update Guide Profile'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setSpecialtyDraft('');
                  setForm(formFromGuide(guide));
                }}
                className="text-sm font-semibold text-ink/70 hover:text-primary-800"
              >
                Cancel
              </button>
              <Link to={`/admin/guide/${guide.id}`} className="btn-outline px-5 py-2 text-sm">Review profile</Link>
              {verified ? (
                <Link to={`/guide/${guide.id}`} className="btn-outline px-5 py-2 text-sm">View Public Profile</Link>
              ) : (
                <span className="text-sm text-ink/50">Travelers cannot see this profile until it is approved</span>
              )}
            </div>
          </form>
        </section>
      )}
    </AdminShell>
  );
};

export default AdminEditGuide;
