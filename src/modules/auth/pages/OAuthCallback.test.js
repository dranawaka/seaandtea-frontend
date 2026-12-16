import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OAuthCallback from './OAuthCallback';
import { OAUTH_STATE_KEY } from '../components/SocialLoginButtons';

const mockLogin = jest.fn();
jest.mock('../../../shared/context/AuthContext', () => ({ useAuth: () => ({ login: mockLogin }) }));

const arriveWith = (hash) => {
  window.history.replaceState(null, '', `/auth/callback#${hash}`);
  return render(
    <React.StrictMode>
      <MemoryRouter><OAuthCallback /></MemoryRouter>
    </React.StrictMode>
  );
};

beforeEach(() => {
  mockLogin.mockReset();
  sessionStorage.clear();
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ id: 1, role: 'USER' }) }));
});

test('refuses a token that did not come back with the state this browser started with', async () => {
  arriveWith('token=someone-elses-token&state=aaaaaaaaaaaaaaaaaaaa');
  expect(await screen.findByText(/did not start in this browser/i)).toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
  expect(mockLogin).not.toHaveBeenCalled();
});

test('signs in when the state matches', async () => {
  sessionStorage.setItem(OAUTH_STATE_KEY, 'bbbbbbbbbbbbbbbbbbbb');
  arriveWith('token=my-token&state=bbbbbbbbbbbbbbbbbbbb');
  await waitFor(() => expect(mockLogin).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), 'my-token'));
  expect(sessionStorage.getItem(OAUTH_STATE_KEY)).toBeNull();
});
