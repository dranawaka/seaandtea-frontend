import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MyTrips from './MyTrips';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { listBookings } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
jest.mock('../../../shared/context/FeaturesContext', () => ({ useFeatures: jest.fn() }));
jest.mock('../../../shared/config/api', () => ({ listBookings: jest.fn(), cancelBooking: jest.fn() }));

const TRIP = { id: 1, tourId: 2, tourTitle: 'Ella hike', status: 'PENDING', paymentStatus: 'PENDING', totalAmount: 10 };

const renderTrips = (features, trips = [TRIP]) => {
  useFeatures.mockReturnValue({ tours: true, messages: true, ...features });
  listBookings.mockClear();
  listBookings.mockResolvedValue(trips);
  render(<MemoryRouter><MyTrips /></MemoryRouter>);
};

test('points travellers to guides when bookings are off and they have none', async () => {
  renderTrips({ bookings: false }, []);
  expect(await screen.findByRole('link', { name: 'Message a guide' })).toHaveAttribute('href', '/guides');
});

test('keeps existing trips when bookings and tours are switched off', async () => {
  renderTrips({ bookings: false, tours: false });
  expect(await screen.findByText('Ella hike')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Ella hike' })).not.toBeInTheDocument();
});

test('says when a paid trip needs a refund', async () => {
  renderTrips({ bookings: true }, [{ ...TRIP, status: 'DECLINED', paymentStatus: 'PAID' }]);
  expect(await screen.findByText(/Paid, refund due/)).toBeInTheDocument();
});

test('lists trips without a Pay button when only bookings are on', async () => {
  renderTrips({ bookings: true, payments: false });
  expect(await screen.findByText('Ella hike')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Pay' })).not.toBeInTheDocument();
});

test('offers payment for a priced trip when payments are on', async () => {
  renderTrips({ bookings: true, payments: true });
  expect(await screen.findByRole('link', { name: 'Pay' })).toHaveAttribute('href', '/checkout/1');
});

test('shows an unpriced or declined trip without a price or actions that do not apply', async () => {
  renderTrips({ bookings: true, payments: true }, [{ ...TRIP, totalAmount: null, status: 'DECLINED' }]);
  expect(await screen.findByText(/Declined by the guide.*Price agreed with the guide/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Pay' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
});
