import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { buildApiUrl, API_CONFIG, logApiCall } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { pathAfterLogin } from '../afterLogin';
import SocialLoginButtons from '../components/SocialLoginButtons';
import { AuthAlert, AuthField, AuthFrame, authInputClass } from '../components/AuthFrame';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
    if (apiError) {
      setApiError('');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setApiError('');

    try {
      const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.AUTH.LOGIN), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password
        }),
      });

      logApiCall('POST', buildApiUrl(API_CONFIG.ENDPOINTS.AUTH.LOGIN), { email: formData.email, password: '[HIDDEN]' }, response);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials and try again.');
      }

      const authToken = data.accessToken || data.token;

      if (authToken) {
        const signedIn = data.user || {};
        login(signedIn, authToken);
        const next = sessionStorage.getItem('postLoginPath');
        sessionStorage.removeItem('postLoginPath');
        navigate(pathAfterLogin(signedIn, next));
      } else {
        throw new Error('No authentication token received from server');
      }
    } catch (error) {
      console.error('Login error:', error);
      setApiError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFrame
      eyebrow="Welcome back"
      title="Sign in"
      subtitle="Use the email on your account."
      footer={(
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-primary-800 hover:text-accent-700">
            Create an account
          </Link>
        </>
      )}
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <AuthAlert>{apiError}</AuthAlert>

        <AuthField id="email" label="Email address" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleChange}
            className={authInputClass(errors.email)}
            placeholder="you@email.com"
          />
        </AuthField>

        <AuthField id="password" label="Password" error={errors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={formData.password}
              onChange={handleChange}
              className={`${authInputClass(errors.password)} pr-12`}
              placeholder="Your password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-primary-700"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </AuthField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full py-3 disabled:opacity-50"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <SocialLoginButtons googleOnly onError={setApiError} />
    </AuthFrame>
  );
};

export default Login;
