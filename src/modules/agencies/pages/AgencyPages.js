import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccount } from '../../../shared/context/AccountContext';
import DashboardShell, { Widget } from '../../../shared/components/dashboard/DashboardShell';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { useAsync } from '../../../shared/hooks/useAsync';
import { EmptyState } from '../../../shared/components/StateBlocks';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import EnquiryInbox from '../../bookings/pages/EnquiryInbox';
import { DISCLAIMER } from '../../bookings/utils/policy';
import {
  getInvitePreview,
  acceptInvite,
  declineInvite,
  createAgency,
  getMyAgency,
  listAgencyMembers,
  createAgencyInvite,
  getPublicAgency,
  getAgencyBookings,
  getAgencyEarnings,
  getAgencyInbox,
  submitAgency
} from '../../../shared/config/api';

const RECORDS = 'These figures are records of bookings made through Sea & Tea. Payment for tours is arranged directly between you and the traveller.';

export function InviteConsent() {
  const { token } = useParams();
  const { isAuthenticated, token: authToken, user } = useAuth();
  usePageMeta({ title: 'Invitation | Sea & Tea', noindex: true });
  const preview = useAsync((signal) => getInvitePreview(token, signal), [token]);
  const [leave, setLeave] = useState(false);
  const [message, setMessage] = useState('');
  if (!isAuthenticated) {
    sessionStorage.setItem('postLoginPath', `/invite/${token}`);
    return (
      <div className="mx-auto max-w-xl p-6">
        <h1 className="text-2xl font-semibold text-gray-900">Invitation</h1>
        <p className="mt-3 text-gray-800">Log in or register to respond.</p>
        <Link className="btn-primary mt-4 inline-flex min-h-[44px] items-center" to={`/login`}>Log in</Link>
        <Link className="ml-3 text-gray-900 underline" to={`/register?invite=${token}`}>Register</Link>
      </div>
    );
  }
  const accept = async () => {
    try {
      await acceptInvite(token, { confirmLeaveCurrent: leave }, authToken);
      setMessage('You joined the agency.');
    } catch (error) {
      setMessage(error.message || 'Please try again');
    }
  };
  return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold text-gray-900">{preview.data?.agencyName || 'Invitation'}</h1>
      {preview.error && <p>This invitation has expired. Ask the agency to send a new one.</p>}
      {preview.data && (
        <div className="mt-4 space-y-3 text-gray-900">
          <p>Role: {preview.data.role}. Invited by {preview.data.inviterFirstName || 'a manager'}.</p>
          <p>The agency will see your public profile, agency bookings, agency-tagged messages, your busy and free times, and your share on agency bookings.</p>
          <p>The agency will not see your personal tours, bookings, messages, earnings, bank details, login email, or phone.</p>
          <p>You can leave at any time. Bookings assigned to you will be reassigned.</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={leave} onChange={(event) => setLeave(event.target.checked)} />
            Leave my current agency and join this one
          </label>
          <button type="button" className="btn-primary min-h-[44px]" onClick={accept}>Accept and join</button>
          <button type="button" className="btn-outline ml-2 min-h-[44px]" onClick={() => declineInvite(token, authToken)}>Decline</button>
          {user?.email && <p className="text-sm text-gray-700">Respond with {user.email}.</p>}
          {message && <p role="status">{message}</p>}
        </div>
      )}
    </div>
  );
}

export function AgencyNewWizard() {
  const { token } = useAuth();
  const { reload } = useAccount();
  const [form, setForm] = useState({ name: '', slug: '', kind: 'TOUR_OPERATOR' });
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');
  usePageMeta({ title: 'New agency | Sea & Tea', noindex: true });
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const agency = await createAgency({
        ...form,
        slug: form.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      }, token);
      setCreated(agency);
      sessionStorage.removeItem('agencyIntent');
      sessionStorage.removeItem('accountIntent');
      await reload();
    } catch (err) {
      setError(err.message || 'Choose a different address');
    }
  };
  return (
    <DashboardShell title="Create an agency">
      <form className="space-y-4 rounded-lg bg-white p-4 shadow" onSubmit={submit}>
        <label className="block" htmlFor="agency-name">Name</label>
        <input id="agency-name" className="input-field w-full" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        <label className="block" htmlFor="agency-slug">Address</label>
        <input id="agency-slug" className="input-field w-full" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} required />
        <p className="text-sm text-gray-600">Use 3 to 60 letters, numbers, or hyphens. This becomes the public page address.</p>
        {error && <p role="alert">{error}</p>}
        <button className="btn-primary min-h-[44px]" type="submit">Save draft</button>
        {created && <button type="button" className="btn-outline ml-2 min-h-[44px]" onClick={() => submitAgency(created.id, token)}>Submit for review</button>}
      </form>
    </DashboardShell>
  );
}

