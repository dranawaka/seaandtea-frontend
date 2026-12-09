import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminAgencies from './AdminAgencies';
import { adminGetAgency, adminListAgencies } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ADMIN', firstName: 'Ada' }, isLoading: false, token: 'token' })
}));

jest.mock('../../../shared/config/api', () => ({
  adminListAgencies: jest.fn(),
  adminGetAgency: jest.fn(),
  adminApproveAgency: jest.fn(),
  adminRejectAgency: jest.fn(),
  adminRequestAgencyChanges: jest.fn(),
  adminSuspendAgency: jest.fn(),
  adminReinstateAgency: jest.fn(),
  adminReopenAgency: jest.fn(),
  adminAddAgencyNote: jest.fn(),
  adminSetAgencyCommission: jest.fn(),
  adminInviteAgency: jest.fn(),
  adminSetAgencyDocumentVerified: jest.fn(),
  adminAgencyDocumentUrl: jest.fn()
}));

const workspace = {
  summary: {
    pending: { total: 4, overdue: 1 },
    verified: { total: 32, approvedThisWeek: 3 },
    sla: { hours: 18.5, targetHours: 24 },
    expiringLicenses: { total: 2 }
  },
  counts: { PENDING: 4, VERIFIED: 32, REJECTED: 5, SUSPENDED: 2, ALL: 43 },
  regions: ['South Coast', 'Hill Country'],
  specialties: ['Tea Estates & Trekking'],
  reasons: [],
  agencies: [{
    id: 7,
    name: 'Ceylon Crest Expeditions',
    status: 'PENDING',
    region: 'Hill Country',
    sltdaNumber: 'SLTDA/TA/2026/0841',
    contactName: 'Kasun Perera',
    contactEmail: 'kasun@ceyloncrest.lk',
    complianceVerified: 2,
    complianceTotal: 3,
    guideCount: 6,
    tourCount: 4,
    rating: null,
    overdue: true,
    slaPaused: false,
    complianceOverdue: false,
    timelineLabel: 'Submitted',
    timelineAt: new Date(Date.now() - 2 * 86400000).toISOString()
  }]
};

const detail = {
  ...workspace.agencies[0],
  description: 'Boutique highland operator specializing in heritage tea factory walks.',
  documents: [],
  notes: [],
  reasons: [],
  platformCommissionBps: 1500
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminAgencies />
    </MemoryRouter>
  );
}

test('shows queue health and the pending directory', async () => {
  adminListAgencies.mockResolvedValue(workspace);
  renderPage();
  expect(await screen.findByText('Ceylon Crest Expeditions')).toBeInTheDocument();
  expect(screen.getByText('18.5h')).toBeInTheDocument();
  expect(screen.getByText('1 overdue (>48h)')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pending (4)' })).toBeInTheDocument();
  expect(screen.getByText('2/3 Verified')).toBeInTheDocument();
});

test('opens the review drawer without leaving the queue', async () => {
  adminListAgencies.mockResolvedValue(workspace);
  adminGetAgency.mockResolvedValue(detail);
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: /Review/ }));
  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  expect(await screen.findByText(/heritage tea factory walks/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Approve & Verify' })).toBeInTheDocument();
  expect(screen.getAllByText('Ceylon Crest Expeditions').length).toBeGreaterThan(1);
});

test('shows a reset when the filtered queue is empty', async () => {
  adminListAgencies.mockResolvedValue({ ...workspace, agencies: [] });
  renderPage();
  expect(await screen.findByText('Nothing in this queue')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'View verified partners' })).toBeInTheDocument();
});
