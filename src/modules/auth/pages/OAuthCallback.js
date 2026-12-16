import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buildApiUrl, API_CONFIG } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { pathAfterLogin } from '../afterLogin';
import { AuthFrame } from '../components/AuthFrame';
import { OAUTH_STATE_KEY } from '../components/SocialLoginButtons';

let capturedOAuthResult = null;

const readOAuthResult = () => {
  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const params = new URLSearchParams(hash);
  const fromHash = {
    token: params.get('token'),
    error: params.get('error'),
    state: params.get('state')
  };
  if (fromHash.token || fromHash.error) {
    // Consume expectedState alongside the hash so React StrictMode double-mounts still see it.
    const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
    capturedOAuthResult = { ...fromHash, expectedState };
    window.history.replaceState(null, '', window.location.pathname);
    window.setTimeout(() => {
      capturedOAuthResult = null;
    }, 0);
    return capturedOAuthResult;
  }
  if (capturedOAuthResult) {
    return capturedOAuthResult;
  }
  return { token: null, error: null, state: null, expectedState: null };
};

const OAuthCallback = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [oauthResult] = useState(readOAuthResult);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = oauthResult.token;
    const oauthError = oauthResult.error;

    if (oauthError) {
      setError(oauthError);
      return undefined;
    }
    if (!token) {
      setError('Social sign-in did not return a session. Please try again.');
      return undefined;
    }
    if (!oauthResult.expectedState || oauthResult.state !== oauthResult.expectedState) {
      setError('This sign-in link did not start in this browser. Sign in again from this site.');
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.USERS.PROFILE), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.message || 'Could not finish sign-in.');
        }
        if (cancelled) return;
        const intent = sessionStorage.getItem('oauthAccountIntent');
        let signedIn = data;
        if ((intent === 'guide' || intent === 'agency') && signedIn.role !== 'GUIDE' && signedIn.role !== 'ADMIN') {
          const roleResponse = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.USERS.UPDATE_ROLE), {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ role: 'GUIDE' })
          });
          const roleData = await roleResponse.json().catch(() => ({}));
          if (!roleResponse.ok) {
            throw new Error(roleData.message || 'Could not finish the guide or agency account.');
          }
          signedIn = roleData;
        }
        login(signedIn, token);
        sessionStorage.removeItem('oauthAccountIntent');
        const next = sessionStorage.getItem('postLoginPath');
        sessionStorage.removeItem('postLoginPath');
        sessionStorage.removeItem('agencyIntent');
        navigate(pathAfterLogin(signedIn, next), { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not finish sign-in.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [login, navigate, oauthResult]);

  return (
    <AuthFrame eyebrow="Account" title={error ? 'Sign-in stopped' : 'Signing you in'}>
      <div className="text-center">
        {error ? (
          <>
            <p className="text-sm text-red-600">{error}</p>
            <div className="mt-6 flex justify-center gap-4 text-sm">
              <Link to="/login" className="font-semibold text-primary-800 hover:text-accent-700">Back to sign in</Link>
              <Link to="/register" className="font-semibold text-primary-800 hover:text-accent-700">Create an account</Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-primary-800" />
            <p className="mt-4 text-sm text-ink/70">One moment.</p>
          </>
        )}
      </div>
    </AuthFrame>
  );
};

export default OAuthCallback;
