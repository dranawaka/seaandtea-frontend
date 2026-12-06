import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccount } from '../../../shared/context/AccountContext';
import DashboardShell, { Widget, StatTile } from '../../../shared/components/dashboard/DashboardShell';
import { MonthGrid, AgendaList } from '../../../shared/components/dashboard/MonthGrid';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatMoney } from '../../../shared/utils/money';
import { FEATURE_ENQUIRIES_ENABLED } from '../../../shared/config/features';
import EnquiryInbox from '../../bookings/pages/EnquiryInbox';
import EnquiryDetail from '../../bookings/pages/EnquiryDetail';
import {
  getGuideDashboard,
  getGuideMeBookings,
  getProviderBooking,
  confirmBooking,
  declineBooking,
  completeBooking,
  getGuideCalendar,
  createAvailabilityBlock,
  getGuideEarnings,
  getMyGuideReviews,
  listMyLicences
} from '../../../shared/config/api';

const RECORDS = 'These figures are records of bookings made through Sea & Tea. Payment for tours is arranged directly between you and the traveller.';

function usePrivateTitle(title) {
  usePageMeta({ title, noindex: true });
}

export function GuideDashboardV2() {
  const { token } = useAuth();
  const { mode } = useAccount();
  usePrivateTitle('Guide dashboard | Sea & Tea');
  const dashboard = useAsync((signal) => getGuideDashboard(token, signal), [token]);
  const bookings = useAsync((signal) => getGuideMeBookings(token, { status: 'PENDING' }, signal), [token]);
  const stats = dashboard.data || {};
  if (mode === 'NONE') {
    return (
      <DashboardShell title="Guide dashboard">
        <div className="rounded-lg bg-white p-6 shadow">
          <h2 className="text-xl font-semibold text-gray-900">Create your guide profile</h2>
          <Link className="btn-primary mt-4 inline-flex min-h-[44px] items-center" to="/profile">Create guide profile</Link>
        </div>
      </DashboardShell>
    );
  }
  return (
    <DashboardShell title="Guide dashboard">
      <Widget title="Listing" loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload}>
        <p className="text-gray-800">Status: {stats.listing?.status || 'Pending approval'}. Fee: {stats.listing?.feeStatus || 'Fee due'}. Licence: {stats.listing?.licenceStatus || 'None'}.</p>
        {stats.profileCompleteness != null && <p className="mt-2 text-gray-800">Profile completeness {stats.profileCompleteness}%.</p>}
      </Widget>
      <div className="mt-4">
        <Widget title="Needs your attention" loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}
          empty={!bookings.data?.length ? <p>No requests right now. Travellers can message you from your profile and tours.</p> : null}>
          <ul>{(bookings.data || []).slice(0, 5).map((row) => <li key={row.id}>{row.tourTitle} · {row.touristFirstName}</li>)}</ul>
        </Widget>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatTile label="Tours" value={stats.totalTours} />
        <StatTile label="Active tours" value={stats.activeTours} />
        <StatTile label="Bookings" value={stats.totalBookings} />
        <StatTile label="Booked value" value={formatMoney(stats.totalRevenue)} />
        <StatTile label="Rating" value={stats.averageRating} />
        <StatTile label="Requests to answer" value={stats.requestsToAnswer} />
      </div>
    </DashboardShell>
  );
}

function LegacyGuideBookings() {
  const { token } = useAuth();
  usePrivateTitle('Bookings | Sea & Tea');
  const [tab, setTab] = useState('PENDING');
  const list = useAsync((signal) => getGuideMeBookings(token, { status: tab }, signal), [token, tab]);
  return (
    <DashboardShell title="Bookings">
      <div className="mb-4 flex flex-wrap gap-2">
        {['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((item) => (
          <button key={item} type="button" className="min-h-[44px] rounded border px-3" onClick={() => setTab(item)}>{item === 'PENDING' ? 'Requests' : item}</button>
        ))}
      </div>
      <Widget loading={list.loading} error={list.error} onRetry={list.reload}
        empty={!list.data?.length ? <p>{tab === 'PENDING' ? 'No requests right now. Travellers can message you from your profile and tours.' : 'Nothing booked yet.'}</p> : null}>
        <ul className="space-y-3">
          {(list.data || []).map((row) => (
            <li key={row.id} className="rounded border p-3">
              <Link className="font-semibold text-gray-900" to={`/guide/bookings/${row.id}`}>{row.tourTitle}</Link>
              <p className="text-gray-800">{row.bookingDate} · {row.numberOfPeople} people · {row.touristFirstName} · {formatMoney(row.totalAmount, row.currency)}</p>
            </li>
          ))}
        </ul>
      </Widget>
    </DashboardShell>
  );
}

export function GuideBookings() {
  return FEATURE_ENQUIRIES_ENABLED ? <EnquiryInbox scope="mine" /> : <LegacyGuideBookings />;
}

function LegacyGuideBookingDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  usePrivateTitle('Booking | Sea & Tea');
  const booking = useAsync((signal) => getProviderBooking(id, token, signal), [id, token]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const run = async (action) => {
    try {
      if (action === 'confirm') await confirmBooking(id, token);
      if (action === 'decline') await declineBooking(id, note, token);
      if (action === 'complete') await completeBooking(id, token);
      setMessage('Saved');
      booking.reload();
    } catch (error) {
      setMessage(error.status === 409 ? 'This booking changed' : 'Please try again');
      booking.reload();
    }
  };
  const row = booking.data;
  return (
    <DashboardShell title="Booking">
      <Widget loading={booking.loading} error={booking.error} onRetry={booking.reload}>
        {row && (
          <div className="space-y-3 text-gray-900">
            <p>{row.tourTitle}</p>
            <p>{row.bookingDate} {row.startTime} · {row.numberOfPeople} people · {row.touristFirstName}</p>
            <p>{formatMoney(row.totalAmount, row.currency)} · {row.paymentStatus}</p>
            <p>{row.specialRequests}</p>
            <label className="block text-sm" htmlFor="decline-reason">Decline reason</label>
            <textarea id="decline-reason" className="input-field w-full" value={note} onChange={(event) => setNote(event.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary min-h-[44px]" onClick={() => run('confirm')}>Confirm</button>
              <button type="button" className="btn-outline min-h-[44px]" onClick={() => run('decline')}>Decline</button>
              <button type="button" className="btn-outline min-h-[44px]" onClick={() => run('complete')}>Mark completed</button>
            </div>
            {message && <p role="status">{message}</p>}
          </div>
        )}
      </Widget>
    </DashboardShell>
  );
}

export function GuideBookingDetail() {
  return FEATURE_ENQUIRIES_ENABLED ? <EnquiryDetail /> : <LegacyGuideBookingDetail />;
}

export function GuideCalendar() {
  const { token } = useAuth();
  usePrivateTitle('Calendar | Sea & Tea');
  const now = new Date();
  const calendar = useAsync((signal) => getGuideCalendar(token, {}, signal), [token]);
  const [warn, setWarn] = useState('');
  const add = async (day) => {
    const result = await createAvailabilityBlock({ startDate: day, endDate: day, type: 'LEAVE', note: 'Day off' }, token);
    if (result?.overlapsBooking) setWarn('This block overlaps a booking.');
    calendar.reload();
  };
  const items = (calendar.data?.bookings || []).map((row) => ({ id: row.id, label: `${row.bookingDate} · ${row.tourTitle}` }));
  return (
    <DashboardShell title="Calendar">
      <MonthGrid year={now.getFullYear()} month={now.getMonth()} onSelect={add} />
      <div className="mt-4 md:hidden">
        <AgendaList items={items} empty="Your calendar is clear. Add a day off or share your availability." />
      </div>
      {warn && <p className="mt-3 text-gray-800">{warn}</p>}
    </DashboardShell>
  );
}

export function GuideEarnings() {
  const { token } = useAuth();
  const { can } = useAccount();
  usePrivateTitle('Earnings | Sea & Tea');
  const earnings = useAsync((signal) => getGuideEarnings(token, signal), [token]);
  const rows = earnings.data?.rows || [];
  return (
    <DashboardShell title="Earnings">
      <p className="mb-4 text-gray-900">{RECORDS}</p>
      <Widget loading={earnings.loading} error={earnings.error} onRetry={earnings.reload}
        empty={!rows.length ? <p>Nothing recorded yet. Confirmed bookings show up here with your share.</p> : null}>
        <p>Booked value {formatMoney(earnings.data?.bookedValue)} · Your share {formatMoney(earnings.data?.yourShare)}</p>
        {!can('agency.earnings.totals') && <p className="mt-2 text-sm text-gray-700">Your share only.</p>}
        <table className="mt-4 w-full text-left text-sm">
          <tbody>
            {rows.map((row) => (
              <tr key={row.bookingId}><td>{row.bookingId}</td><td>{formatMoney(row.guideAmount, row.currency)}</td><td>{row.status}</td></tr>
            ))}
          </tbody>
        </table>
      </Widget>
      <section className="mt-4 rounded-lg bg-white p-4 shadow">
        <h2 className="font-semibold text-gray-900">Payouts</h2>
        <p className="text-gray-800">On-site payouts are not live. These figures are records, not a payout.</p>
      </section>
    </DashboardShell>
  );
}

export function GuideReviews() {
  const { token } = useAuth();
  usePrivateTitle('Reviews | Sea & Tea');
  const reviews = useAsync((signal) => getMyGuideReviews(token, signal), [token]);
  return (
    <DashboardShell title="Reviews">
      <Widget loading={reviews.loading} error={reviews.error} onRetry={reviews.reload}
        empty={!reviews.data?.length ? <p>No reviews yet. They appear after a completed trip.</p> : null}>
        <ul>{(reviews.data || []).map((review) => <li key={review.id}>{review.rating} · {review.comment}</li>)}</ul>
      </Widget>
    </DashboardShell>
  );
}

export function GuideVerification() {
  const { token } = useAuth();
  usePrivateTitle('Verification | Sea & Tea');
  const licences = useAsync((signal) => listMyLicences(token, signal), [token]);
  return (
    <DashboardShell title="Verification">
      <section className="mb-4 rounded-lg bg-white p-4 shadow"><h2 className="font-semibold">Profile review</h2><p>Your profile is reviewed by Sea & Tea.</p></section>
      <section className="mb-4 rounded-lg bg-white p-4 shadow"><h2 className="font-semibold">Onboarding fee</h2><p>Guides pay a one-time onboarding fee directly to Sea and Tea. The fee is not charged on this website.</p></section>
      <section className="rounded-lg bg-white p-4 shadow">
        <h2 className="font-semibold">SLTDA licence</h2>
        <p>Add your SLTDA licence to show a verified badge.</p>
        <Widget loading={licences.loading} error={licences.error} onRetry={licences.reload}>
          <ul>{(licences.data || []).map((licence) => <li key={licence.id}>{licence.category} · {licence.status}</li>)}</ul>
        </Widget>
      </section>
    </DashboardShell>
  );
}

export function GuideInvitations() {
  usePrivateTitle('Invitations | Sea & Tea');
  return (
    <DashboardShell title="Invitations">
      <p className="text-gray-800">When an agency invites you, open the link they send and review what they can see before you join.</p>
    </DashboardShell>
  );
}
