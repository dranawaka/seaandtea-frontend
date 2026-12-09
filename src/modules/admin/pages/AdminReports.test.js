import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AdminReports from './AdminReports';
import {
  escalateEnquiryDeskApi,
  getAdminGuides,
  getAdminReportApi,
  listAdminReportsApi,
  loadReportThreadApi,
  resolveEnquiryDeskApi
} from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ADMIN', firstName: 'Ada' }, isLoading: false, token: 'token' })
}));

jest.mock('../../../shared/config/api', () => ({
  getAdminGuides: jest.fn(),
  listAdminReportsApi: jest.fn(),
  getAdminReportApi: jest.fn(),
  loadReportThreadApi: jest.fn(),
  escalateEnquiryDeskApi: jest.fn(),
  resolveEnquiryDeskApi: jest.fn()
}));

const reports = [
  {
    id: 9,
    type: 'HARASSMENT',
    status: 'OPEN',
    conversationId: 44,
    bookingId: 12,
    description: 'The guide kept asking for payment off the site.',
    reporterName: 'Mina Costa',
    createdAt: new Date().toISOString(),
    excerpts: 1
  },
  {
    id: 4,
    type: 'SPAM',
    status: 'RESOLVED',
    description: 'Repeated sales messages.',
    reporterName: 'Jon Hale',
    createdAt: new Date().toISOString(),
    resolutionNote: 'Warned the sender.'
  }
];

const renderPage = (path = '/admin/reports') => render(
  <MemoryRouter initialEntries={[path]}>
    <AdminReports />
  </MemoryRouter>
);

test('admin reports lists open reports and opens the conversation', async () => {
  getAdminGuides.mockResolvedValue([]);
  listAdminReportsApi.mockResolvedValue(reports);
  getAdminReportApi.mockResolvedValue({
    ...reports[0],
    excerpts: [{ messageId: 3, body: 'Send the fee to this account.' }]
  });
  loadReportThreadApi.mockResolvedValue([
    { id: 3, senderId: 8, body: 'Send the fee to this account.', kind: 'USER', createdAt: new Date().toISOString() }
  ]);

  renderPage();

  expect(await screen.findByRole('heading', { name: 'Reports' })).toBeInTheDocument();
  expect((await screen.findAllByText('The guide kept asking for payment off the site.')).length).toBeGreaterThan(0);
  expect(screen.queryByText('Repeated sales messages.')).not.toBeInTheDocument();
  expect(await screen.findByText('Send the fee to this account.')).toBeInTheDocument();

  const openButton = screen.getByRole('button', { name: 'Open conversation' });
  expect(openButton).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Reason to open the conversation'), 'Need the payment request in context');
  expect(openButton).toBeEnabled();
  await userEvent.click(openButton);
  await waitFor(() => expect(loadReportThreadApi).toHaveBeenCalledWith(9, 'Need the payment request in context', 'token'));
  expect(await screen.findByText(/moderation notice/i)).toBeInTheDocument();
});

test('resolving a report moves it out of the open queue', async () => {
  getAdminGuides.mockResolvedValue([]);
  listAdminReportsApi.mockResolvedValue(reports);
  getAdminReportApi.mockResolvedValue({ ...reports[0], excerpts: [] });
  resolveEnquiryDeskApi.mockResolvedValue({ ok: true });

  renderPage('/admin/reports?status=OPEN');
  expect((await screen.findAllByText('The guide kept asking for payment off the site.')).length).toBeGreaterThan(0);
  const resolveButton = await screen.findByRole('button', { name: 'Resolve' });
  await waitFor(() => expect(resolveButton).toBeEnabled());
  await userEvent.click(resolveButton);
  await waitFor(() => expect(resolveEnquiryDeskApi).toHaveBeenCalledWith('report', 9, '', 'token'));
  await waitFor(() => expect(screen.queryAllByText('The guide kept asking for payment off the site.')).toHaveLength(0));
  expect(escalateEnquiryDeskApi).not.toHaveBeenCalled();
});
