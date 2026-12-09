import React, { useEffect, useState } from 'react';
import { CheckCircle, FileText, X } from 'lucide-react';
import {
  adminAddAgencyNote,
  adminAgencyDocumentUrl,
  adminApproveAgency,
  adminGetAgency,
  adminReopenAgency,
  adminReinstateAgency,
  adminRejectAgency,
  adminRequestAgencyChanges,
  adminSetAgencyCommission,
  adminSetAgencyDocumentVerified,
  adminSuspendAgency
} from '../../../shared/config/api';
import { REASONS, formatDay, relativeTime } from './agencyQueueFormat';

const STATUS_CLASS = {
  PENDING: 'bg-amber-100 text-amber-800',
  VERIFIED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
  SUSPENDED: 'bg-orange-100 text-orange-800',
  DRAFT: 'bg-gray-100 text-gray-600',
  CLOSED: 'bg-gray-100 text-gray-600'
};

const percentText = (bps) => {
  if (bps == null) return '';
  const value = bps / 100;
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
};

export default function AgencyReviewDrawer({ agencyId, token, onClose, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [commission, setCommission] = useState('');
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    if (!agencyId) return undefined;
    const controller = new AbortController();
    setDetail(null);
    setError(null);
    adminGetAgency(agencyId, token, controller.signal)
      .then((data) => {
        setDetail(data);
        setCommission(percentText(data.platformCommissionBps));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err.message || 'Could not open this agency.');
      });
    return () => controller.abort();
  }, [agencyId, token]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (dialog) setDialog(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, onClose]);

  const apply = (next) => {
    setDetail(next);
    setCommission(percentText(next.platformCommissionBps));
    onChanged();
  };

  const run = async (action) => {
    try {
      setBusy(true);
      setError(null);
      const next = await action();
      if (next) apply(next);
      setDialog(null);
    } catch (err) {
      if (err.code === 'VERIFICATION_GATE') {
        setDialog({ type: 'gate', message: err.message });
        return;
      }
      setError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const saveCommission = async () => {
    if (!detail) return null;
    const initial = percentText(detail.platformCommissionBps);
    if (commission === initial) return null;
    const value = Number(commission);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error('Commission must be between 0% and 100%.');
    }
    return adminSetAgencyCommission(detail.id, Math.round(value * 100), token);
  };

  const preview = async (documentId) => {
    try {
      setError(null);
      const result = await adminAgencyDocumentUrl(documentId, token);
      if (result?.url) window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message || 'Could not open that document.');
    }
  };

  const reasons = detail?.reasons?.length ? detail.reasons : REASONS;

  return (
    <aside
      className="fixed bottom-0 right-0 top-20 z-40 flex w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agency-review-title"
    >
      <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="agency-review-title" className="text-lg font-semibold text-gray-900">
              {detail?.name || 'Review application'}
            </h2>
            {detail && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[detail.status] || STATUS_CLASS.DRAFT}`}>
                {detail.status}
              </span>
            )}
          </div>
          {detail && (
            <p className="mt-1 text-sm text-gray-500">
              {detail.timelineLabel} {relativeTime(detail.timelineAt)}
              {detail.sltdaNumber ? ` · ${detail.sltdaNumber}` : ''}
            </p>
          )}
        </div>
        <button type="button" className="rounded-md p-1 text-gray-500 hover:bg-gray-100" onClick={onClose} aria-label="Close review">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        {!detail && !error && <p className="text-sm text-gray-500">Loading application…</p>}
        {detail && (
          <>
            <section>
              <h3 className="text-sm font-semibold text-gray-900">Operator Overview</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{detail.description || 'No business description yet.'}</p>
              <dl className="mt-3 space-y-1 text-sm text-gray-800">
                <div>{detail.contactName || 'No primary contact'}</div>
                {detail.contactPhone && <div><a className="text-primary-700 underline" href={`tel:${detail.contactPhone}`}>{detail.contactPhone}</a></div>}
                {detail.whatsapp && <div>WhatsApp {detail.whatsapp}</div>}
                {detail.contactEmail && <div><a className="text-primary-700 underline" href={`mailto:${detail.contactEmail}`}>{detail.contactEmail}</a></div>}
                <div className="text-gray-500">{detail.guideCount} guides · {detail.tourCount} experiences</div>
              </dl>
              <label className="mt-4 block text-sm text-gray-700">
                Platform commission (%)
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={commission}
                    onChange={(event) => setCommission(event.target.value)}
                    className="w-28 rounded-lg border border-gray-300 px-3 py-2"
                  />
                  <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium" disabled={busy} onClick={() => run(saveCommission)}>
                    Save rate
                  </button>
                </div>
              </label>
              {detail.changesRequestedNote && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Changes requested: {detail.changesRequestedNote}</p>
              )}
            </section>

            <section>
              <h3 className="text-sm font-semibold text-gray-900">Compliance & Credentials</h3>
              <ul className="mt-3 divide-y divide-gray-100">
                {(detail.documents || []).map((document) => (
                  <li key={document.type} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">{document.label}</p>
                      <p className="text-xs text-gray-500">
                        {document.number || 'Not submitted'}
                        {document.expiresOn ? ` · ${document.expired ? 'Expired' : 'Expires'} ${formatDay(document.expiresOn)}` : ''}
                      </p>
                      {document.hasFile && (
                        <button type="button" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary-700" onClick={() => preview(document.id)}>
                          <FileText className="h-3.5 w-3.5" /> Preview
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={document.verified}
                      aria-label={document.verified ? `${document.label} verified` : `Mark ${document.label} verified`}
                      disabled={!document.id || busy}
                      onClick={() => run(() => adminSetAgencyDocumentVerified(document.id, !document.verified, token))}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition ${document.verified ? 'bg-emerald-600' : 'bg-gray-300'} disabled:opacity-40`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${document.verified ? 'left-5' : 'left-0.5'}`} />
                    </button>
                    <span className="w-20 text-xs text-gray-600">{document.id ? (document.verified ? 'Verified' : 'Mark Verified') : 'Missing'}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                <CheckCircle className={`h-4 w-4 ${detail.complianceVerified === detail.complianceTotal ? 'text-emerald-600' : 'text-amber-500'}`} />
                {detail.complianceVerified}/{detail.complianceTotal} verified
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-gray-900">Internal Admin Notes</h3>
              <ol className="mt-3 space-y-3">
                {(detail.notes || []).length === 0 && <li className="text-sm text-gray-500">No notes yet.</li>}
                {(detail.notes || []).map((item) => (
                  <li key={item.id} className="rounded-lg bg-gray-50 px-3 py-2">
                    <p className="text-sm text-gray-800">{item.body}</p>
                    <p className="mt-1 text-xs text-gray-500">{item.authorName || 'Admin'} · {relativeTime(item.createdAt)}</p>
                  </li>
                ))}
              </ol>
              <label className="mt-3 block text-sm text-gray-700">
                Add note
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  placeholder="Verification call, registry check, or follow-up"
                />
              </label>
              <button
                type="button"
                className="mt-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium"
                disabled={busy || !note.trim()}
                onClick={() => run(async () => {
                  const next = await adminAddAgencyNote(detail.id, note.trim(), token);
                  setNote('');
                  return next;
                })}
              >
                Add note
              </button>
            </section>
          </>
        )}
      </div>

      {detail && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-gray-200 bg-white px-5 py-4">
          {detail.status === 'PENDING' && (
            <>
              <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700" disabled={busy} onClick={() => setDialog({ type: 'reject' })}>Reject</button>
              <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800" disabled={busy} onClick={() => setDialog({ type: 'changes' })}>Request Changes</button>
              <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy} onClick={() => run(() => adminApproveAgency(detail.id, token, {}))}>Approve & Verify</button>
            </>
          )}
          {detail.status === 'VERIFIED' && (
            <>
              <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700" disabled={busy} onClick={() => setDialog({ type: 'suspend' })}>Suspend Agency</button>
              <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy} onClick={() => run(async () => {
                const next = await saveCommission();
                if (next) apply(next);
                onClose();
                return null;
              })}>Save & Close</button>
            </>
          )}
          {detail.status === 'REJECTED' && (
            <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy} onClick={() => setDialog({ type: 'reopen' })}>Re-open for Review</button>
          )}
          {detail.status === 'SUSPENDED' && (
            <button type="button" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy} onClick={() => setDialog({ type: 'reinstate' })}>Reinstate Partner</button>
          )}
        </div>
      )}

      {dialog && (
        <ActionDialog
          dialog={dialog}
          reasons={reasons}
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={(payload) => {
            if (dialog.type === 'gate') return run(() => adminApproveAgency(detail.id, token, { acknowledgeGaps: true }));
            if (dialog.type === 'reject') return run(() => adminRejectAgency(detail.id, payload, token));
            if (dialog.type === 'suspend') return run(() => adminSuspendAgency(detail.id, payload, token));
            if (dialog.type === 'changes') return run(() => adminRequestAgencyChanges(detail.id, payload.note, token));
            if (dialog.type === 'reopen') return run(() => adminReopenAgency(detail.id, token));
            if (dialog.type === 'reinstate') return run(() => adminReinstateAgency(detail.id, token));
            return null;
          }}
        />
      )}
    </aside>
  );
}

function ActionDialog({ dialog, reasons, busy, onClose, onConfirm }) {
  const [reasonCode, setReasonCode] = useState(reasons[0]?.code || 'OTHER');
  const [note, setNote] = useState('');
  const needsReason = dialog.type === 'reject' || dialog.type === 'suspend';
  const needsNote = dialog.type === 'changes' || (needsReason && reasonCode === 'OTHER');
  const title = {
    gate: 'Approve with gaps?',
    reject: 'Reject application',
    suspend: 'Suspend agency',
    changes: 'Request changes',
    reopen: 'Re-open for review?',
    reinstate: 'Reinstate partner?'
  }[dialog.type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
      <form
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (needsNote && !note.trim()) return;
          onConfirm({ reasonCode, note: note.trim() });
        }}
      >
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {dialog.type === 'gate' && <p className="mt-2 text-sm text-gray-700">{dialog.message}</p>}
        {dialog.type === 'reopen' && <p className="mt-2 text-sm text-gray-700">This application goes back into the pending review queue.</p>}
        {dialog.type === 'reinstate' && <p className="mt-2 text-sm text-gray-700">Approved experiences become visible in public search again, and new bookings can resume.</p>}
        {needsReason && (
          <label className="mt-3 block text-sm text-gray-700">
            Reason
            <select value={reasonCode} onChange={(event) => setReasonCode(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
              {reasons.map((reason) => <option key={reason.code} value={reason.code}>{reason.label}</option>)}
            </select>
          </label>
        )}
        {(needsNote || needsReason) && dialog.type !== 'gate' && (
          <label className="mt-3 block text-sm text-gray-700">
            Note {needsNote ? '' : '(optional)'}
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} required={needsNote} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" onClick={onClose}>Cancel</button>
          <button type="submit" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" disabled={busy}>
            {dialog.type === 'gate' ? 'Approve anyway' : 'Confirm'}
          </button>
        </div>
      </form>
    </div>
  );
}
