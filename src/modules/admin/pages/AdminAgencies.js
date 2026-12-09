import React, { useEffect, useState } from 'react';
import { CheckCircle, Download, Plus, Star } from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';
import AgencyReviewDrawer from '../components/AgencyReviewDrawer';
import { ErrorState } from '../../../shared/components/StateBlocks';
import { adminInviteAgency, adminListAgencies } from '../../../shared/config/api';
import { REGIONS, SPECIALTIES, downloadAgencyCsv, relativeTime } from '../components/agencyQueueFormat';

const TABS = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'VERIFIED', label: 'Verified' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'SUSPENDED', label: 'Suspended' },
  { id: 'ALL', label: 'All' }
];

const STATUS_CLASS = {
  PENDING: 'bg-amber-100 text-amber-800',
  VERIFIED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
  SUSPENDED: 'bg-orange-100 text-orange-800',
  DRAFT: 'bg-gray-100 text-gray-700',
  CLOSED: 'bg-gray-100 text-gray-700'
};

const selectClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800';

export default function AdminAgencies() {
  const { token } = useAuth();
  const [status, setStatus] = useState('PENDING');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [compliance, setCompliance] = useState('');
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setError(null);
    adminListAgencies(token, {
      status,
      q: query,
      region,
      specialty,
      compliance
    }, controller.signal)
      .then((data) => {
        if (active) setWorkspace(data);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [token, status, query, region, specialty, compliance, reloadToken]);

  const agencies = workspace?.agencies || [];
  const counts = workspace?.counts || {};
  const summary = workspace?.summary;
  const regions = workspace?.regions?.length ? workspace.regions : REGIONS;
  const specialties = workspace?.specialties?.length ? workspace.specialties : SPECIALTIES;
  const filtersActive = Boolean(query || region || specialty || compliance);
  const reload = () => setReloadToken((value) => value + 1);

  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setRegion('');
    setSpecialty('');
    setCompliance('');
  };

  return (
    <AdminShell
      title="Agencies"
      description="Review agency applications, verify SLTDA credentials, and manage Sri Lankan tour operators."
      actions={(
        <div className="flex flex-wrap gap-2">
          <button type="button" className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white" onClick={() => setInviteOpen(true)}>
            <Plus className="h-4 w-4" /> Invite Agency
          </button>
          <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800" onClick={() => downloadAgencyCsv(agencies)}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      )}
    >
      {summary && <KpiRow summary={summary} />}

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatus(tab.id)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              status === tab.id ? 'bg-ink text-white' : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.label} ({counts[tab.id] ?? 0})
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search agency, contact, email, SLTDA #"
          aria-label="Search agencies"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm lg:max-w-md"
        />
        <select aria-label="Region" value={region} onChange={(event) => setRegion(event.target.value)} className={selectClass}>
          <option value="">All regions</option>
          {regions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select aria-label="Specialty" value={specialty} onChange={(event) => setSpecialty(event.target.value)} className={selectClass}>
          <option value="">All specialties</option>
          {specialties.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select aria-label="Compliance" value={compliance} onChange={(event) => setCompliance(event.target.value)} className={selectClass}>
          <option value="">All compliance</option>
          <option value="ALL_VERIFIED">All docs verified</option>
          <option value="MISSING">Missing or unverified docs</option>
          <option value="EXPIRING">Expiring soon</option>
        </select>
      </div>

      {error && !workspace && <ErrorState onRetry={reload} />}
      {error && workspace && <p className="mb-3 text-sm text-red-700" role="alert">{error.message || 'Could not refresh the queue.'}</p>}
      {loading && !workspace && <p className="text-sm text-gray-500">Loading agencies…</p>}

      {workspace && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {agencies.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h2 className="text-lg font-semibold text-gray-900">
                {filtersActive ? 'No agencies match these filters' : 'Nothing in this queue'}
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                {filtersActive ? 'Clear the search or switch status.' : 'New applications will show up here.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {filtersActive && (
                  <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold" onClick={resetFilters}>
                    Reset filters
                  </button>
                )}
                {status !== 'VERIFIED' && (
                  <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" onClick={() => { resetFilters(); setStatus('VERIFIED'); }}>
                    View verified partners
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Agency & Region</th>
                    <th className="px-4 py-3 font-medium">Primary Contact</th>
                    <th className="px-4 py-3 font-medium">Compliance</th>
                    <th className="px-4 py-3 font-medium">Portfolio</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {agencies.map((agency) => (
                    <tr
                      key={agency.id}
                      className={`cursor-pointer hover:bg-gray-50 ${selectedId === agency.id ? 'bg-primary-50' : ''}`}
                      onClick={() => setSelectedId(agency.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-gray-900">{agency.name}</span>
                          {agency.overdue && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">SLA &gt;48h</span>}
                          {agency.slaPaused && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">SLA paused</span>}
                          {agency.complianceOverdue && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Compliance overdue</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {[agency.region, agency.sltdaNumber].filter(Boolean).join(' · ') || 'Region not set'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-900">{agency.contactName || '—'}</div>
                        {agency.contactEmail && (
                          <a className="text-xs text-primary-700 underline" href={`mailto:${agency.contactEmail}`} onClick={(event) => event.stopPropagation()}>
                            {agency.contactEmail}
                          </a>
                        )}
                        {agency.contactPhone && (
                          <div>
                            <a className="text-xs text-primary-700 underline" href={`tel:${agency.contactPhone}`} onClick={(event) => event.stopPropagation()}>
                              {agency.contactPhone}
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-gray-800">
                          <CheckCircle className={`h-4 w-4 ${agency.complianceVerified === agency.complianceTotal ? 'text-emerald-600' : 'text-amber-500'}`} />
                          {agency.complianceVerified}/{agency.complianceTotal} Verified
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <div>{agency.guideCount} guides · {agency.tourCount} tours</div>
                        {agency.rating != null && (
                          <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-gray-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {Number(agency.rating).toFixed(1)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[agency.status] || STATUS_CLASS.DRAFT}`}>
                          {agency.status}
                        </span>
                        <div className="mt-1 text-xs text-gray-500">
                          {agency.timelineLabel} {relativeTime(agency.timelineAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(agency.id);
                          }}
                        >
                          {agency.status === 'PENDING' ? 'Review →' : 'Manage'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedId && (
        <AgencyReviewDrawer
          agencyId={selectedId}
          token={token}
          onClose={() => setSelectedId(null)}
          onChanged={reload}
        />
      )}
      {inviteOpen && (
        <InviteDialog
          token={token}
          regions={regions}
          specialties={specialties}
          onClose={() => setInviteOpen(false)}
          onCreated={reload}
        />
      )}
    </AdminShell>
  );
}

function KpiRow({ summary }) {
  const overdue = summary.pending?.overdue || 0;
  const hours = summary.sla?.hours;
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Pending Review"
        value={summary.pending?.total ?? 0}
        hint={overdue > 0 ? `${overdue} overdue (>48h)` : 'None overdue'}
        hintClass={overdue > 0 ? 'text-red-600' : 'text-gray-500'}
        foot="unreviewed applications"
      />
      <KpiCard
        label="Verified Partners"
        value={summary.verified?.total ?? 0}
        hint={`+${summary.verified?.approvedThisWeek ?? 0} this week`}
        hintClass="text-emerald-700"
        foot="active tour operators"
      />
      <KpiCard
        label="Avg. Review SLA"
        value={hours == null ? '—' : `${Number(hours).toFixed(1)}h`}
        hint={`Target <${summary.sla?.targetHours ?? 24}h`}
        hintClass="text-amber-700"
        foot="response turnaround"
      />
      <KpiCard
        label="Expiring Licenses"
        value={summary.expiringLicenses?.total ?? 0}
        hint="Action required"
        hintClass="text-amber-700"
        foot="SLTDA within 30 days"
      />
    </div>
  );
}

function KpiCard({ label, value, hint, hintClass, foot }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-4 shadow-sm">
      <h2 className="text-sm text-gray-500">{label}</h2>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">{value}</p>
      <p className={`mt-1 text-sm font-medium ${hintClass}`}>{hint}</p>
      <p className="text-sm text-gray-500">{foot}</p>
    </section>
  );
}

function InviteDialog({ token, regions, specialties, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [region, setRegion] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [error, setError] = useState(null);
  const [link, setLink] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    try {
      setBusy(true);
      setError(null);
      const result = await adminInviteAgency({
        name,
        email,
        region: region || null,
        specialty: specialty || null
      }, token);
      setLink(`${window.location.origin}${result.path}`);
      onCreated();
    } catch (err) {
      setError(err.message || 'Could not send the invite.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
      <form className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" onSubmit={submit}>
        <h2 className="text-lg font-semibold text-gray-900">Invite agency</h2>
        <p className="mt-1 text-sm text-gray-600">Send a direct onboarding link to a pre-vetted local operator.</p>
        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        {link ? (
          <div className="mt-4">
            <p className="text-sm text-gray-800">Invite queued for {email}. Share this link if the email has not arrived:</p>
            <p className="mt-2 break-all rounded-lg bg-gray-50 px-3 py-2 text-sm">{link}</p>
            <div className="mt-4 flex justify-end">
              <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <label className="mt-4 block text-sm text-gray-700">
              Agency name
              <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
            <label className="mt-3 block text-sm text-gray-700">
              Email
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
            <label className="mt-3 block text-sm text-gray-700">
              Region
              <select value={region} onChange={(event) => setRegion(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
                <option value="">Optional</option>
                {regions.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-sm text-gray-700">
              Specialty
              <select value={specialty} onChange={(event) => setSpecialty(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
                <option value="">Optional</option>
                {specialties.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" onClick={onClose}>Cancel</button>
              <button type="submit" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy}>Send invite</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
