import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { getGuideDashboard } from '../../../shared/config/api';

function donePersonal(user) {
  return Boolean(user?.phone && user?.dateOfBirth && user?.nationality && user?.location && (user?.firstName || user?.lastName));
}

function doneGuide(guide) {
  const languages = Array.isArray(guide?.languages) ? guide.languages : [];
  return Boolean(guide?.bio && guide?.hourlyRate && guide?.address && languages.length);
}

export default function GuideSetupChecklist({ user, guide, listing, token }) {
  const [loaded, setLoaded] = useState(listing || null);
  useEffect(() => {
    if (listing || !token) return undefined;
    let cancelled = false;
    getGuideDashboard(token)
      .then((data) => { if (!cancelled) setLoaded(data?.listing || null); })
      .catch(() => { if (!cancelled) setLoaded(null); });
    return () => { cancelled = true; };
  }, [listing, token]);
  const info = listing || loaded;
  const verified = (guide?.verificationStatus || info?.status) === 'VERIFIED';
  const feePaid = info?.feeStatus === 'PAID' || info?.feeStatus === 'WAIVED';
  const licence = info?.licenceStatus;
  const licenceDone = Boolean(guide?.licenceNumber) || (licence && licence !== 'NONE' && licence !== 'None');
  const steps = [
    { done: donePersonal(user), label: 'Personal details', detail: 'Phone, date of birth, nationality, and location.', to: '/profile' },
    { done: doneGuide(guide), label: 'Guide profile', detail: 'Bio, address, languages, and hourly rate.', to: '/guide-profile' },
    { done: licenceDone, label: 'Tourism licence', detail: 'Add the licence number you were issued.', to: '/guide/verification' },
    { done: feePaid, label: 'Onboarding fee', detail: 'Pay the one-time fee directly to Sea & Tea.', to: '/guide/verification' },
    { done: verified, label: 'Approval', detail: 'Sea & Tea reviews your profile before it is public.', to: '/guide/verification' }
  ];
  if (steps.every((step) => step.done)) return null;
  const remaining = steps.filter((step) => !step.done).length;
  return (
    <section className="rounded-lg border border-primary-100 bg-white p-4 shadow">
      <h2 className="text-lg font-semibold text-gray-900">Finish setting up your guide account</h2>
      <p className="mt-1 text-sm text-gray-700">{remaining} step{remaining === 1 ? '' : 's'} left before travelers can find you.</p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step.label} className="flex gap-3">
            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.done ? 'bg-primary-800 text-white' : 'bg-primary-50 text-primary-800'}`}>
              {step.done ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <div>
              <Link to={step.to} className="font-medium text-primary-900 hover:underline">{step.label}</Link>
              <p className="text-sm text-gray-700">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