export function AgencyOverview() {
  const { token } = useAuth();
  usePageMeta({ title: 'Agency | Sea & Tea', noindex: true });
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  return (
    <DashboardShell title={agency.data?.name || 'Agency'}>
      <Widget loading={agency.loading} error={agency.error} onRetry={agency.reload}>
        <p>Status: {agency.data?.status}. You'll be listed once approved and the onboarding fee is confirmed.</p>
        {agency.data?.slug && <Link to={`/agencies/${agency.data.slug}`}>View public page</Link>}
      </Widget>
    </DashboardShell>
  );
}

export function AgencyTeam() {
  const { token } = useAuth();
  const { can } = useAccount();
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  const id = agency.data?.id;
  const members = useAsync((signal) => (id ? listAgencyMembers(id, token, signal) : Promise.resolve([])), [id, token]);
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const invite = async (event) => {
    event.preventDefault();
    const result = await createAgencyInvite(id, { email, role: 'GUIDE' }, token);
    setLink(result.path);
  };
  return (
    <DashboardShell title="Team">
      <Widget loading={members.loading} error={members.error} onRetry={members.reload}
        empty={!members.data?.length ? <p>It's just you so far. Invite your first guide.</p> : null}>
        <ul>{(members.data || []).map((member) => <li key={member.id}>{member.firstName} {member.lastName} · {member.role}</li>)}</ul>
      </Widget>
      {can('agency.invite') && (
        <form className="mt-4 space-y-2" onSubmit={invite}>
          <label htmlFor="invite-email">Invite guide</label>
          <input id="invite-email" type="email" className="input-field" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <button className="btn-primary min-h-[44px]" type="submit">Send invite</button>
          {link && <p>Share this link: {link}</p>}
        </form>
      )}
    </DashboardShell>
  );
}

export function AgencyBookings() {
  const { token } = useAuth();
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  const bookings = useAsync((signal) => (agency.data?.id ? getAgencyBookings(agency.data.id, token, signal) : Promise.resolve([])), [agency.data?.id, token]);
  usePageMeta({ title: 'Agency bookings | Sea & Tea', noindex: true });
  const rows = bookings.data || [];
  const unassigned = rows.filter((row) => !row.assignmentStatus || ['UNASSIGNED', 'DECLINED', 'NEEDS_REASSIGNMENT'].includes(row.assignmentStatus));
  return (
    <DashboardShell title="Agency bookings">
      <Widget loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}
        empty={!rows.length ? <EmptyState title="No bookings yet." /> : null}>
        <p className="mb-3 text-gray-800">{unassigned.length ? `${unassigned.length} without a guide` : 'All bookings have a guide.'}</p>
        <ul>{[...unassigned, ...rows.filter((row) => !unassigned.includes(row))].map((row) => <li key={row.id}><Link className="underline" to={`/guide/bookings/${row.id}`}>{row.tourTitle} · {row.status}</Link></li>)}</ul>
      </Widget>
    </DashboardShell>
  );
}

export function AgencyCalendar() {
  usePageMeta({ title: 'Agency calendar | Sea & Tea', noindex: true });
  return <DashboardShell title="Agency calendar"><p className="text-gray-800">Busy and free times for your team. Personal block notes stay private.</p></DashboardShell>;
}

export function AgencyTours() {
  usePageMeta({ title: 'Agency tours | Sea & Tea', noindex: true });
  return <DashboardShell title="Agency tours"><p>Agency tours are run by the agency. Member tours stay owned by the guide.</p><Link className="btn-primary mt-4 inline-flex min-h-[44px] items-center" to="/create-tour">Add agency tour</Link></DashboardShell>;
}

