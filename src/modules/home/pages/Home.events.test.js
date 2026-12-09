import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ token: null, isAuthenticated: false })
}));

jest.mock('../../../shared/config/api', () => ({
  searchTours: jest.fn(),
  listPublishedNewsApi: jest.fn(),
  getWishlist: jest.fn(),
  addWishlist: jest.fn(),
  removeWishlist: jest.fn(),
  listEvents: jest.fn()
}));

jest.mock('../components/SriLankaMap', () => () => <div>Map</div>);
jest.mock('../../../shared/components/ImageSlider', () => ({ children }) => <div>{children}</div>);
jest.mock('../../../shared/components/SearchBar', () => () => <div>Search</div>);

const api = require('../../../shared/config/api');
const Home = require('./Home').default;

function event(name, slug, status) {
  return {
    name,
    slug,
    type: 'RELIGIOUS_FESTIVAL',
    summary: `${name} summary`,
    free: true,
    destination: { slug: 'kandy', name: 'Kandy' },
    nextOccurrence: status ? { startDate: '2027-08-01', dateStatus: status } : null
  };
}

beforeEach(() => {
  api.searchTours.mockResolvedValue({ content: [] });
  api.listPublishedNewsApi.mockResolvedValue({ content: [] });
  api.getWishlist.mockResolvedValue([]);
});

test('the homepage highlights upcoming events and skips cancelled ones', async () => {
  api.listEvents.mockResolvedValue({
    content: [
      event('Cancelled fair', 'cancelled-fair', 'CANCELLED'),
      event('Esala Perahera', 'esala-perahera', 'CONFIRMED'),
      event('Vesak', 'vesak', 'CONFIRMED')
    ]
  });
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  );
  expect(await screen.findByRole('heading', { name: 'Highlighted events' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Esala Perahera' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Vesak' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Cancelled fair' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /All events/ })).toHaveAttribute('href', '/events');
});
