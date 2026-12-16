import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccount } from '../../../shared/context/AccountContext';
import DashboardShell, { Widget, StatTile } from '../../../shared/components/dashboard/DashboardShell';
import { MonthGrid, AgendaList } from '../../../shared/components/dashboard/MonthGrid';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatMoney } from '../../../shared/utils/money';
import { useSiteContact } from '../../../shared/hooks/useSiteContact';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import GuideSetupChecklist from '../components/GuideSetupChecklist';
import EnquiryInbox from '../../bookings/pages/EnquiryInbox';
import EnquiryDetail from '../../bookings/pages/EnquiryDetail';
import {
  getGuideDashboard,
  bookingActionApi,
  getGuideMeBookings,
  getProviderBooking,
  confirmBooking,
  declineBooking,
  completeBooking,
  markBookingPaid,
  getGuideCalendar,
  createAvailabilityBlock,
  getGuideEarnings,
  getMyGuideReviews,
  getMyGuideProfile,
  listMyLicences,
  addMyLicence
} from '../../../shared/config/api';
import { useDialog } from '../../../shared/context/DialogContext';

const RECORDS = 'These figures are records of bookings made through Sea & Tea. Payment for tours is arranged directly between you and the traveller.';

const LISTING_STATUS = { PENDING: 'Pending approval', VERIFIED: 'Approved', REJECTED: 'Not approved' };
const FEE_STATUS = { DUE: 'Fee due', PAID: 'Paid', WAIVED: 'Waived' };
const LICENCE_STATUS = {
  NONE: 'None',
  ON_FILE: 'On file',
  PENDING: 'Pending review',
  VERIFIED: 'Verified',
  EXPIRED: 'Expired',
  REJECTED: 'Rejected',
  NATIONAL: 'National',
  CHAUFFEUR: 'Chauffeur',
  AREA: 'Area',
  SITE: 'Site'
};

function humanStatus(map, value, fallback) {
  if (!value) return fallback;
  return map[value] || value;
}

function formatFeeAmount(amount, currency) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return 'LKR 5,000';
  if ((currency || 'LKR').toUpperCase() === 'LKR') return `LKR ${value.toLocaleString('en-US')}`;
  return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function usePrivateTitle(title) {
  usePageMeta({ title, noindex: true });
}

const STATUS_TEXT = { PENDING: 'Waiting for you', REPLIED: 'In conversation', CONFIRMED: 'Confirmed', DECLINED: 'Declined', CANCELLED: 'Cancelled', COMPLETED: 'Completed' };
const PAYMENT_TEXT = { PENDING: 'Not paid yet', PAID: 'Paid', REFUNDED: 'Refunded' };
const priceOf = (row) => (row.totalAmount == null ? 'Price agreed with the traveller' : formatMoney(row.totalAmount, row.currency));

export function GuideDashboardV2() {
  const features = useFeatures();
  const { token, user } = useAuth();
  const { mode } = useAccount();
  usePrivateTitle('Guide dashboard | Sea & Tea');
  const dashboard = useAsync((signal) => getGuideDashboard(token, signal), [token]);
  const bookings = useAsync((signal) => getGuideMeBookings(token, { status: 'PENDING' }, signal), [token]);
  const stats = dashboard.data || {};
  if (mode === 'NONE') {
    return (
      <DashboardShell title="Guide dashboard">
          <GuideSetupChecklist user={user} guide={null} token={token} />
        <div className="mt-4 rounded-lg bg-white p-6 shadow">
          <h2 className="text-xl font-semibold text-gray-900">Create your guide profile</h2>
          <p className="mt-2 text-gray-700">Your public page stays hidden until the profile, licence, and onboarding fee are confirmed.</p>
          <Link className="btn-primary mt-4 inline-flex min-h-[44px] items-center" to="/guide-profile">Create guide profile</Link>
        </div>
      </DashboardShell>
    );
  }
  return (
    <DashboardShell title="Guide dashboard">
      <Widget title="Listing" loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload}>
        <p className="text-gray-800">
          Status: {humanStatus(LISTING_STATUS, stats.listing?.status, 'Pending approval')}.
          {' '}Fee: {humanStatus(FEE_STATUS, stats.listing?.feeStatus, 'Fee due')}.
          {' '}Licence: {humanStatus(LICENCE_STATUS, stats.listing?.licenceStatus, 'None')}.
        </p>
        {stats.profileCompleteness != null && <p className="mt-2 text-gray-800">Profile completeness {stats.profileCompleteness}%.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className="btn-primary inline-flex min-h-[44px] items-center" to="/guide/tours">My tours</Link>
          <Link className="btn-outline inline-flex min-h-[44px] items-center" to="/guide/verification">Verification and fee</Link>
        </div>
      </Widget>
      {!dashboard.loading && (
        <div className="mt-4">
          <GuideSetupChecklist user={user} guide={stats.profile} listing={stats.listing} />
        </div>
      )}
      {(features.enquiries || features.bookings || bookings.data?.length > 0) && <div className="mt-4">
        <Widget title="Needs your attention" loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}
          empty={!bookings.data?.length ? <p>No requests right now.{features.messages ? ' Travellers can message you from your profile and tours.' : ''}</p> : null}>
          <ul>{(bookings.data || []).slice(0, 5).map((row) => <li key={row.id}><Link className="underline" to={`/guide/bookings/${row.id}`}>{row.tourTitle} · {row.touristFirstName}</Link></li>)}</ul>
        </Widget>
      </div>}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatTile label="Tours" value={stats.totalTours} />
        <StatTile label="Active tours" value={stats.activeTours} />
        <StatTile label="Bookings" value={stats.totalBookings} />
        <StatTile label="Booked value" value={formatMoney(stats.totalRevenue)} />
        {features.reviews && <StatTile label="Rating" value={stats.averageRating} />}
        {(features.enquiries || features.bookings) && <StatTile label="Requests to answer" value={stats.requestsToAnswer} />}
      </div>
    </DashboardShell>
  );
}