function LegacyAgencyInbox() {
  const { token } = useAuth();
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  const inbox = useAsync((signal) => (agency.data?.id ? getAgencyInbox(agency.data.id, token, signal) : Promise.resolve([])), [agency.data?.id, token]);
  usePageMeta({ title: 'Agency inbox | Sea & Tea', noindex: true });
  return (
    <DashboardShell title="Inbox">
      <Widget loading={inbox.loading} error={inbox.error} onRetry={inbox.reload}
        empty={!inbox.data?.length ? <p>No agency messages yet. Travellers who message your agency page appear here.</p> : null}>
        <ul>{(inbox.data || []).map((row) => <li key={row.id}>{row.senderFirstName}: {row.message}</li>)}</ul>
      </Widget>
    </DashboardShell>
  );
}

export function AgencyInbox() {
  const features = useFeatures();
  const { token } = useAuth();
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  if (!features.enquiries) return <LegacyAgencyInbox />;
  return <EnquiryInbox scope="agency" agencyId={agency.data?.id} />;
}

export function AgencyEarnings() {
  const { token } = useAuth();
  const { can } = useAccount();
  const agency = useAsync((signal) => getMyAgency(token, signal), [token]);
  const earnings = useAsync((signal) => (agency.data?.id ? getAgencyEarnings(agency.data.id, token, signal) : Promise.resolve(null)), [agency.data?.id, token]);
  usePageMeta({ title: 'Agency earnings | Sea & Tea', noindex: true });
  return (
    <DashboardShell title="Earnings">
      <p className="mb-4">{RECORDS}</p>
      {can('agency.earnings.totals') ? <p>Agency share {earnings.data?.agencyShare ?? '—'}</p> : <p>Your share only.</p>}
      {can('agency.commission') && <p className="mt-2">Commission rules apply to bookings confirmed from the date you choose. Add a new rule instead of editing an old one.</p>}
    </DashboardShell>
  );
}

export function AgencyPayouts() {
  usePageMeta({ title: 'Payouts | Sea & Tea', noindex: true });
  return <DashboardShell title="Payouts"><p>On-site payouts are not live. These figures are records of bookings.</p></DashboardShell>;
}

export function AgencySettings() {
  usePageMeta({ title: 'Agency settings | Sea & Tea', noindex: true });
  return <DashboardShell title="Settings"><p>Public page, policies, documents, and ownership transfer live here.</p><p className="mt-3 text-sm text-gray-700">{DISCLAIMER}</p></DashboardShell>;
}

export function AgenciesDirectory() {
  usePageMeta({ title: 'Agencies in Sri Lanka | Sea & Tea', description: 'Travel agencies and local guides in Sri Lanka.' });
  return <div className="mx-auto max-w-5xl p-6"><h1 className="text-3xl font-semibold">Agencies</h1><p className="mt-2">Verified agencies on Sea & Tea.</p></div>;
}

export function AgencyPublicPage() {
  const features = useFeatures();
  const { slug } = useParams();
  const agency = useAsync((signal) => getPublicAgency(slug, signal), [slug]);
  const missing = !agency.loading && !agency.data;
  usePageMeta({
    title: agency.data ? `${agency.data.name} — local guides & tours in Sri Lanka | Sea & Tea` : 'Agency | Sea & Tea',
    description: agency.data?.tagline || agency.data?.description || '',
    canonical: `https://www.seaandtea.com/agencies/${slug}`,
    noindex: missing
  });
  if (agency.loading) return <p className="p-8">Loading…</p>;
  if (!agency.data) return <div className="p-8"><h1>We could not find that agency</h1></div>;
  return (
    <article className="mx-auto max-w-5xl p-6">
      <h1 className="text-3xl font-semibold text-gray-900">{agency.data.name}</h1>
      <p className="mt-2 text-gray-800">{agency.data.tagline}</p>
      {agency.data.verifiedAt && <p>SLTDA-registered agency · Verified by Sea & Tea</p>}
      <p className="mt-4">{agency.data.description}</p>
      <div className="mt-6 flex gap-3">
        {features.tours && <Link className="btn-primary min-h-[44px] inline-flex items-center" to="/tours">View tours</Link>}
        {features.messages && <Link className="btn-outline min-h-[44px] inline-flex items-center" to={features.enquiries ? `/messages/new?providerType=AGENCY&providerId=${agency.data.id}` : '/messages'}>Message the agency</Link>}
      </div>
      {!agency.data.tours?.length && <p className="mt-6">This agency hasn't published tours yet.</p>}
    </article>
  );
}
