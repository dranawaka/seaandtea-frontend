import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminSiteSettings from './AdminSiteSettings';
import { DialogProvider } from '../../../shared/context/DialogContext';
import { FeaturesProvider } from '../../../shared/context/FeaturesContext';
import { adminListFeatures, adminUpdateFeature, getSiteFeatures } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ token: 'token', user: { role: 'ADMIN' }, isLoading: false })
}));
jest.mock('../../../shared/config/api', () => ({
  adminListFeatures: jest.fn(),
  adminUpdateFeature: jest.fn(),
  getSiteFeatures: jest.fn()
}));

const SHOP = { key: 'shop', label: 'Shop', enabled: true, active: true, blockedReason: null, updatedBy: null, updatedAt: null };
const PAYMENTS = { key: 'payments', label: 'Online payments', enabled: false, active: false, blockedReason: 'Turn on Direct bookings first', updatedBy: null, updatedAt: null };

beforeEach(() => {
  adminListFeatures.mockResolvedValue([SHOP, PAYMENTS]);
  getSiteFeatures.mockResolvedValue({ shop: true });
});

afterEach(() => {
  localStorage.clear();
  jest.restoreAllMocks();
});

const renderPage = () => render(
  <MemoryRouter>
    <FeaturesProvider>
      <DialogProvider>
        <AdminSiteSettings />
      </DialogProvider>
    </FeaturesProvider>
  </MemoryRouter>
);

test('turns a feature off after the admin confirms, then refreshes the site', async () => {
  adminUpdateFeature.mockResolvedValue([{ ...SHOP, enabled: false, active: false }, PAYMENTS]);
  renderPage();

  fireEvent.click(await screen.findByRole('switch', { name: 'Shop' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(adminUpdateFeature).not.toHaveBeenCalled();

  getSiteFeatures.mockClear();
  fireEvent.click(screen.getByRole('switch', { name: 'Shop' }));
  fireEvent.click(screen.getByRole('button', { name: 'Turn off' }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Shop' })).not.toBeChecked());
  expect(adminUpdateFeature).toHaveBeenCalledWith('shop', false, 'token');
  expect(await screen.findByText(/Shop: off/)).toBeInTheDocument();
  expect(getSiteFeatures).toHaveBeenCalled();
});

test('says why a feature cannot be turned on', async () => {
  renderPage();
  expect(await screen.findByRole('switch', { name: 'Online payments' })).toBeDisabled();
  expect(screen.getByText('Turn on Direct bookings first.')).toBeInTheDocument();
});

test('shows the reason when the settings cannot be read', async () => {
  adminListFeatures.mockRejectedValue(new Error('Site settings cannot be read. Check that database migration 025 has been applied.'));
  renderPage();
  expect(await screen.findByText(/migration 025/)).toBeInTheDocument();
});

test('switching how travelers arrange tours is one choice, and warns about payments', async () => {
  const row = (key, label, enabled) => ({ ...SHOP, key, label, enabled, active: enabled });
  adminListFeatures.mockResolvedValue([row('enquiries', 'Enquiries', false), row('bookings', 'Direct bookings', true), row('payments', 'Online payments', true)]);
  adminUpdateFeature.mockResolvedValue([row('enquiries', 'Enquiries', true), row('bookings', 'Direct bookings', false), row('payments', 'Online payments', false)]);
  renderPage();

  expect(await screen.findByRole('radio', { name: 'Direct bookings' })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: 'Enquiries' }));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Online payments will be turned off too.');
  fireEvent.click(screen.getByRole('button', { name: 'Switch' }));
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Enquiries' })).toBeChecked());
  expect(adminUpdateFeature).toHaveBeenCalledWith('enquiries', true, 'token');
});

test('choosing Off switches off whichever one is in use', async () => {
  const rows = [{ ...SHOP, key: 'enquiries', label: 'Enquiries' }, { ...SHOP, key: 'bookings', label: 'Direct bookings', enabled: false, active: false }];
  adminListFeatures.mockResolvedValue(rows);
  adminUpdateFeature.mockResolvedValue(rows.map((item) => ({ ...item, enabled: false, active: false })));
  renderPage();
  fireEvent.click(await screen.findByRole('radio', { name: 'Off' }));
  fireEvent.click(screen.getByRole('button', { name: 'Turn off' }));
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Off' })).toBeChecked());
  expect(adminUpdateFeature).toHaveBeenCalledWith('enquiries', false, 'token');
});