function LegacyGuideBookings() {
  const features = useFeatures();
  const { token } = useAuth();
  usePrivateTitle('Bookings | Sea & Tea');
  const [tab, setTab] = useState('PENDING');
  const list = useAsync((signal) => getGuideMeBookings(token, {}, signal), [token]);
  // An enquiry the guide answered before Enquiries went off is still open, so it stays under Requests.
  const statuses = { PENDING: ['PENDING', 'REPLIED'], CANCELLED: ['CANCELLED', 'DECLINED'] }[tab] || [tab];
  const rows = (list.data || []).filter((row) => statuses.includes(row.status));
  return (
    <DashboardShell title="Bookings">
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: 'PENDING', label: 'Requests' },
          { id: 'CONFIRMED', label: 'Confirmed' },
          { id: 'COMPLETED', label: 'Completed' },
          { id: 'CANCELLED', label: 'Cancelled' }
        ].map((item) => (
          <button key={item.id} type="button" className={`min-h-[44px] rounded border px-3 ${tab === item.id ? 'border-primary-700 bg-primary-50 font-semibold' : ''}`} onClick={() => setTab(item.id)}>{item.label}</button>
        ))}
      </div>
      <Widget loading={list.loading} error={list.error} onRetry={list.reload}
        empty={!rows.length ? <p>{tab !== 'PENDING' ? 'Nothing here yet.' : `No requests right now.${features.messages ? ' Travellers can message you from your profile and tours.' : ''}`}</p> : null}>
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded border p-3">
              <Link className="font-semibold text-gray-900" to={`/guide/bookings/${row.id}`}>{row.tourTitle}</Link>
              <p className="text-gray-800">{row.bookingDate} · {row.numberOfPeople} people · {row.touristFirstName} · {priceOf(row)}</p>
            </li>
          ))}
        </ul>
      </Widget>
    </DashboardShell>
  );
}

