import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getThreadApi, listThreadsApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import DashboardShell from '../../../shared/components/dashboard/DashboardShell';
import ThreadView from '../../messages/components/ThreadView';

export default function EnquiryDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [thread, setThread] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const numeric = Number(id);
    listThreadsApi(token, {})
      .then((rows) => {
        const match = (rows || []).find((row) => row.bookingId === numeric || row.id === numeric);
        if (!match) {
          setError('Enquiry not found');
          return null;
        }
        return getThreadApi(match.id, token);
      })
      .then((row) => { if (row) setThread(row); })
      .catch((err) => setError(err.message));
  }, [id, token]);

  return (
    <DashboardShell title="Enquiry">
      {error && <p role="alert">{error}</p>}
      {thread && <ThreadView thread={thread} />}
    </DashboardShell>
  );
}
