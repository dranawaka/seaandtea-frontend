import React, { useCallback, useEffect, useState } from 'react';
import {
  assignThreadApi,
  blockThreadApi,
  bookingActionApi,
  listThreadMessagesApi,
  markThreadReadApi,
  reportThreadApi,
  sendThreadMessageApi
} from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useUnread } from '../../../shared/context/UnreadContext';
import { statusLabel } from '../../bookings/utils/bookingStatus';
import { DISCLAIMER, systemText } from '../../bookings/utils/policy';
import { contactFlags } from '../../bookings/utils/contactDetect';
import { useThreadPolling } from '../useThreadPolling';

export default function ThreadView({ thread, onChanged }) {
  const { token } = useAuth();
  const { refresh } = useUnread();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [warning, setWarning] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');

  const load = useCallback(() => {
    if (!thread?.id || !token) return;
    listThreadMessagesApi(thread.id, { limit: 50 }, token)
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setMessages(list);
        const last = list.length ? list[list.length - 1].id : null;
        if (last) markThreadReadApi(thread.id, last, token).then(refresh).catch(() => {});
      })
      .catch((err) => setError(err.message));
  }, [thread?.id, token, refresh]);

  useEffect(() => { load(); }, [load]);
  useThreadPolling(load, Boolean(thread?.id));

  const send = async (confirmSend) => {
    const body = text.trim();
    if (!body) return;
    if (!confirmSend && contactFlags(body).length) {
      setWarning(true);
      return;
    }
    try {
      setError('');
      await sendThreadMessageApi(thread.id, {
        body,
        confirmSend: Boolean(confirmSend),
        clientMessageId: `${Date.now()}`
      }, token);
      setText('');
      setWarning(false);
      load();
      if (onChanged) onChanged();
    } catch (err) {
      if (err.code === 'CONTACT_WARNING') setWarning(true);
      else setError(err.message);
    }
  };

  const act = async (action, extra) => {
    if (!thread.bookingId) return;
    try {
      await bookingActionApi(thread.bookingId, action, extra, token);
      setError('');
      if (onChanged) onChanged();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!thread) return null;
  const label = statusLabel(thread);

  return (
    <section className="flex min-h-[24rem] flex-col rounded-lg bg-white p-4 shadow">
      <header className="mb-3">
        <h2 className="text-lg font-semibold text-gray-900">{thread.counterpartName || 'Conversation'}</h2>
        {thread.reference && <p className="text-sm text-gray-700">{thread.reference} · {thread.tourTitle}</p>}
        {label && <p className="text-sm text-gray-700">{label}</p>}
        {thread.hint && <p className="text-sm text-gray-600">{thread.hint}</p>}
      </header>
      <div className="mb-3 flex-1 space-y-2 overflow-y-auto">
        {messages.map((message) => (
          <article key={message.id} className="rounded bg-gray-50 px-3 py-2 text-sm text-gray-900">
            {message.kind === 'USER' ? (
              <>
                <p className="font-medium">{message.senderName}</p>
                <p className="whitespace-pre-wrap">{message.body}</p>
              </>
            ) : (
              <p>{message.kind === 'ENQUIRY_CARD' ? 'Enquiry sent' : systemText(message.systemEventType)}</p>
            )}
          </article>
        ))}
      </div>
      <p className="mb-2 text-xs text-gray-600">{DISCLAIMER}</p>
      {warning && (
        <div className="mb-2 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-gray-900" role="alert">
          <p>Keep chatting here until your trip is arranged.</p>
          <button type="button" className="btn-outline mt-2" onClick={() => send(true)}>Send anyway</button>
        </div>
      )}
      {error && <p className="mb-2 text-sm text-red-700" role="alert">{error}</p>}
      {thread.canReply && (
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); send(false); }}>
          <label className="sr-only" htmlFor="thread-message">Message</label>
          <textarea id="thread-message" className="input-field min-h-[44px] flex-1" value={text} maxLength={2000} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className="btn-primary min-h-[44px]">Send</button>
        </form>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {thread.staff && thread.bookingStatus && ['PENDING', 'REPLIED'].includes(thread.bookingStatus) && (
          <>
            <label className="text-sm text-gray-800">Date
              <input className="input-field ml-2" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <button type="button" className="btn-primary min-h-[44px]" onClick={() => act('mark-arranged', { arrangedDate: date || null, note })}>Mark as arranged</button>
          </>
        )}
        {!thread.staff && thread.arrangedState === 'PROPOSED_BY_PROVIDER' && (
          <button type="button" className="btn-primary min-h-[44px]" onClick={() => act('confirm-arranged')}>Yes, that&apos;s right</button>
        )}
        {!thread.staff && thread.bookingStatus === 'REPLIED' && (
          <button type="button" className="btn-outline min-h-[44px]" onClick={() => act('claim')}>We arranged this</button>
        )}
        {thread.staff && thread.arrangedState === 'PROPOSED_BY_TRAVELLER' && (
          <button type="button" className="btn-primary min-h-[44px]" onClick={() => act('confirm-arranged')}>Confirm</button>
        )}
        {!thread.staff && thread.arrangedState === 'PROPOSED_BY_PROVIDER' && (
          <button type="button" className="btn-outline min-h-[44px]" onClick={() => act('dispute', { note })}>That is not right</button>
        )}
        {thread.bookingId && (
          <button type="button" className="btn-outline min-h-[44px]" onClick={() => act('not-proceeding', { reasonCode: 'OTHER', note })}>Not proceeding</button>
        )}
        <button type="button" className="btn-outline min-h-[44px]" onClick={() => reportThreadApi(thread.id, { type: 'OTHER', description: note || 'Reported from chat' }, token)}>Report</button>
        <button type="button" className="btn-outline min-h-[44px]" onClick={() => blockThreadApi(thread.id, true, token)}>Block</button>
      </div>
      {thread.agencyId && thread.staff && (
        <form className="mt-3 flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          const assignee = event.target.elements.assignee.value;
          assignThreadApi(thread.id, assignee ? Number(assignee) : null, token).then(() => onChanged && onChanged());
        }}>
          <label className="text-sm text-gray-800">Assign user id
            <input name="assignee" className="input-field ml-2" />
          </label>
          <button type="submit" className="btn-outline min-h-[44px]">Assign</button>
        </form>
      )}
      <label className="mt-2 block text-sm text-gray-700">Note
        <input className="input-field" value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
    </section>
  );
}
