import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TripDetail from './TripDetail';
import { bookingActionApi, getThreadApi, listBookings } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
jest.mock('../../../shared/context/FeaturesContext', () => ({ useFeatures: () => ({ messages: false }) }));
jest.mock('../../messages/components/ThreadView', () => () => null);
jest.mock('../../../shared/config/api', () => ({ bookingActionApi: jest.fn(), getThreadApi: jest.fn(), listBookings: jest.fn() }));

test('a traveller can confirm an arranged trip while Messages is off', async () => {
  const trip = { id: 5, reference: 'SAT-1', threadId: 9, tourTitle: 'Tea walk', status: 'CONFIRMED', arrangedState: 'PROPOSED_BY_PROVIDER' };
  listBookings.mockResolvedValueOnce([trip]).mockResolvedValue([{ ...trip, arrangedState: 'CONFIRMED_BY_BOTH' }]);
  bookingActionApi.mockResolvedValue({});
  render(
    <MemoryRouter initialEntries={['/trips/SAT-1']}>
      <Routes><Route path="/trips/:reference" element={<TripDetail />} /></Routes>
    </MemoryRouter>
  );
  fireEvent.click(await screen.findByRole('button', { name: "Yes, that's right" }));
  await waitFor(() => expect(screen.queryByRole('button', { name: "Yes, that's right" })).not.toBeInTheDocument());
  expect(bookingActionApi).toHaveBeenCalledWith(5, 'confirm-arranged', undefined, 'token');
  expect(getThreadApi).not.toHaveBeenCalled();
});
