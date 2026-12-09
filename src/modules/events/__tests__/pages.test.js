import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mockAuth = { token: null, isAuthenticated: false };

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => mockAuth
}));

jest.mock('../../../shared/config/api', () => ({
  __esModule: true,
  getEventDetail: jest.fn(),
  getEventRelated: jest.fn(() => Promise.resolve([])),
  getDestinationBundle: jest.fn(() => Promise.resolve(null)),
  getEventTours: jest.fn(() => Promise.resolve({ tours: [], guides: [] })),
  listEvents: jest.fn(),
  listThingsDestinations: jest.fn(() => Promise.resolve([{ slug: 'colombo', name: 'Colombo' }])),
  saveEventInterest: jest.fn(),
  removeEventInterest: jest.fn(),
  createBooking: jest.fn(),
  openThreadApi: jest.fn(),
  apiRequest: jest.fn(),
  addWishlist: jest.fn(),
  getWishlist: jest.fn(() => Promise.resolve([])),
  removeWishlist: jest.fn()
}));

const api = require('../../../shared/config/api');
const { CartProvider } = require('../../../shared/context/CartContext');
const CartDrawer = require('../../../shared/components/CartDrawer').default;
const EventPage = require('../pages/EventPage').default;
const EventsPage = require('../pages/EventsPage').default;
const EventMonthGrid = require('../components/EventMonthGrid').default;
const SaveEventButton = require('../components/SaveEventButton').default;
const PlanTripSheet = require('../components/PlanTripSheet').default;

function eventFixture(overrides = {}) {
  return {
    name: 'Vesak',
    slug: 'vesak',
    type: 'RELIGIOUS_FESTIVAL',
    tradition: 'BUDDHIST',
    summary: 'Lanterns and temple visits.',
    description: 'A day of light.',
    free: true,
    islandWide: false,
    venueName: 'Gangaramaya',
    venueAddress: 'Colombo',
    latitude: 6.9,
    longitude: 79.8,
    destination: { slug: 'colombo', name: 'Colombo' },
    organizerName: 'Temples',
    organizerType: 'TEMPLE',
    sources: [{ url: 'https://example.com/vesak', label: 'Organiser' }],
    occurrences: [{ id: 1, year: 2027, startDate: '2027-05-19', endDate: '2027-05-20', dateStatus: 'CONFIRMED' }],
    nextOccurrence: { startDate: '2027-05-19', dateStatus: 'CONFIRMED' },
    ...overrides
  };
}

