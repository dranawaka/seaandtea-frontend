import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAccount } from '../../context/AccountContext';
import { useUnread } from '../../context/UnreadContext';
import { useFeatures } from '../../context/FeaturesContext';

const soloLinks = (features) => [
  { to: '/guide/dashboard', label: 'Home' },
  { to: '/guide/tours', label: 'Tours' },
  { to: '/guide/bookings', label: 'Bookings' },
  { to: '/guide/calendar', label: 'Calendar' },
  { to: '/guide/earnings', label: 'Earnings' },
  features.reviews && { to: '/guide/reviews', label: 'Reviews' },
  { to: '/guide/verification', label: 'Verification' },
  features.agencies && { to: '/guide/invitations', label: 'Invitations' },
  features.messages && { to: '/guide/messages', label: 'Messages' }
];

const agencyLinks = (features) => [
  { to: '/agency', label: 'Agency' },
  { to: '/agency/team', label: 'Team' },
  { to: '/agency/bookings', label: 'Bookings' },
  { to: '/agency/calendar', label: 'Calendar' },
  { to: '/agency/tours', label: 'Tours' },
  features.messages && { to: '/agency/inbox', label: 'Inbox' },
  { to: '/agency/earnings', label: 'Earnings' },
  { to: '/agency/settings', label: 'Settings' }
];

export function Widget({ title, loading, error, onRetry, empty, children }) {
  return (
    <section className="rounded-lg bg-white p-4 shadow">
      {title && <h2 className="mb-3 text-lg font-semibold text-gray-900">{title}</h2>}
      {loading && <div className="h-16 animate-pulse rounded bg-gray-100" aria-hidden="true" />}
      {!loading && error && (
        <div role="alert">
          <p className="text-gray-800">We could not load this. Please try again.</p>
          {onRetry && <button type="button" className="btn-outline mt-2" onClick={onRetry}>Retry</button>}
        </div>
      )}
      {!loading && !error && empty}
      {!loading && !error && !empty && children}
    </section>
  );
}

export function StatTile({ label, value }) {
  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <p className="text-sm text-gray-700">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value ?? '—'}</p>
    </div>
  );
}

export default function DashboardShell({ title, children }) {
  const features = useFeatures();
  const { mode, can } = useAccount();
  const unread = useUnread();
  const messageBadge = features.enquiries && unread.total > 0 ? ` (${unread.total})` : '';
  const agencyMode = features.agencies && (mode === 'AGENCY_OWNER' || mode === 'AGENCY_MANAGER' || mode === 'AGENCY_GUIDE');
  const links = [
    ...soloLinks(features),
    ...(agencyMode && can('agency.view') ? agencyLinks(features) : []),
    ...(agencyMode && mode !== 'AGENCY_GUIDE' ? [{ to: '/agency/payouts', label: 'Payouts' }] : [])
  ].filter(Boolean);
  const tabs = [
    { to: '/guide/dashboard', label: 'Home' },
    { to: '/guide/tours', label: 'Tours' },
    { to: '/guide/bookings', label: 'Bookings' },
    features.messages && { to: '/guide/messages', label: 'Messages' },
    { to: '/guide/earnings', label: 'More' }
  ].filter(Boolean);
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav aria-label="Dashboard" className="space-y-1">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => `block rounded px-3 py-2 text-sm ${isActive ? 'bg-primary-900 text-white' : 'text-gray-800 hover:bg-gray-100'}`}>
                {link.label}{link.to === '/guide/messages' ? messageBadge : ''}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1 pb-24">
          <p className="mb-2 text-sm text-gray-600">Times are shown in Sri Lanka time (Asia/Colombo).</p>
          <h1 className="mb-4 font-serif text-3xl text-gray-900">{title}</h1>
          {children}
        </div>
      </div>
      <nav aria-label="Dashboard tabs" className={`fixed inset-x-0 bottom-0 z-20 grid ${{ 4: 'grid-cols-4', 5: 'grid-cols-5' }[tabs.length]} border-t border-gray-200 bg-white lg:hidden`}>
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className="flex min-h-[44px] items-center justify-center text-xs text-gray-800">
            {tab.label}{tab.to === '/guide/messages' ? messageBadge : ''}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
