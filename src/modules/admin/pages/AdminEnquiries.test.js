import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AdminEnquiries from './AdminEnquiries';
import { getEnquiryCaseApi, getEnquiryDeskApi } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ADMIN', id: 402 }, isLoading: false, token: 'token' })
}));

jest.mock('../../../shared/config/api', () => ({
  getEnquiryDeskApi: jest.fn(),
  getEnquiryCaseApi: jest.fn(),
  revealEnquiryContactApi: jest.fn(),
  replyEnquiryDeskApi: jest.fn(),
  escalateEnquiryDeskApi: jest.fn(),
  resolveEnquiryDeskApi: jest.fn(),
  markEnquirySpamApi: jest.fn()
}));

const desk = {
  kpis: {
    openEnquiries: 2,
    slaBreaches: 1,
    activeDisputes: 1,
    highPriority: 1,
    contactRevealsToday: 0,
    avgFirstResponseMinutes: 18,
    avgFirstResponseDeltaMinutes: -4
  },
  cases: [
    {
      key: 'enquiry-1',
      kind: 'enquiry',
      id: 1,
      reference: 'ST-8482',
      category: 'DISPUTE',
      title: 'Ella Rock Sunrise Trek',
      parties: 'Traveler: Sarah Jenkins · Guide: Kamil Perera',
      travelerName: 'Sarah Jenkins',
      operatorRole: 'Guide',
      operatorName: 'Kamil Perera',
      place: 'Ella',
      summary: 'Guide did not arrive at the pickup point.',
      tourDate: '2026-12-08',
      activityAt: new Date().toISOString(),
      priority: 'HIGH',
      workflow: 'AWAITING_ADMIN',
      resolved: false,
      slaBreach: true
    },
    {
      key: 'enquiry-2',
      kind: 'enquiry',
      id: 2,
      reference: 'ST-8511',
      category: 'CUSTOM_TOUR',
      title: 'Mirissa Blue Whale Safari',
      parties: 'Traveler: David Thorne',
      travelerName: 'David Thorne',
      summary: 'Looking to customize a southern coast itinerary.',
      activityAt: new Date().toISOString(),
      priority: 'NORMAL',
      workflow: 'OPEN',
      resolved: false,
      slaBreach: false
    }
  ]
};

test('admin enquiries desk shows the queue and opens the selected thread', async () => {
  getEnquiryDeskApi.mockResolvedValue(desk);
  getEnquiryCaseApi.mockResolvedValue({
    timeline: [{ id: 'm-1', role: 'TRAVELER', author: 'Sarah Jenkins', body: 'The guide did not arrive.', at: new Date().toISOString() }],
    reveal: { adminId: null, at: null }
  });

  render(
    <MemoryRouter>
      <AdminEnquiries />
    </MemoryRouter>
  );

  expect(await screen.findByRole('heading', { name: 'Enquiries & Reports' })).toBeInTheDocument();
  expect(await screen.findByText('1 awaiting response > 2h')).toBeInTheDocument();
  expect(screen.getByText('Open Enquiries')).toBeInTheDocument();
  expect(screen.getAllByText('Ella Rock Sunrise Trek').length).toBeGreaterThan(0);
  expect(await screen.findByText('The guide did not arrive.')).toBeInTheDocument();
  expect(screen.getByText('Current: OFF (Hidden)')).toBeInTheDocument();
  const revealButton = screen.getByRole('button', { name: 'Toggle Reveal' });
  expect(revealButton).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Reason to open a thread / reveal contact'), 'Traveler asked us to call the guide');
  expect(revealButton).toBeEnabled();

  await userEvent.click(screen.getByRole('tab', { name: 'Traveler Enquiries (1)' }));
  expect(screen.getAllByText('Mirissa Blue Whale Safari').length).toBeGreaterThan(0);
  await waitFor(() => expect(screen.queryByText('Ella Rock Sunrise Trek')).not.toBeInTheDocument());
});
