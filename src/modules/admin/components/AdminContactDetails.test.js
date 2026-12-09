import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminContactDetails from './AdminContactDetails';

jest.mock('../../../shared/config/api', () => ({
  getAdminContactDetails: jest.fn(),
  saveAdminContactDetails: jest.fn()
}));

const { getAdminContactDetails, saveAdminContactDetails } = require('../../../shared/config/api');

test('an admin can hide the address without deleting it', async () => {
  getAdminContactDetails.mockResolvedValue({
    emails: [{ value: 'info@seaandtea.com', visible: true }],
    phones: [{ value: '+94 77 000 0000', visible: false }],
    address: { value: '12 Galle Road, Colombo', visible: true }
  });
  saveAdminContactDetails.mockResolvedValue({
    emails: [{ value: 'info@seaandtea.com', visible: true }],
    phones: [{ value: '+94 77 000 0000', visible: false }],
    address: { value: '12 Galle Road, Colombo', visible: false }
  });

  render(<AdminContactDetails token="admin-token" />);

  const showAddress = await screen.findByRole('checkbox', { name: 'Show address on the site' });
  expect(showAddress).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Show this phone number on the site' })).not.toBeChecked();

  fireEvent.click(showAddress);
  fireEvent.click(screen.getByRole('button', { name: 'Save contact details' }));

  await waitFor(() => {
    expect(saveAdminContactDetails).toHaveBeenCalledWith('admin-token', expect.objectContaining({
      address: { value: '12 Galle Road, Colombo', visible: false },
      phones: [{ value: '+94 77 000 0000', visible: false }]
    }));
  });
  expect(await screen.findByRole('status')).toHaveTextContent(/hidden details stay off the public site/i);
  expect(screen.getByRole('checkbox', { name: 'Show address on the site' })).not.toBeChecked();
  expect(screen.getByLabelText('Address')).toHaveValue('12 Galle Road, Colombo');
});