function renderEvent(data) {
  api.getEventDetail.mockResolvedValue(data);
  return render(
    <MemoryRouter initialEntries={['/events/vesak']}>
      <CartProvider>
        <Routes>
          <Route path="/events/:slug" element={<EventPage />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
        <CartDrawer />
      </CartProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.removeItem('seaandtea_cart_v1');
  mockAuth.token = null;
  mockAuth.isAuthenticated = false;
  api.getEventRelated.mockResolvedValue([]);
  api.getEventTours.mockResolvedValue({ tours: [], guides: [] });
});

test('confirmed, expected, cancelled, free, ticketed and island-wide pages stay free of checkout language', async () => {
  const cases = [
    eventFixture(),
    eventFixture({ name: 'Expected match', slug: 'expected-match', free: null, occurrences: [{ id: 2, year: 2027, startDate: '2027-03-03', dateStatus: 'EXPECTED' }] }),
    eventFixture({ name: 'Cancelled fair', slug: 'cancelled-fair', occurrences: [{ id: 3, year: 2027, startDate: '2027-05-19', dateStatus: 'CANCELLED' }] }),
    eventFixture({ name: 'Ticketed show', slug: 'ticketed-show', free: false, priceFrom: 5000, priceCurrency: 'LKR', occurrences: [{ id: 4, year: 2027, startDate: '2027-06-01', dateStatus: 'CONFIRMED', ticketUrl: 'https://tickets.example/go' }] }),
    eventFixture({ name: 'Island vesak', slug: 'island-vesak', islandWide: true, venueName: null, latitude: null, longitude: null })
  ];
  for (const item of cases) {
    const view = renderEvent(item);
    expect(await screen.findByRole('heading', { name: item.name })).toBeInTheDocument();
    expect(screen.queryByText(/book now|buy tickets|checkout|reserve now|^pay$/i)).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toMatch(/mailto:|tel:/);
    view.unmount();
  }
  renderEvent(eventFixture());
  expect((await screen.findAllByText('Free')).length).toBeGreaterThan(0);
  expect(screen.getAllByRole('link', { name: 'Google' }).length).toBeGreaterThan(0);
});

test('an expected date does not offer a calendar file', async () => {
  renderEvent(eventFixture({
    occurrences: [{ id: 2, year: 2027, startDate: '2027-03-03', dateStatus: 'EXPECTED' }]
  }));
  expect((await screen.findAllByText(/Calendar links appear when the date is confirmed/)).length).toBeGreaterThan(0);
  expect(screen.queryByRole('link', { name: 'Google' })).not.toBeInTheDocument();
});

test('the plan sheet asks a signed-out visitor to sign in', async () => {
  renderEvent(eventFixture());
  fireEvent.click((await screen.findAllByRole('button', { name: 'Plan a trip around this event' }))[0]);
  expect(await screen.findByRole('button', { name: 'Sign in to message a guide' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sign in to message a guide' }));
  expect(await screen.findByText('Login page')).toBeInTheDocument();
});

test('the listing groups confirmed dates and writes filters into the URL', async () => {
  api.listEvents.mockResolvedValue({
    content: [
      eventFixture(),
      eventFixture({ name: 'Perahera', slug: 'perahera', typicalStartMonth: 8, nextOccurrence: { dateStatus: 'EXPECTED' }, occurrences: [] })
    ]
  });
  render(
    <MemoryRouter initialEntries={['/events?q=vesak']}>
      <EventsPage />
    </MemoryRouter>
  );
  expect(await screen.findByRole('heading', { name: 'Coming up' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Dates to be confirmed' })).toBeInTheDocument();
  expect(api.listEvents).toHaveBeenCalledWith(expect.objectContaining({ q: 'vesak' }), expect.anything());
});

test('the month grid places a confirmed event on its Colombo day', () => {
  render(
    <MemoryRouter>
      <EventMonthGrid
        month="2027-05"
        onMonth={() => {}}
        items={[{ slug: 'vesak', name: 'Vesak', type: 'RELIGIOUS_FESTIVAL', dateStatus: 'CONFIRMED', startDate: '2027-05-19', endDate: '2027-05-20' }]}
      />
    </MemoryRouter>
  );
  expect(screen.getByRole('cell', { name: /2027-05-19, 1 events/ })).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'Vesak' }).length).toBeGreaterThan(0);
});

test('saving rolls back when the request fails', async () => {
  mockAuth.token = 'token';
  api.saveEventInterest.mockRejectedValue(new Error('offline'));
  render(
    <MemoryRouter>
      <SaveEventButton slug="vesak" />
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'false');
});

test('an empty guide list points to contact', async () => {
  mockAuth.token = 'token';
  mockAuth.isAuthenticated = true;
  render(
    <MemoryRouter>
      <PlanTripSheet event={eventFixture()} occurrence={eventFixture().occurrences[0]} open onClose={() => {}} />
    </MemoryRouter>
  );
  expect(await screen.findByText(/No Sea & Tea guides offer this/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Tell us what you need' })).toHaveAttribute('href', '/contact');
});

test('a priced event adds tickets to the cart', async () => {
  renderEvent(eventFixture({
    name: 'Ticketed show',
    slug: 'ticketed-show',
    free: false,
    priceFrom: 5000,
    priceCurrency: 'LKR',
    occurrences: [{ id: 4, year: 2027, startDate: '2027-06-01', dateStatus: 'CONFIRMED', ticketUrl: 'https://tickets.example/go' }]
  }));
  expect(await screen.findByRole('heading', { name: 'Ticketed show' })).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Add to cart' })[0]);
  expect(await screen.findByRole('dialog', { name: /Cart/ })).toBeInTheDocument();
  expect(screen.getByText('Event ticket · Tue, 1 Jun 2027')).toBeInTheDocument();
});