// Direct bookings made before Enquiries was switched on have no chat thread, so the enquiry inbox cannot list them.
function DirectBookings() {
  const { token } = useAuth();
  const list = useAsync((signal) => getGuideMeBookings(token, {}, signal), [token]);
  const rows = (list.data || []).filter((row) => row.enquiry === false);
  if (!rows.length) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-xl font-semibold text-gray-900">Direct bookings</h2>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded border bg-white p-3">
            <Link className="font-semibold text-gray-900" to={`/guide/bookings/${row.id}`}>{row.tourTitle}</Link>
            <p className="text-sm text-gray-800">{row.bookingDate} · {STATUS_TEXT[row.status] || row.status} · {PAYMENT_TEXT[row.paymentStatus] || row.paymentStatus} · {priceOf(row)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GuideBookings() {
  const features = useFeatures();
  return features.enquiries ? <EnquiryInbox scope="mine"><DirectBookings /></EnquiryInbox> : <LegacyGuideBookings />;
}

function LegacyGuideBookingDetail() {
  const features = useFeatures();
  const { id } = useParams();
  const { token } = useAuth();
  usePrivateTitle('Booking | Sea & Tea');
  const booking = useAsync((signal) => getProviderBooking(id, token, signal), [id, token]);
  const { confirm } = useDialog();
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const row = booking.data;
  const unpriced = row?.totalAmount == null;
  const canRecordPayment = row?.paymentStatus === 'PENDING' && !row.enquiry;
  const run = async (action) => {
    if (action === 'paid' && !(await confirm({
      title: 'Mark this booking as paid?',
      message: `This records ${formatMoney(unpriced ? amount : row.totalAmount, row.currency)} from the traveller. You cannot undo it.`,
      confirmLabel: 'Mark as paid'
    }))) return;
    setMessage('');
    try {
      if (action === 'confirm' && row.arrangedState === 'PROPOSED_BY_TRAVELLER') await bookingActionApi(id, 'confirm-arranged', {}, token);
      else if (action === 'confirm') await confirmBooking(id, token);
      if (action === 'decline') await declineBooking(id, note, token);
      if (action === 'complete') await completeBooking(id, token);
      if (action === 'paid') await markBookingPaid(id, token, unpriced ? amount : undefined);
      setMessage('Saved');
      booking.reload();
    } catch (error) {
      setMessage([400, 409].includes(error.status) && error.message ? error.message : 'Please try again');
      booking.reload();
    }
  };
  // An enquiry keeps its own steps after an admin switches Enquiries off.
  if (row?.enquiry && features.messages) return <EnquiryDetail />;
  return (
    <DashboardShell title="Booking">
      <Widget loading={booking.loading} error={booking.error} onRetry={booking.reload}>
        {row && (
          <div className="space-y-3 text-gray-900">
            <p>{row.tourTitle}</p>
            <p>{row.bookingDate} {row.startTime} · {row.numberOfPeople} people · {row.touristFirstName}</p>
            <p>{priceOf(row)}</p>
            <p>{STATUS_TEXT[row.status] || row.status} · {PAYMENT_TEXT[row.paymentStatus] || row.paymentStatus}</p>
            {row.touristEmail && <p><a className="underline" href={`mailto:${row.touristEmail}`}>{row.touristEmail}</a></p>}
            <p>{row.specialRequests}</p>
            {row.enquiry && row.status !== 'CANCELLED' && row.arrangedState === 'PROPOSED_BY_PROVIDER' && <p>Waiting for the traveller to confirm.</p>}
            {row.enquiry && row.status !== 'CANCELLED' && row.arrangedState === 'PROPOSED_BY_TRAVELLER' && <p>The traveller says you arranged this trip. Confirm if that is right.</p>}
            {['PENDING', 'REPLIED'].includes(row.status) && (
              <>
                <label className="block text-sm" htmlFor="decline-reason">Reason, if you decline</label>
                <textarea id="decline-reason" className="input-field w-full" value={note} onChange={(event) => setNote(event.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary min-h-[44px]" onClick={() => run('confirm')}>Confirm</button>
                  <button type="button" className="btn-outline min-h-[44px]" disabled={!note.trim()} onClick={() => run('decline')}>Decline</button>
                </div>
              </>
            )}
            {(row.status === 'CONFIRMED' || row.status === 'COMPLETED') && canRecordPayment && unpriced && (
              <div>
                <label className="block text-sm" htmlFor="paid-amount">Total the traveller paid, in {row.currency}</label>
                <input id="paid-amount" type="number" min="0.01" step="0.01" inputMode="decimal" className="input-field mt-1 max-w-xs" value={amount} onChange={(event) => setAmount(event.target.value)} />
              </div>
            )}
            {(row.status === 'CONFIRMED' || row.status === 'COMPLETED') && (
              <div className="flex flex-wrap gap-2">
                {row.status === 'CONFIRMED' && (
                  <button type="button" className="btn-primary min-h-[44px]" onClick={() => run('complete')}>Mark completed</button>
                )}
                {canRecordPayment && (
                  <button type="button" className="btn-outline min-h-[44px] disabled:opacity-50" disabled={unpriced && !(Number(amount) > 0)} onClick={() => run('paid')}>Mark as paid</button>
                )}
              </div>
            )}
            {(row.status === 'CONFIRMED' || row.status === 'COMPLETED') && canRecordPayment && (
              <p className="text-sm text-gray-700">Mark as paid once the traveller has paid you by cash, bank transfer, or another way. You cannot undo it.</p>
            )}
            {message && <p role="status">{message}</p>}
          </div>
        )}
      </Widget>
    </DashboardShell>
  );
}

export function GuideBookingDetail() {
  const features = useFeatures();
  return features.enquiries ? <EnquiryDetail fallback={<LegacyGuideBookingDetail />} /> : <LegacyGuideBookingDetail />;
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
        empty={!rows.length ? <p>Nothing recorded yet. Confirmed bookings show up here with your share. A booking without a price shows up once you mark it as paid.</p> : null}>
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
  const contact = useSiteContact();
  usePrivateTitle('Verification | Sea & Tea');
  const dashboard = useAsync((signal) => getGuideDashboard(token, signal), [token]);
  const profile = useAsync(() => getMyGuideProfile(token), [token]);
  const licences = useAsync((signal) => listMyLicences(token, signal), [token]);
  const listing = dashboard.data?.listing || {};
  const [number, setNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const saved = profile.data?.licenceNumber;
    if (saved) setNumber(saved);
  }, [profile.data]);
  const feeAmount = formatFeeAmount(listing.feeAmount ?? 5000, listing.feeCurrency || 'LKR');
  const email = contact.emails[0];
  const phone = contact.phones[0];
  const saveLicence = async (event) => {
    event.preventDefault();
    const licenceNumber = number.trim();
    if (!licenceNumber) {
      setNotice('Enter your licence number.');
      return;
    }
    setSaving(true);
    setNotice('');
    try {
      await addMyLicence(token, { category: 'NATIONAL', licenceNumber });
      setNotice('Licence number saved. Sea & Tea will review it.');
      licences.reload();
      dashboard.reload();
    } catch (error) {
      setNotice(error.message || 'The licence number could not be saved.');
    } finally {
      setSaving(false);
    }
  };
  const licenceRows = Array.isArray(licences.data) ? licences.data : [];
  return (
    <DashboardShell title="Verification">
      <section className="mb-4 rounded-lg bg-white p-5 shadow">
        <h2 className="font-semibold text-gray-900">Profile review</h2>
        <p className="mt-2 text-gray-800">Status: {humanStatus(LISTING_STATUS, listing.status, dashboard.loading ? 'Loading…' : 'Pending approval')}.</p>
        <p className="mt-2 text-sm text-gray-700">Sea & Tea reviews your profile, licence, and onboarding fee before your profile and tours are public.</p>
      </section>
      <section className="mb-4 rounded-lg bg-white p-5 shadow">
        <h2 className="font-semibold text-gray-900">Onboarding fee</h2>
        <p className="mt-2 text-gray-900">Amount: {feeAmount}. Status: {humanStatus(FEE_STATUS, listing.feeStatus, 'Fee due')}.</p>
        <p className="mt-2 text-sm text-gray-700">
          Pay this once, directly to Sea & Tea. The website does not charge the fee. After you pay, send the receipt
          {email ? <> to <a className="font-medium text-primary-800" href={`mailto:${email}`}>{email}</a></> : ' from the contact page'}
          {phone ? <> or call {phone}</> : ''}
          {' '}and include your guide name. Your profile and tours stay private until the fee is confirmed and your profile is approved.
        </p>
      </section>
      <section className="rounded-lg bg-white p-5 shadow">
        <h2 className="font-semibold text-gray-900">Tourism licence</h2>
        <p className="mt-2 text-sm text-gray-700">Add the licence number on your tourism licence. It is reviewed with your profile.</p>
        <form onSubmit={saveLicence} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-gray-800" htmlFor="licence-number">Licence number</label>
          <input
            id="licence-number"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            placeholder="Enter your licence number"
            className="input-field w-full max-w-md"
          />
          <button type="submit" disabled={saving} className="btn-primary min-h-[44px] disabled:opacity-50">
            {saving ? 'Saving…' : 'Save licence number'}
          </button>
          {notice && <p role="status" className="text-sm text-gray-800">{notice}</p>}
        </form>
        <div className="mt-4">
          {licences.loading && <p className="text-sm text-gray-700">Loading licences…</p>}
          {licences.error && <p className="text-sm text-gray-800">We could not load saved licences. <button type="button" className="underline" onClick={licences.reload}>Retry</button></p>}
          {!licences.loading && !licences.error && licenceRows.length === 0 && (
            <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">No licence on file yet. Enter the number above.</p>
          )}
          {licenceRows.length > 0 && (
            <ul className="space-y-2">
              {licenceRows.map((licence) => (
                <li key={licence.id} className="rounded border px-3 py-2 text-sm text-gray-800">
                  {licence.licenceNumber ? `${licence.licenceNumber} · ` : ''}{humanStatus(LICENCE_STATUS, licence.category, licence.category)} · {humanStatus(LICENCE_STATUS, licence.status, licence.status)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </DashboardShell>
  );
}

export function GuideInvitations() {
  usePrivateTitle('Invitations | Sea & Tea');
  return (
    <DashboardShell title="Invitations">
      <section className="rounded-lg bg-white p-8 text-center shadow">
        <h2 className="text-lg font-semibold text-gray-900">No invitations yet</h2>
        <p className="mx-auto mt-2 max-w-md text-gray-700">When an agency invites you, open the link they send. You can review what they can see before you join.</p>
      </section>
    </DashboardShell>
  );
}
