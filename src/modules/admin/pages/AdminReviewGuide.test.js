import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminReviewGuide from './AdminReviewGuide';
import { getAdminGuides, getGuideForAdmin, rejectGuideApi, verifyGuideApi } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({
    user: { role: 'ADMIN', firstName: 'Ada', lastName: 'Admin' },
    isLoading: false,
    token: 'admin-token',
    logout: jest.fn()
  })
}));

jest.mock('../../../shared/config/api', () => {
  const actual = jest.requireActual('../../../shared/config/api');
  return {
    ...actual,
    getGuideForAdmin: jest.fn(),
    getAdminGuides: jest.fn(() => Promise.resolve([])),
    verifyGuideApi: jest.fn(),
    rejectGuideApi: jest.fn()
  };
});

const guide = {
  id: 7,
  userFirstName: 'Nimal',
  userLastName: 'Perera',
  userEmail: 'nimal@example.com',
  profilePictureUrl: 'https://cdn.example/nimal.jpg',
  bio: 'Tea country walks and village visits across the highlands of Sri Lanka.',
  address: 'Kandy',
  nationalId: '199012345678',
  licenceNumber: 'SLTDA-1',
  publicPhone: '+94770000000',
  hourlyRate: 25,
  dailyRate: 180,
  responseTimeHours: 12,
  isAvailable: true,
  verificationStatus: 'PENDING',
  createdAt: '2026-12-01T00:00:00Z',
  verificationDocuments: ['https://files.example/id.pdf'],
  specialties: [{ specialty: 'Tea Tours', yearsExperience: 8, certificationUrl: 'https://files.example/cert.pdf' }],
  languages: [{ language: 'English', proficiencyLevel: 'NATIVE' }]
};

beforeEach(() => {
  getAdminGuides.mockResolvedValue([]);
});

function renderReview() {
  return render(
    <MemoryRouter initialEntries={['/admin/guide/7']}>
      <Routes>
        <Route path="/admin/guide/:id" element={<AdminReviewGuide />} />
      </Routes>
    </MemoryRouter>
  );
}

test('admin can read the private guide profile before approving it', async () => {
  getGuideForAdmin.mockResolvedValue(guide);
  verifyGuideApi.mockResolvedValue({ ...guide, verificationStatus: 'VERIFIED' });

  renderReview();

  expect(await screen.findByRole('heading', { name: 'Review Nimal Perera' })).toBeInTheDocument();
  expect(screen.getByText('Tea country walks and village visits across the highlands of Sri Lanka.')).toBeInTheDocument();
  expect(screen.getByText('199012345678')).toBeInTheDocument();
  expect(screen.getByText('SLTDA-1')).toBeInTheDocument();
  expect(screen.getByText('+94770000000')).toBeInTheDocument();
  expect(screen.getByText('Tea Tours')).toBeInTheDocument();
  expect(screen.getByText(/8 years/)).toBeInTheDocument();
  expect(screen.getByText('English · Native')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'id.pdf' })).toHaveAttribute('href', 'https://files.example/id.pdf');
  expect(screen.getByRole('link', { name: 'cert.pdf' })).toHaveAttribute('href', 'https://files.example/cert.pdf');
  expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/admin/guide/7/edit');
  expect(screen.getByRole('link', { name: 'Preview public page' })).toHaveAttribute('href', '/guide/7');

  await userEvent.click(screen.getByRole('button', { name: 'Approve' }));

  await waitFor(() => expect(verifyGuideApi).toHaveBeenCalledWith('7', 'admin-token'));
  expect(await screen.findByText('Guide approved. Their public profile is now live.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
});

test('admin can reject a guide from the profile review', async () => {
  getGuideForAdmin.mockResolvedValue(guide);
  rejectGuideApi.mockResolvedValue({ ...guide, verificationStatus: 'REJECTED' });
  window.confirm = jest.fn(() => true);

  renderReview();

  await userEvent.click(await screen.findByRole('button', { name: 'Reject' }));

  await waitFor(() => expect(rejectGuideApi).toHaveBeenCalledWith('7', 'admin-token', 'Rejected during admin review'));
  expect(await screen.findByText('Guide rejected.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
});
