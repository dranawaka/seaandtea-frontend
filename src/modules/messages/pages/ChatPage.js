import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Loader2, Search } from 'lucide-react';
import { getThreadApi, listThreadsApi, openThreadApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { INBOX_FILTERS } from '../../bookings/utils/inboxFilters';
import { statusLabel } from '../../bookings/utils/bookingStatus';
import ThreadView from '../components/ThreadView';
import TourDetails from '../components/TourDetails';
import Avatar from '../components/Avatar';
import { formatListTime, matchesInboxFilter, matchesSearch } from '../messageFormat';

export default function ChatPage() {
  const { threadId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [thread, setThread] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const loadList = useCallback(() => {
    setLoading(true);
    listThreadsApi(token, {})
      .then((rows) => setThreads(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { loadList(); }, [loadList]);

  useEffect(() => {
    const unread = threads.reduce((sum, row) => sum + Number(row.unreadCount || 0), 0);
    document.title = unread > 0 ? `Messages (${unread}) – Sea & Tea` : 'Messages – Sea & Tea';
    return () => { document.title = 'Sea & Tea'; };
  }, [threads]);

  // A link can name a guide or agency to message. The conversation starts only when the
  // visitor confirms, so a link alone never opens one in their name.
  const linkType = params.get('providerType');
  const linkProviderId = params.get('providerId');
  const linkDraft = (params.get('draft') || '').slice(0, 2000);
  const fromLink = !threadId && linkType && linkProviderId ? { type: linkType, providerId: linkProviderId } : null;
  const [starting, setStarting] = useState(false);

  const startFromLink = () => {
    if (!fromLink || starting) return;
    setStarting(true);
    openThreadApi({ providerType: fromLink.type, providerId: Number(fromLink.providerId) }, token)
      .then((opened) => {
        if (opened?.id) {
          navigate(`/messages/t/${opened.id}`, { replace: true, state: linkDraft ? { draft: linkDraft } : undefined });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setStarting(false));
  };

  useEffect(() => {
    if (!threadId) {
      setThread(null);
      return undefined;
    }
    let cancelled = false;
    getThreadApi(threadId, token)
      .then((row) => { if (!cancelled) setThread(row); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [threadId, token]);

  const counts = useMemo(() => {
    const next = {};
    INBOX_FILTERS.forEach((item) => {
      next[item.id] = threads.filter((row) => matchesInboxFilter(row, item.id, user?.id)).length;
    });
    return next;
  }, [threads, user?.id]);

  const visible = threads.filter((row) => matchesInboxFilter(row, filter, user?.id) && matchesSearch(row, query));
  const selected = threads.find((row) => String(row.id) === String(threadId));
  const open = thread && String(thread.id) === String(threadId) ? { ...selected, ...thread } : selected;
  const countLabel = `${threads.length} conversation${threads.length === 1 ? '' : 's'}`;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <nav className="mb-2 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link className="hover:text-primary-800" to="/">Home</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-gray-700">Messages</span>
      </nav>
      <div className="mb-4 flex items-baseline gap-3">
        <h1 className="font-display text-3xl text-ink">Messages</h1>
        <p className="text-sm text-gray-500">{countLabel}</p>
      </div>

      <div className="grid gap-4 lg:h-[calc(100vh-15rem)] lg:min-h-[36rem] lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)_minmax(260px,320px)]">
        <aside className={`${threadId ? 'hidden' : 'flex'} min-h-0 flex-col overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-card lg:flex`}>
          <div className="border-b border-gray-100 p-3">
            <label className="relative block">
              <span className="sr-only">Search conversations</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                placeholder="Search conversations, guides..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {INBOX_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${filter === item.id ? 'bg-primary-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label} ({counts[item.id] || 0})
                </button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="px-3 pt-3 text-sm text-red-700">{error}</p>}
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {loading && !threads.length && (
              <li className="flex justify-center py-10 text-primary-700">
                <Loader2 className="h-6 w-6 animate-spin" />
              </li>
            )}
            {visible.map((row) => {
              const active = String(row.id) === String(threadId);
              const meta = [row.counterpartOrg, row.counterpartRole].filter(Boolean).join(' · ');
              return (
                <li key={row.id} className="border-b border-gray-50">
                  <Link
                    className={`flex gap-3 px-3 py-3 ${active ? 'bg-primary-50' : 'hover:bg-gray-50'}`}
                    to={`/messages/t/${row.id}`}
                  >
                    <Avatar name={row.counterpartName} src={row.counterpartAvatar} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-gray-900">{row.counterpartName || 'Conversation'}</span>
                        <span className="shrink-0 text-[11px] text-gray-400">{formatListTime(row.lastMessageAt)}</span>
                      </span>
                      {meta && <span className="mt-0.5 block truncate text-xs text-gray-500">{meta}</span>}
                      <span className="mt-0.5 block truncate text-sm text-gray-600">{row.preview || statusLabel(row) || 'No messages yet'}</span>
                      {row.tourTitle && (
                        <span className="mt-1.5 inline-flex max-w-full truncate rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">{row.tourTitle}</span>
                      )}
                    </span>
                    {Number(row.unreadCount) > 0 && (
                      <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-600" aria-label={`${row.unreadCount} unread`} />
                    )}
                  </Link>
                </li>
              );
            })}
            {!loading && !visible.length && (
              <li className="px-4 py-8 text-center text-sm text-gray-500">
                {threads.length ? 'No conversations match this view.' : 'No conversations yet.'}
              </li>
            )}
          </ul>
        </aside>

        <div className={`${threadId || fromLink ? 'block' : 'hidden'} min-h-0 lg:block`}>
          {open ? (
            <ThreadView key={open.id} thread={open} onChanged={loadList} onBack={() => navigate('/messages')} />
          ) : fromLink ? (
            <div className="flex h-full items-center justify-center rounded-2xl border border-primary-100 bg-white p-8 text-center shadow-card">
              <div className="max-w-sm">
                <p className="font-semibold text-gray-900">Start a conversation?</p>
                <p className="mt-1 text-sm text-gray-600">
                  {linkDraft ? 'A message is filled in for you. You can read and change it before you send it.' : 'You can write your first message next.'}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" className="btn-primary min-h-[44px] px-4" onClick={startFromLink} disabled={starting}>
                    {starting ? 'Opening…' : 'Start conversation'}
                  </button>
                  <button type="button" className="btn-outline min-h-[44px] px-4" onClick={() => navigate('/messages')}>Cancel</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden h-full items-center justify-center rounded-2xl border border-primary-100 bg-white p-8 text-center text-gray-500 shadow-card lg:flex">
              <div>
                <p className="font-semibold text-gray-700">Select a conversation</p>
                <p className="mt-1 text-sm">Chats with guides and agencies show up here.</p>
              </div>
            </div>
          )}
        </div>

        <div className={`${threadId ? 'block' : 'hidden'} min-h-0 lg:block`}>
          <TourDetails thread={open} />
        </div>
      </div>
    </div>
  );
}
