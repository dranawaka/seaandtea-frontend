import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../../../shared/config/features', () => ({
  FEATURE_ENQUIRIES_ENABLED: false,
  FEATURE_EVENTS_ENABLED: true,
  FEATURE_SITE_PAYMENTS: false
}));

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ token: 'token', isAuthenticated: true })
}));

jest.mock('../../../shared/config/api', () => ({
  __esModule: true,
  getEventTours: jest.fn(() => Promise.resolve({ tours: [], guides: [] })),
  createBooking: jest.fn(),
  openThreadApi: jest.fn(),
  apiRequest: jest.fn()
}));

const PlanTripSheet = require('../components/PlanTripSheet').default;

test('plan a trip links to guides when enquiries are off', async () => {
  render(
    <MemoryRouter>
      <PlanTripSheet
        event={{ name: 'Vesak', slug: 'vesak', destination: { name: 'Colombo' } }}
        occurrence={{ id: 1, startDate: '2027-05-19', dateStatus: 'CONFIRMED' }}
        open
        onClose={() => {}}
      />
    </MemoryRouter>
  );
  const link = await screen.findByRole('link', { name: 'Message a guide' });
  expect(link.getAttribute('href')).toContain('/guides?destination=Colombo');
});
