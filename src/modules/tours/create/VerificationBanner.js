import { Link } from 'react-router-dom';

const copy = {
  APPROVED: {
    title: 'Approved',
    body: 'Guide Profile Approved — Your published tours will be instantly bookable by travelers.'
  },
  PENDING: {
    title: 'Pending Review',
    body: 'You can save a draft and submit it for review. It stays private until Sea & Tea approves your profile and the onboarding fee is confirmed.'
  },
  UNVERIFIED: {
    title: 'Unverified',
    body: 'You can save a private draft. Submit for review stays off until you finish guide onboarding.'
  }
};

export default function VerificationBanner({ gate, onRetry }) {
  const state = gate?.state || 'UNVERIFIED';
  const item = copy[state] || copy.UNVERIFIED;
  const approved = state === 'APPROVED';
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${approved ? 'border-green-200 bg-green-50 text-green-900' : 'border-amber-200 bg-amber-50 text-amber-950'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${approved ? 'bg-green-700 text-white' : 'bg-amber-700 text-white'}`}>{item.title}</span>
        {gate?.unknown && (
          <button type="button" onClick={onRetry} className="text-xs font-bold underline">Retry</button>
        )}
      </div>
      <p className="mt-1">{item.body}</p>
      {!approved && (
        <Link to="/guide/verification" className="mt-2 inline-flex font-bold underline">Finish guide onboarding</Link>
      )}
    </div>
  );
}
