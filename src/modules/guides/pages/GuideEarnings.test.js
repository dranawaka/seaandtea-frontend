import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideEarnings } from './GuideDeskPages';
import { AuthProvider } from '../../../shared/context/AuthContext';
import { AccountProvider } from '../../../shared/context/AccountContext';

jest.mock('../../../shared/config/api', () => ({
  getGuideEarnings: jest.fn(() => Promise.resolve({ currency: 'USD', bookedValue: 10, yourShare: 10, rows: [] })),
  getAccountContext: jest.fn(() => Promise.resolve({ mode: 'SOLO', permissions: ['guide.earnings'], role: 'GUIDE' }))
}));

test('earnings page says the figures are records', async () => {
  localStorage.setItem('authToken', 'header.payload.sig');
  localStorage.setItem('user', JSON.stringify({ role: 'GUIDE', firstName: 'Nimal' }));
  render(
    <MemoryRouter>
      <AuthProvider>
        <AccountProvider>
          <GuideEarnings />
        </AccountProvider>
      </AuthProvider>
    </MemoryRouter>
  );
  expect(await screen.findByText(/records of bookings made through Sea & Tea/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText(/paid out|balance|withdraw/i)).not.toBeInTheDocument());
});
