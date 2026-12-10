import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ChevronLeft, Loader2, MoreHorizontal, Phone, Send } from 'lucide-react';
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
import { counterpartLine, dayKey, dayLabel, formatClock, parsePayload, partyLabel, statusTone, tripWhen } from '../messageFormat';
import Avatar from './Avatar';

export default function ThreadView({ thread, onChanged, onBack }) {
  const { token, user } = useAuth();
  const { refresh } = useUnread();
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [warning, setWarning] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const scroller = useRef(null);
  const stick = useRef(true);
  const menuRef = useRef(null);
  const alive = useRef(true);
  const primed = useRef(false);

  const load = useCallback(() => {
    if (!thread?.id || !token) return;
    const id = thread.id;
    listThreadMessagesApi(id, { limit: 50 }, token)
      .then((rows) => {
        if (!alive.current) return;
        const list = Array.isArray(rows) ? rows : [];
        if (!primed.current) {
          setHasMore(list.length >= 50);
          primed.current = true;
        }
        setMessages((prev) => {
          const merged = new Map();
          [...prev, ...list].forEach((message) => merged.set(message.id, message));
          return [...merged.values()].sort((left, right) => Number(left.id) - Number(right.id));
        });
        const last = list.length ? list[list.length - 1].id : null;
        if (last) markThreadReadApi(id, last, token).then(refresh).catch(() => {});
      })
      .catch((err) => { if (alive.current) setError(err.message); });
  }, [thread?.id, token, refresh]);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    setMessages([]);
    setHasMore(false);
    primed.current = false;
    setText('');
    setWarning(false);
    setMenuOpen(false);
    stick.current = true;
  }, [thread?.id]);

  useEffect(() => { load(); }, [load]);
  useThreadPolling(load, Boolean(thread?.id));

  useEffect(() => {
    if (!stick.current || !scroller.current) return;
    scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const loadEarlier = async () => {
    const first = messages[0];
    if (!first || !thread?.id) return;
    const rows = await listThreadMessagesApi(thread.id, { limit: 50, before: first.id }, token).catch((err) => {
      setError(err.message);
      return [];
    });
    if (!alive.current) return;
    const list = Array.isArray(rows) ? rows : [];
    setHasMore(list.length >= 50);
    setMessages((prev) => {
      const merged = new Map();
      [...list, ...prev].forEach((message) => merged.set(message.id, message));
      return [...merged.values()].sort((left, right) => Number(left.id) - Number(right.id));
    });
  };

  const send = async (confirmSend) => {
    const body = text.trim();
    if (!body || sending) return;
    if (!confirmSend && contactFlags(body).length) {
      setWarning(true);
      return;
    }
    try {
      setSending(true);
      setError('');
      await sendThreadMessageApi(thread.id, {
        body,
        confirmSend: Boolean(confirmSend),
        clientMessageId: `${Date.now()}`
      }, token);
      setText('');
      setWarning(false);
      stick.current = true;
      load();
      if (onChanged) onChanged();
    } catch (err) {
      if (err.code === 'CONTACT_WARNING') setWarning(true);
      else setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const act = async (action, extra) => {
    if (!thread.bookingId) return;
    try {
      await bookingActionApi(thread.bookingId, action, extra, token);
      setError('');
      setMenuOpen(false);
      if (onChanged) onChanged();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!thread) return null;
  const label = statusLabel(thread);
  const line = counterpartLine(thread);
  const firstName = (thread.counterpartName || 'them').split(' ')[0];
  const mine = user?.id;

  return (
    <section className="flex h-[70vh] min-h-[28rem] flex-col overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-card lg:h-full">
      <header className="flex items-center gap-3 border-b border-gray-100 px-3 py-3 sm:px-4">
        {onBack && (
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 lg:hidden" onClick={onBack} aria-label="Back to conversations">
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <Avatar name={thread.counterpartName} src={thread.counterpartAvatar} />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1 truncate text-base font-semibold text-gray-900">
            {thread.counterpartName || 'Conversation'}
            {thread.counterpartVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary-600" aria-label="Verified" />}
          </h2>
          {line && <p className="truncate text-xs text-gray-500">{line}</p>}
        </div>
        {thread.counterpartPhone && (
          <a className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50" href={`tel:${thread.counterpartPhone}`} aria-label={`Call ${thread.counterpartName || 'guide'}`}>
            <Phone className="h-4 w-4" />
          </a>
        )}
        {thread.reference && (
          <Link className="hidden min-h-[40px] items-center rounded-full border border-gray-200 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 sm:inline-flex" to={`/trips/${thread.reference}`}>
            View booking
          </Link>
        )}
        <div className="relative" ref={menuRef}>
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50" aria-expanded={menuOpen} aria-label="More actions" onClick={() => setMenuOpen((open) => !open)}>
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-3 text-sm shadow-card">
              {thread.reference && (
                <Link className="mb-2 block rounded-lg px-2 py-2 font-semibold text-gray-800 hover:bg-gray-50 sm:hidden" to={`/trips/${thread.reference}`} onClick={() => setMenuOpen(false)}>
                  View booking
                </Link>
              )}
              <label className="block text-gray-700">
                Note
                <input className="input-field mt-1" value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
              {thread.staff && thread.bookingStatus && ['PENDING', 'REPLIED'].includes(thread.bookingStatus) && (
                <div className="mt-2 space-y-2">
                  <label className="block text-gray-700">
                    Date
                    <input className="input-field mt-1" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                  </label>
                  <button type="button" className="btn-primary w-full" onClick={() => act('mark-arranged', { arrangedDate: date || null, note })}>Mark as arranged</button>
                </div>
              )}
              {thread.staff && thread.arrangedState === 'PROPOSED_BY_TRAVELLER' && (
                <button type="button" className="btn-primary mt-2 w-full" onClick={() => act('confirm-arranged')}>Confirm</button>
              )}
              {thread.bookingId && (
                <button type="button" className="btn-outline mt-2 w-full" onClick={() => act('not-proceeding', { reasonCode: 'OTHER', note })}>Not proceeding</button>
              )}
              <button type="button" className="btn-outline mt-2 w-full" onClick={() => reportThreadApi(thread.id, { type: 'OTHER', description: note || 'Reported from chat' }, token).then(() => setMenuOpen(false)).catch((err) => setError(err.message))}>Report</button>
              <button type="button" className="btn-outline mt-2 w-full" onClick={() => blockThreadApi(thread.id, true, token).then(() => setMenuOpen(false)).catch((err) => setError(err.message))}>Block</button>
              {thread.agencyId && thread.staff && (
                <form className="mt-3 space-y-2 border-t border-gray-100 pt-3" onSubmit={(event) => {
                  event.preventDefault();
                  const assignee = event.target.elements.assignee.value;
                  assignThreadApi(thread.id, assignee ? Number(assignee) : null, token)
                    .then(() => { setMenuOpen(false); if (onChanged) onChanged(); })
                    .catch((err) => setError(err.message));
                }}>
                  <label className="block text-gray-700">
                    Assign user id
                    <input name="assignee" className="input-field mt-1" />
                  </label>
                  <button type="submit" className="btn-outline w-full">Assign</button>
                </form>
              )}
            </div>
          )}
        </div>
      </header>

      <div
        ref={scroller}
        className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5"
        onScroll={(event) => {
          const el = event.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {hasMore && (
          <div className="flex justify-center">
            <button type="button" className="text-sm font-semibold text-primary-700 hover:underline" onClick={loadEarlier}>Load earlier messages</button>
          </div>
        )}
        {messages.map((message, index) => {
          const previous = messages[index - 1];
          const showDay = dayKey(message.createdAt) && dayKey(message.createdAt) !== dayKey(previous?.createdAt);
          const own = message.senderId != null && Number(message.senderId) === Number(mine);
          return (
            <div key={message.id}>
              {showDay && (
                <p className="my-3 text-center text-xs font-medium text-gray-400">{dayLabel(message.createdAt)}</p>
              )}
              {message.kind === 'ENQUIRY_CARD' ? (
                <EnquiryCard message={message} thread={thread} label={label} />
              ) : message.kind === 'USER' ? (
                <div className={`flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'}`}>
                  {!own && <Avatar name={message.senderName || thread.counterpartName} src={thread.counterpartAvatar} size="sm" />}
                  <div className={`max-w-[78%] ${own ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div className={`rounded-2xl px-3.5 py-2 text-sm ${own ? 'rounded-br-md bg-primary-800 text-white' : 'rounded-bl-md bg-gray-100 text-gray-900'}`}>
                      <p className="whitespace-pre-wrap break-words">{message.deleted ? 'This message was removed.' : message.body}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-gray-400">{formatClock(message.createdAt)}</p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-xs text-gray-500">{systemText(message.systemEventType)}</p>
              )}
            </div>
          );
        })}
      </div>

      {!thread.staff && thread.arrangedState === 'PROPOSED_BY_PROVIDER' && (
        <div className="mx-3 mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-gray-900 sm:mx-4">
          <p>The guide marked this trip as arranged. Confirm if that is right.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-primary min-h-[40px] px-4 py-2" onClick={() => act('confirm-arranged')}>Yes, that&apos;s right</button>
            <button type="button" className="btn-outline min-h-[40px] px-4 py-2" onClick={() => act('dispute', { note })}>That is not right</button>
          </div>
        </div>
      )}
      {!thread.staff && thread.bookingStatus === 'REPLIED' && thread.arrangedState !== 'PROPOSED_BY_PROVIDER' && thread.arrangedState !== 'CONFIRMED_BY_BOTH' && (
        <div className="mx-3 mb-2 sm:mx-4">
          <button type="button" className="btn-outline min-h-[40px] px-4 py-2" onClick={() => act('claim')}>We arranged this</button>
        </div>
      )}

      <div className="border-t border-gray-100 px-3 py-3 sm:px-4">
        <p className="mb-2 text-[11px] leading-relaxed text-gray-500">{DISCLAIMER}</p>
        {warning && (
          <div className="mb-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-gray-900" role="alert">
            <p>Keep chatting here until your trip is arranged.</p>
            <button type="button" className="btn-outline mt-2" onClick={() => send(true)}>Send anyway</button>
          </div>
        )}
        {error && <p className="mb-2 text-sm text-red-700" role="alert">{error}</p>}
        {thread.canReply ? (
          <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); send(false); }}>
            <label className="sr-only" htmlFor="thread-message">Message</label>
            <textarea
              id="thread-message"
              rows={1}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-full border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
              placeholder={`Type a message to ${firstName}...`}
              value={text}
              maxLength={2000}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  send(false);
                }
              }}
            />
            <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-800 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50" disabled={sending || !text.trim()}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-600">This conversation is closed.</p>
        )}
      </div>
    </section>
  );
}

function EnquiryCard({ message, thread, label }) {
  const payload = parsePayload(message.payloadJson);
  const title = payload.tourTitle || thread.tourTitle;
  const when = tripWhen({
    bookingDate: payload.dateISO || thread.bookingDate,
    durationDays: thread.durationDays,
    durationHours: thread.durationHours
  });
  const party = partyLabel({
    adults: payload.adults ?? thread.adults,
    children: payload.children ?? thread.children,
    partySize: thread.partySize
  });
  if (!title && !when) {
    return <p className="text-center text-xs text-gray-500">{systemText('ENQUIRY_CARD')}</p>;
  }
  return (
    <article className="mx-auto flex max-w-md gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-card">
      {thread.tourImageUrl && <img src={thread.tourImageUrl} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />}
      <div className="min-w-0">
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <p className="mt-0.5 text-xs text-gray-500">{[when, party].filter(Boolean).join(' · ')}</p>
        {label && <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusTone(label)}`}>{label}</span>}
      </div>
    </article>
  );
}
