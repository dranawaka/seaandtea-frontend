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

const tours = Array.from({ length: 11 }, (_, index) => ({
  pageId: index + 1,
  title: `Tea tour ${index + 1}`,
  views: 11 - index,
  countries: [{ country: 'LK', views: 11 - index }],
  series: [1, 2]
}));

const card = (name) => screen.getByRole('heading', { name }).closest('div.rounded-2xl');

const readBlob = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsText(blob);
});

const mockTraffic = () => {
  getAdminGuides.mockResolvedValue([]);
  getAdminTrafficLive.mockResolvedValue({
    activeVisitors: visitors.length,
    visitors,
    countries: [
      { country: 'LK', visitors: 5 },
      { country: 'GB', visitors: 4 }
    ],
    ips: visitors.slice(0, 7).map((visitor) => ({
      ip: visitor.ip,
      visitors: 1,
      country: visitor.country,
      city: visitor.city
    }))
  });
  getAdminTrafficPages.mockResolvedValue({
    range: '7d',
    homeViews: 90,
    previousHomeViews: 80,
    homeCountries: [
      { country: 'US', views: 87 },
      { country: 'LK', views: 68 },
      { country: 'CY', views: 3 }
    ],
    articleViews: 0,
    tourViews: 66,
    previousTourViews: 50,
    guideViews: 0,
    homeSeries: [1, 2, 3, 4, 5, 6, 7],
    tourSeries: [1, 2, 3, 4, 5, 6, 7],
    tours,
    articles: [],
    guides: []
  });
};

test('traffic page pages live visitors, top countries, and performance rows', async () => {
  mockTraffic();

  render(
    <MemoryRouter initialEntries={['/admin/traffic']}>
      <AdminTraffic />
    </MemoryRouter>
  );

  expect(await screen.findByText('Visitor 1')).toBeInTheDocument();
  expect(screen.queryByText('Visitor 9')).not.toBeInTheDocument();
  expect(screen.queryByText('Tea tour 11')).not.toBeInTheDocument();
  expect(screen.getByText('87 US · 68 LK · 3 Other')).toBeInTheDocument();
  expect(screen.getByText('Top: Tea tour 1')).toBeInTheDocument();

  const live = card('Live now');
  expect(within(live).getByText('203.0.113.1')).toBeInTheDocument();
  expect(within(live).getByText('Page 1 of 2 (9 total)')).toBeInTheDocument();
  await userEvent.click(within(live).getByRole('button', { name: 'Next page' }));
  expect(within(live).getByText('Visitor 9')).toBeInTheDocument();
  expect(within(live).queryByText('Visitor 1')).not.toBeInTheDocument();

  const countries = card('Top Countries');
  expect(within(countries).getByText(/Sri Lanka|LK/)).toBeInTheDocument();
  expect(within(countries).getByText(/United States|US/)).toBeInTheDocument();
  expect(within(countries).getByText('134 views')).toBeInTheDocument();

  const performance = card('Content Performance');
  expect(within(performance).getByRole('tab', { name: 'Tours (11)' })).toHaveAttribute('aria-selected', 'true');
  expect(within(performance).getByText('Tea tour 1')).toBeInTheDocument();
  expect(within(performance).getByText('Showing 1-5 of 11 items · Page 1 of 3')).toBeInTheDocument();
  await userEvent.click(within(performance).getByRole('button', { name: 'Next page' }));
  await userEvent.click(within(performance).getByRole('button', { name: 'Next page' }));
  expect(within(performance).getByText('Tea tour 11')).toBeInTheDocument();
  expect(within(performance).queryByText('Tea tour 1')).not.toBeInTheDocument();

  await userEvent.click(within(performance).getByRole('tab', { name: 'Articles (0)' }));
  expect(within(performance).getByText('No article views in this period.')).toBeInTheDocument();
});

test('export csv generates a traffic report for the selected range', async () => {
  mockTraffic();
  let blob;
  let link;
  const createObjectURL = jest.fn((value) => {
    blob = value;
    return 'blob:traffic-report';
  });
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = jest.fn();
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function onClick() {
    link = this;
  });

  try {
    render(
      <MemoryRouter initialEntries={['/admin/traffic']}>
        <AdminTraffic />
      </MemoryRouter>
    );

    await screen.findByText('Visitor 1');
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }));

    expect(click).toHaveBeenCalled();
    expect(link.download).toBe('traffic-report-7d.csv');
    const csv = await readBlob(blob);
    expect(csv).toContain('Sea & Tea traffic report');
    expect(csv).toContain('Top countries');
    expect(csv).toContain('Tea tour 1');
    expect(csv).toContain('Home views,90,80');
    expect(csv).toMatch(/United States,US,134|LK,134/);
  } finally {
    click.mockRestore();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
});
