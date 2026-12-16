import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

jest.mock('../../../shared/config/api', () => ({
  submitContactMessage: jest.fn(),
  getSiteContact: jest.fn(() => Promise.resolve({ emails: ['info@seaandtea.com'], phones: [], address: '' }))
}));

jest.mock('../../../shared/context/FeaturesContext', () => ({
  useFeatures: () => ({ tours: false, messages: true })
}));

const { submitContactMessage, getSiteContact } = require('../../../shared/config/api');
const Contact = require('./Contact').default;

function fillForm() {
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Ada Lovelace' } });
  fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ada@example.com' } });
  fireEvent.change(screen.getByLabelText(/^subject/i), { target: { value: 'A guide for Kandy' } });
  fireEvent.change(screen.getByLabelText(/^message/i), { target: { value: 'We arrive in March.' } });
}

beforeEach(() => {
  getSiteContact.mockResolvedValue({ emails: ['info@seaandtea.com'], phones: [], address: '' });
});

test('contact details use the published email and do not promise a site refund', async () => {
  render(<Contact />);
  expect(await screen.findByRole('link', { name: 'info@seaandtea.com' })).toHaveAttribute('href', 'mailto:info@seaandtea.com');
  expect(screen.queryByText(/outlook\.com/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/\+357/)).not.toBeInTheDocument();
  expect(screen.getAllByText(/does not take payment/i).length).toBeGreaterThan(0);
  expect(screen.queryByText(/48 hours/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/full refund/i)).not.toBeInTheDocument();
});

test('a contact message is sent to the API', async () => {
  submitContactMessage.mockResolvedValue({ id: 1, emailed: true });
  render(<Contact />);
  fillForm();
  fireEvent.click(screen.getByRole('button', { name: /send message/i }));

  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent(/your message is with us/i);
  });
  expect(submitContactMessage).toHaveBeenCalledWith({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    subject: 'A guide for Kandy',
    message: 'We arrive in March.'
  });
});

test('a message containing a script is not sent', () => {
  render(<Contact />);
  fillForm();
  fireEvent.change(screen.getByLabelText(/^message/i), { target: { value: '<script>alert(1)</script>' } });
  fireEvent.click(screen.getByRole('button', { name: /send message/i }));

  expect(screen.getByRole('alert')).toHaveTextContent(/cannot include scripts/i);
  expect(submitContactMessage).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/^message/i)).toHaveValue('<script>alert(1)</script>');
});

test('a failed send stays on the form with the error', async () => {
  submitContactMessage.mockRejectedValue(new Error('We could not take your message just now. Please email info@seaandtea.com.'));
  render(<Contact />);
  fillForm();
  fireEvent.click(screen.getByRole('button', { name: /send message/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not take your message/i);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.getByLabelText(/full name/i)).toHaveValue('Ada Lovelace');
});

test('a hidden address is omitted and a published phone is shown', async () => {
  getSiteContact.mockResolvedValue({
    emails: ['desk@seaandtea.com'],
    phones: ['+94 11 200 0000'],
    address: ''
  });
  render(<Contact />);

  expect(await screen.findByRole('link', { name: '+94 11 200 0000' })).toHaveAttribute('href', 'tel:+94112000000');
  expect(screen.queryByRole('heading', { name: 'Address' })).not.toBeInTheDocument();
});

test('a published address is shown', async () => {
  getSiteContact.mockResolvedValue({
    emails: [],
    phones: [],
    address: '12 Galle Road\nColombo'
  });
  render(<Contact />);

  expect(await screen.findByText(/12 Galle Road/)).toBeInTheDocument();
  expect(screen.getByText(/Colombo/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /@/ })).not.toBeInTheDocument();
});
