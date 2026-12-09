import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ThingsToDoHub, { groupPlaces } from './ThingsToDoHub';

function respond(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body)
  });
}

const summary = {
  month: 12,
  inSeasonActivities: [{
    slug: 'hikkaduwa-diving',
    title: 'Scuba Diving: Hikkaduwa & Unawatuna',
    category: 'DIVING',
    destination: { slug: 'hikkaduwa', name: 'Hikkaduwa' },
    difficulty: 'ALL_LEVELS',
    seasonMonths: [11, 12, 1, 2, 3, 4],
    peakMonths: [12, 1, 2],
    inSeasonNow: true,
    fromPriceUsd: 65,
    linkedTourCount: 1
  }],
  upcomingEvents: [{
    slug: 'ravenz',
    name: 'Ravenz 2.0',
    type: 'MUSIC',
    destination: { slug: 'wennappuwa', name: 'Wennappuwa' },
    venueName: 'Wennappuwa',
    summary: 'Live acoustic and island party evening',
    nextOccurrence: { dateStatus: 'CONFIRMED', startDate: '2026-12-12' }
  }],
  featuredRestaurants: [{
    slug: 'balaji-dosai',
    name: 'Balaji Dosai',
    cuisines: ['SOUTH_INDIAN_VEG'],
    priceTier: 'BUDGET',
    destination: { slug: 'colombo', name: 'Colombo' }
  }]
};

const destinations = [
  { slug: 'mirissa', name: 'Mirissa', region: 'SOUTH_COAST' },
  { slug: 'ella', name: 'Ella', region: 'HILL_COUNTRY' },
  { slug: 'yala', name: 'Yala', region: 'WILDLIFE' },
  { slug: 'weligama', name: 'Weligama', region: 'SOUTH_COAST' }
];

function renderHub() {
  return render(
    <MemoryRouter initialEntries={['/things-to-do']}>
      <Routes>
        <Route path="/things-to-do" element={<ThingsToDoHub />} />
        <Route path="/things-to-do/activities" element={<p>Activities results</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  global.fetch = jest.fn((url) => {
    const path = String(url);
    if (path.includes('/destinations')) return respond(destinations);
    if (path.includes('/summary')) return respond(summary);
    return respond({});
  });
});

test('groupPlaces keeps the coastal, hill, and wildlife directory', () => {
  const groups = groupPlaces(destinations);
  expect(groups.map((group) => group.label)).toEqual([
    'Coastal',
    'Hill Country & Cultural',
    'Wildlife & Nature'
  ]);
  expect(groups[0].places.map((place) => place.slug)).toEqual(['mirissa', 'weligama']);
  expect(groups[1].places.map((place) => place.name)).toEqual(['Ella']);
  expect(groups[2].places.map((place) => place.name)).toEqual(['Yala']);
});

test('the hub shows the season, an event, dining, and the guide prompt', async () => {
  renderHub();
  expect(await screen.findByRole('link', { name: 'Scuba Diving: Hikkaduwa & Unawatuna' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'In Season in December' })).toBeInTheDocument();
  expect(screen.getByText(/South & west coast season/)).toBeInTheDocument();
  expect(screen.getByText('In Season Now')).toBeInTheDocument();
  expect(screen.getByText('From $65 / LKR 19,500')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ravenz 2.0' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Balaji Dosai' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Mirissa' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Browse Local Guides' })).toHaveAttribute('href', '/guides');
});

test('a category filter hides activities outside that category', async () => {
  renderHub();
  expect(await screen.findByRole('link', { name: 'Scuba Diving: Hikkaduwa & Unawatuna' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Surfing' }));
  expect(screen.queryByRole('link', { name: 'Scuba Diving: Hikkaduwa & Unawatuna' })).not.toBeInTheDocument();
  expect(screen.getByText(/No Surfing activities are in season/)).toBeInTheDocument();
});

test('search opens the activity list with the typed query', async () => {
  renderHub();
  await screen.findByRole('link', { name: 'Scuba Diving: Hikkaduwa & Unawatuna' });
  await userEvent.type(screen.getByPlaceholderText(/Search activities/), 'whale');
  await userEvent.click(screen.getByRole('button', { name: 'Search Activities' }));
  expect(await screen.findByText('Activities results')).toBeInTheDocument();
});
