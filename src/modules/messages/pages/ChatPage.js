import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getThreadApi, listThreadsApi, openThreadApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { statusLabel } from '../../bookings/utils/bookingStatus';
import { INBOX_FILTERS } from '../../bookings/utils/inboxFilters';
import ThreadView from '../components/ThreadView';

export default function ChatPage() {
  const { threadId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [threads, setThreads] = useState([]);
  const [thread, setThread] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const loadList = useCallback(() => {
    listThreadsApi(token, { filter })
      .then((rows) => setThreads(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message));
  }, [token, filter]);

  useEffect(() => { loadList(); }, [loadList]);

  useEffect(() => {
    const type = params.get('providerType');
    const providerId = params.get('providerId');
    if (!type || !providerId || threadId) return undefined;
    let cancelled = false;
    openThreadApi({ providerType: type, providerId: Number(providerId) }, token)
      .then((opened) => {
        if (!cancelled && opened?.id) navigate(`/messages/t/${opened.id}`, { replace: true });
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [params, threadId, token, navigate]);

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

  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[18rem_1fr]">
      <aside>
        <h1 className="mb-3 text-2xl font-semibold text-gray-900">Messages</h1>
        <div className="mb-3 flex flex-wrap gap-2">
          {INBOX_FILTERS.map((item) => (
            <button key={item.id} type="button" className={`min-h-[44px] rounded border px-3 text-sm ${filter === item.id ? 'border-primary-700 bg-primary-50 font-semibold text-primary-900' : ''}`} onClick={() => setFilter(item.id)}>{item.label}</button>
          ))}
        </div>
        {error && <p role="alert" className="mb-2 text-sm text-red-700">{error}</p>}
        <ul className="space-y-2">
          {threads.map((row) => (
            <li key={row.id}>
              <Link className="block rounded border p-3 text-gray-900" to={`/messages/t/${row.id}`}>
                <span className="font-medium">{row.counterpartName}</span>
                {row.unreadCount > 0 && <span className="ml-2 rounded-full bg-primary-600 px-2 text-xs text-white">{row.unreadCount}</span>}
                <p className="text-sm text-gray-700">{row.preview || statusLabel(row)}</p>
              </Link>
            </li>
          ))}
          {!threads.length && <li className="text-sm text-gray-700">No conversations yet.</li>}
        </ul>
      </aside>
      {thread ? <ThreadView thread={thread} onChanged={loadList} /> : <p className="text-gray-700">Choose a conversation.</p>}
    </div>
  );
}
