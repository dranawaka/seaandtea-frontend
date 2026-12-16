import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { GuideBookingDetail } from './GuideDeskPages';
import { DialogProvider } from '../../../shared/context/DialogContext';
import { bookingActionApi, confirmBooking, getProviderBooking, getThreadApi, listThreadsApi, markBookingPaid } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
jest.mock('../../../shared/context/AccountContext', () => ({ useAccount: () => ({ mode: 'SOLO', can: () => false }) }));
let mockFeatures = { enquiries: false, bookings: true, messages: true };
jest.mock('../../../shared/context/FeaturesContext', () => ({ useFeatures: () => mockFeatures }));
jest.mock('../../../shared/config/api', () => ({
  bookingActionApi: jest.fn(), getThreadApi: jest.fn(), listThreadsApi: jest.fn(), getProviderBooking: jest.fn(), markBookingPaid: jest.fn(), confirmBooking: jest.fn()
}));

const ROW = { id: 7, tourTitle: 'Tea walk', status: 'CONFIRMED', paymentStatus: 'PENDING', totalAmount: null, currency: 'USD' };

const renderBooking = (row) => {
  getProviderBooking.mockResolvedValue(row);
  render(
    <MemoryRouter initialEntries={['/guide/bookings/7']}>
      <DialogProvider>
        <Routes><Route path="/guide/bookings/:id" element={<GuideBookingDetail />} /></Routes>
      </DialogProvider>
    </MemoryRouter>
  );
};

test('asks for the price of an unpriced booking, then confirms before marking it paid', async () => {
  renderBooking(ROW);
  const button = await screen.findByRole('button', { name: 'Mark as paid' });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Total the traveller paid/), { target: { value: '80' } });
  fireEvent.click(button);
  expect(markBookingPaid).not.toHaveBeenCalled();
  const dialog = screen.getByRole('alertdialog', { name: 'Mark this booking as paid?' });
  expect(dialog).toHaveTextContent('80');
  fireEvent.click(screen.getAllByRole('button', { name: 'Mark as paid' }).find((item) => dialog.contains(item)));
  await waitFor(() => expect(markBookingPaid).toHaveBeenCalledWith('7', 'token', '80'));
});

test('tells the guide why a booking cannot be confirmed', async () => {
  confirmBooking.mockRejectedValue(Object.assign(new Error('That date is fully booked'), { status: 409 }));
  renderBooking({ ...ROW, status: 'PENDING' });
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
  expect(await screen.findByText('That date is fully booked')).toBeInTheDocument();
});

test('a direct booking can still be marked paid while Enquiries is on', async () => {
  mockFeatures = { enquiries: true, bookings: false, messages: true };
  listThreadsApi.mockResolvedValue([]);
  renderBooking({ ...ROW, enquiry: false });
  expect(await screen.findByRole('button', { name: 'Mark as paid' })).toBeInTheDocument();
});

test('an enquiry is never offered a payment record', async () => {
  mockFeatures = { enquiries: false, bookings: true, messages: false };
  renderBooking({ ...ROW, enquiry: true });
  expect(await screen.findByRole('button', { name: 'Mark completed' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Mark as paid' })).not.toBeInTheDocument();
});

test('never opens a chat whose own number happens to match the booking', async () => {
  mockFeatures = { enquiries: true, bookings: false, messages: true };
  listThreadsApi.mockResolvedValue([{ id: 7, bookingId: 31 }]);
  renderBooking({ ...ROW, enquiry: false });
  expect(await screen.findByRole('button', { name: 'Mark as paid' })).toBeInTheDocument();
  expect(getThreadApi).not.toHaveBeenCalled();
});

test('a guide can agree a trip the traveller arranged while Messages is off', async () => {
  mockFeatures = { enquiries: false, bookings: false, messages: false };
  bookingActionApi.mockResolvedValue({});
  renderBooking({ ...ROW, enquiry: true, status: 'REPLIED', arrangedState: 'PROPOSED_BY_TRAVELLER' });
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
  await waitFor(() => expect(bookingActionApi).toHaveBeenCalledWith('7', 'confirm-arranged', {}, 'token'));
});
