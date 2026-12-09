import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../shared/context/AuthContext';
import Register from './Register';

const renderRegister = () => render(
  <MemoryRouter>
    <AuthProvider>
      <Register />
    </AuthProvider>
  </MemoryRouter>
);

const fillAccount = () => {
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Ada Lovelace' } });
  fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ada@example.com' } });
  fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+94 77 123 4567' } });
  fireEvent.change(screen.getByLabelText(/date of birth/i), { target: { value: '1990-01-01' } });
  fireEvent.change(screen.getByLabelText(/^location/i), { target: { value: 'Sri Lanka' } });
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password1' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password1' } });
  fireEvent.click(screen.getByRole('checkbox'));
};

describe('Register account types', () => {
  beforeEach(() => {
    sessionStorage.clear();
    global.fetch = jest.fn((url) => {
      if (String(url).includes('/auth/providers')) {
        return Promise.resolve({ ok: true, json: async () => ({ google: false, facebook: false }) });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ accessToken: 'token', user: { id: 1, role: 'GUIDE', email: 'ada@example.com' } })
      });
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('agency registration sends an agency account and opens the agency draft', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('radio', { name: /list your agency/i }));
    expect(screen.getByText(/save an agency draft/i)).toBeInTheDocument();
    expect(screen.queryByText(/guides pay a one-time/i)).not.toBeInTheDocument();

    fillAccount();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/register'),
      expect.objectContaining({ method: 'POST' })
    ));
    const registerCall = global.fetch.mock.calls.find((call) => String(call[0]).includes('/auth/register'));
    const body = JSON.parse(registerCall[1].body);
    expect(body.userType).toBe('agency');
    expect(body.firstName).toBe('Ada');
    expect(body.lastName).toBe('Lovelace');
    expect(body.phone).toBe('+94771234567');
    expect(body.nationality).toBe('Sri Lanka');
    expect(sessionStorage.getItem('postLoginPath')).toBeNull();
  });

  test('guide registration sends a guide account', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('radio', { name: /one-time fee to join/i }));
    expect(screen.getByText(/guides pay a one-time/i)).toBeInTheDocument();

    fillAccount();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(global.fetch.mock.calls.some((call) => String(call[0]).includes('/auth/register'))).toBe(true));
    const registerCall = global.fetch.mock.calls.find((call) => String(call[0]).includes('/auth/register'));
    expect(JSON.parse(registerCall[1].body).userType).toBe('guide');
  });
});
