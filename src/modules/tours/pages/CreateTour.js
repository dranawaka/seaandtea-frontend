import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getGuideDashboard, getTourById, saveTourListing } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import VerificationBanner from '../create/VerificationBanner';
import TourStepper from '../create/TourStepper';
import StickyActionBar from '../create/StickyActionBar';
import TravelerCardPreview from '../create/TravelerCardPreview';
import { BasicInfoStep, HighlightsStep, LogisticsStep, MediaStep, PricingStep, ReviewStep } from '../create/WizardSteps';
import {
  STATUS_LABELS,
  applyTemplate,
  draftKey,
  emptyForm,
  fromTour,
  guideGate,
  issueCounts,
  publishIssues,
  savedLabel,
  toPayload
} from '../create/tourListing';

function readDraft(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

export default function CreateTour() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const fromId = searchParams.get('from');
  const templateId = searchParams.get('template');
  const { user, token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState(1);
  const [opened, setOpened] = useState({ 1: true });
  const [tourId, setTourId] = useState(routeId || null);
  const [gate, setGate] = useState({ state: 'UNVERIFIED', canPublish: false, canSubmit: false, unknown: false });
  const [gateTick, setGateTick] = useState(0);
  const [savedAt, setSavedAt] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(routeId || fromId));
  const [message, setMessage] = useState('');
  const formRef = useRef(form);
  const idRef = useRef(tourId);
  const readyRef = useRef(false);
  formRef.current = form;
  idRef.current = tourId;

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      sessionStorage.setItem('postLoginPath', routeId ? `/edit-tour/${routeId}` : '/create-tour');
      navigate('/login');
      return;
    }
    if (!routeId && user?.role !== 'GUIDE' && user?.role !== 'ADMIN') navigate('/');
    if (routeId && user?.role !== 'GUIDE' && user?.role !== 'ADMIN') navigate('/');
  }, [authLoading, isAuthenticated, user, navigate, routeId]);

  const loadGate = useCallback(() => {
    if (!token) return;
    getGuideDashboard(token)
      .then((data) => setGate(guideGate(data, false)))
      .catch(() => setGate(guideGate(null, true)));
  }, [token]);

  useEffect(() => { loadGate(); }, [loadGate, gateTick]);

  useEffect(() => {
    let cancelled = false;
    const key = draftKey(user?.id, routeId || null);
    const finish = (next, stamp) => {
      if (cancelled) return;
      setForm(next);
      if (stamp) setSavedAt(stamp);
      setLoading(false);
      readyRef.current = true;
    };
    if (routeId) {
      getTourById(routeId).then((tour) => {
        const local = readDraft(key);
        const serverTime = Date.parse(tour.updatedAt || '');
        const next = local?.savedAt && (!serverTime || local.savedAt > serverTime) ? local.form : fromTour(tour);
        setTourId(tour.id);
        finish(next, tour.updatedAt);
      }).catch((error) => {
        if (!cancelled) setMessage(error.message || 'Could not load this tour');
        finish(emptyForm(), null);
      });
      return () => { cancelled = true; };
    }
    if (fromId) {
      getTourById(fromId).then((tour) => {
        const next = fromTour(tour);
        next.title = `Copy of ${next.title}`.slice(0, 200);
        next.listingStatus = 'DRAFT';
        next.guidelinesAccepted = false;
        finish(next, null);
      }).catch((error) => { setMessage(error.message); finish(emptyForm(), null); });
      return () => { cancelled = true; };
    }
    if (templateId) {
      finish(applyTemplate(templateId), null);
      return undefined;
    }
    const local = readDraft(draftKey(user?.id, null));
    finish(local?.form || emptyForm(), null);
    return () => { cancelled = true; };
  }, [routeId, fromId, templateId, user?.id]);

  useEffect(() => {
    if (!readyRef.current || !user) return;
    localStorage.setItem(draftKey(user.id, tourId), JSON.stringify({ savedAt: Date.now(), form }));
  }, [form, tourId, user]);

  const persist = useCallback(async (status, validateForPublish) => {
    const current = formRef.current;
    if (String(current.title || '').trim().length < 3) {
      setMessage('Add a title of at least 3 characters before saving.');
      return null;
    }
    setSaving(true);
    setMessage('');
    try {
      const payload = toPayload({ ...current, listingStatus: status }, { listingStatus: status, validateForPublish });
      const saved = await saveTourListing(payload, token, idRef.current);
      idRef.current = saved.id;
      setTourId(saved.id);
      setSavedAt(saved.updatedAt);
      setForm((prev) => (prev.listingStatus === (saved.listingStatus || status) ? prev : { ...prev, listingStatus: saved.listingStatus || status }));
      if (!routeId && saved.id) window.history.replaceState(null, '', `/edit-tour/${saved.id}`);
      return saved;
    } catch (error) {
      setMessage(error.message || 'Could not save this tour');
      return null;
    } finally {
      setSaving(false);
    }
  }, [token, routeId]);

  useEffect(() => {
    if (!readyRef.current || !token || loading) return undefined;
    if (String(form.title || '').trim().length < 3) return undefined;
    const handle = setTimeout(() => {
      const status = formRef.current.listingStatus || 'DRAFT';
      persist(status === 'PUBLISHED' || status === 'PAUSED' ? status : 'DRAFT', false);
    }, 1500);
    return () => clearTimeout(handle);
  }, [form, token, loading, persist]);

  const counts = issueCounts(form);
  const guideName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Guide';
  const openStep = (number) => {
    setStep(number);
    setOpened((current) => ({ ...current, [number]: true }));
  };

  const saveDraft = () => persist(form.listingStatus === 'PUBLISHED' || form.listingStatus === 'PAUSED' ? form.listingStatus : 'DRAFT', false);

  const next = async () => {
    if (step < 6) {
      openStep(step + 1);
      return;
    }
    const issues = publishIssues(form);
    if (issues.length) {
      setMessage(issues[0]);
      return;
    }
    const wantsPrivate = form.listingStatus === 'PRIVATE';
    if (!wantsPrivate && !gate.canSubmit && !gate.canPublish) {
      setMessage('Finish guide onboarding before submitting this tour for review.');
      return;
    }
    const status = wantsPrivate ? 'PRIVATE' : (gate.canPublish ? 'PUBLISHED' : 'PENDING_APPROVAL');
    const saved = await persist(status, true);
    if (saved) navigate(saved.isActive ? `/tour/${saved.id}` : '/guide/tours');
  };

  if (authLoading || loading) {
    return <p className="p-8 text-ink/70">Loading tour…</p>;
  }

  const nextLabel = step < 6
    ? 'Next'
    : (form.listingStatus === 'PRIVATE' ? 'Save as private' : (gate.canPublish ? 'Publish Tour' : 'Submit for Review'));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-28">
      <Link to="/guide/tours" className="text-sm font-semibold text-primary-800">Back to Tours</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink">{routeId || tourId ? 'Edit Tour' : 'Create New Tour'}</h1>
          <p className="mt-1 text-sm text-ink/60">
            <span className="mr-2 rounded-full bg-primary-50 px-2 py-0.5 font-bold text-primary-800">{STATUS_LABELS[form.listingStatus] || 'Draft'}</span>
            {savedLabel(savedAt)}
          </p>
        </div>
        <div className="max-w-xl flex-1">
          <VerificationBanner gate={gate} onRetry={() => setGateTick((value) => value + 1)} />
        </div>
      </div>
      {message && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>}
      <div className="mt-6">
        <TourStepper current={step} counts={counts} opened={opened} onJump={openStep} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          {step === 1 && <BasicInfoStep form={form} setForm={setForm} />}
          {step === 2 && <PricingStep form={form} setForm={setForm} />}
          {step === 3 && <LogisticsStep form={form} setForm={setForm} />}
          {step === 4 && <HighlightsStep form={form} setForm={setForm} />}
          {step === 5 && (
            <MediaStep
              form={form}
              setForm={setForm}
              tourId={tourId}
              token={token}
              onEnsureId={() => persist(formRef.current.listingStatus || 'DRAFT', false).then((saved) => saved?.id)}
            />
          )}
          {step === 6 && <ReviewStep form={form} setForm={setForm} gate={gate} onJump={openStep} />}
        </section>
        <TravelerCardPreview form={form} guideName={guideName} />
      </div>
      <StickyActionBar
        step={step}
        saving={saving}
        onPrevious={() => openStep(Math.max(1, step - 1))}
        onSave={saveDraft}
        onNext={next}
        nextLabel={nextLabel}
      />
    </div>
  );
}
