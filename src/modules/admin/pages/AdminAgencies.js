import React, { useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';
import { useAsync } from '../../../shared/hooks/useAsync';
import { adminListAgencies, adminApproveAgency, adminRejectAgency } from '../../../shared/config/api';

export default function AdminAgencies() {
  const { token } = useAuth();
  const [status, setStatus] = useState('PENDING');
  const list = useAsync((signal) => adminListAgencies(token, { status }, signal), [token, status]);
  return (
    <AdminShell title="Agencies" description="Review agency applications.">
      <div className="mb-4 flex gap-2">
        {['PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'ALL'].map((item) => (
          <button key={item} type="button" className="rounded border px-3 py-2" onClick={() => setStatus(item)}>{item}</button>
        ))}
      </div>
      <table className="w-full text-left text-sm">
        <tbody>
          {(Array.isArray(list.data) ? list.data : []).map((agency) => (
            <tr key={agency.id}>
              <td className="py-2">{agency.name}</td>
              <td>{agency.status}</td>
              <td>
                <button type="button" className="btn-primary mr-2" onClick={() => adminApproveAgency(agency.id, token).then(list.reload)}>Approve</button>
                <button type="button" className="btn-outline" onClick={() => adminRejectAgency(agency.id, 'Incomplete documents', token).then(list.reload)}>Reject</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  );
}
