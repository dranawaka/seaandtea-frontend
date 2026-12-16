import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getThreadApi, listThreadsApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import DashboardShell from '../../../shared/components/dashboard/DashboardShell';
import ThreadView from '../../messages/components/ThreadView';

export default function EnquiryDetail({ fallback = null }) {
  const { id } = useParams();
  const { token } = useAuth();
  const [thread, setThread] = useState(null);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const numeric = Number(id);
    listThreadsApi(token, {})
      .then((rows) => {
        const match = (rows || []).find((row) => row.bookingId === numeric);
        if (!match) {
          setMissing(true);
          return null;
        }
        return getThreadApi(match.id, token);
      })
      .then((row) => { if (row) setThread(row); })
      .catch((err) => setError(err.message));
  }, [id, token]);

  if (missing && fallback) return fallback;
  return (
    <DashboardShell title="Enquiry">
      {(error || missing) && <p role="alert">{error || 'Enquiry not found'}</p>}
      {thread && <ThreadView thread={thread} />}
    </DashboardShell>
  );
}
