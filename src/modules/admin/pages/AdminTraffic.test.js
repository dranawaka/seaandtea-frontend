import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AdminTraffic from './AdminTraffic';
import { getAdminGuides, getAdminTrafficLive, getAdminTrafficPages } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ADMIN', firstName: 'Nimal' }, isLoading: false, token: 'token' })
}));

jest.mock('../../../shared/config/api', () => ({
  getAdminTrafficLive: jest.fn(),
  getAdminTrafficPages: jest.fn(),
  getAdminGuides: jest.fn()
}));

const visitors = Array.from({ length: 9 }, (_, index) => ({
  path: `/tour/${index + 1}`,
  pageType: 'TOUR',
  pageId: index + 1,
  title: `Visitor ${index + 1}`,
  country: index % 2 === 0 ? 'LK' : 'GB',
  city: index % 2 === 0 ? 'Colombo' : 'London',
  ip: `203.0.113.${index + 1}`,
  lastSeen: new Date().toISOString()
}));

const ips = visitors.slice(0, 7).map((visitor) => ({
  ip: visitor.ip,
  visitors: 1,
  country: visitor.country,
  city: visitor.city
}));

const tours = Array.from({ length: 11 }, (_, index) => ({
  pageId: index + 1,
  title: `Tea tour ${index + 1}`,
  views: 11 - index,
  countries: [{ country: 'LK', views: 11 - index }],
  series: [1, 2]
}));

const card = (name) => screen.getByRole('heading', { name }).closest('div.rounded-2xl');

test('traffic page pages live visitors, IP addresses, and performance rows', async () => {
  getAdminGuides.mockResolvedValue([]);
  getAdminTrafficLive.mockResolvedValue({
    activeVisitors: visitors.length,
    visitors,
    countries: [
      { country: 'LK', visitors: 5 },
      { country: 'GB', visitors: 4 }
    ],
    ips
  });
  getAdminTrafficPages.mockResolvedValue({
    range: '7d',
    homeViews: 3,
    articleViews: 0,
    tourViews: 20,
    guideViews: 0,
    tours,
    articles: [],
    guides: []
  });

  render(
    <MemoryRouter initialEntries={['/admin/traffic']}>
      <AdminTraffic />
    </MemoryRouter>
  );

  expect(await screen.findByText('Visitor 1')).toBeInTheDocument();
  expect(screen.queryByText('Visitor 9')).not.toBeInTheDocument();
  expect(screen.queryByText('Tea tour 11')).not.toBeInTheDocument();

  const live = card('Live now');
  expect(within(live).getByText('203.0.113.1')).toBeInTheDocument();
  expect(within(live).getByText('Page 1 of 2 (9 total)')).toBeInTheDocument();
  await userEvent.click(within(live).getByRole('button', { name: 'Next page' }));
  expect(within(live).getByText('Visitor 9')).toBeInTheDocument();
  expect(within(live).queryByText('Visitor 1')).not.toBeInTheDocument();

  const addresses = card('IP addresses');
  expect(within(addresses).getByText('203.0.113.1')).toBeInTheDocument();
  expect(within(addresses).queryByText('203.0.113.7')).not.toBeInTheDocument();
  expect(within(addresses).getByText('Page 1 of 2 (7 total)')).toBeInTheDocument();
  await userEvent.click(within(addresses).getByRole('button', { name: 'Next page' }));
  expect(within(addresses).getByText('203.0.113.7')).toBeInTheDocument();
  expect(within(addresses).queryByText('203.0.113.1')).not.toBeInTheDocument();

  const performance = card('Tours Performance');
  expect(within(performance).getByText('Tea tour 1')).toBeInTheDocument();
  await userEvent.click(within(performance).getByRole('button', { name: 'Next page' }));
  expect(within(performance).getByText('Tea tour 11')).toBeInTheDocument();
  expect(within(performance).queryByText('Tea tour 1')).not.toBeInTheDocument();
});
