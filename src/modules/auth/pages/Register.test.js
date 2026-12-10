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
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password1' } });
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
    fireEvent.click(screen.getByRole('radio', { name: 'Agency' }));
    expect(screen.getByText(/save an agency draft/i)).toBeInTheDocument();
    expect(screen.queryByText(/one-time fee/i)).not.toBeInTheDocument();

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
    expect(body.phone).toBeUndefined();
    expect(body.dateOfBirth).toBeUndefined();
    expect(body.nationality).toBeUndefined();
    expect(sessionStorage.getItem('postLoginPath')).toBeNull();
  });

  test('guide registration sends a guide account', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('radio', { name: 'Guide' }));
    expect(screen.getByText(/one-time fee/i)).toBeInTheDocument();

    fillAccount();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(global.fetch.mock.calls.some((call) => String(call[0]).includes('/auth/register'))).toBe(true));
    const registerCall = global.fetch.mock.calls.find((call) => String(call[0]).includes('/auth/register'));
    expect(JSON.parse(registerCall[1].body).userType).toBe('guide');
  });
});
