import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { buildApiUrl, API_CONFIG, logApiCall } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { pathAfterLogin } from '../afterLogin';
import { splitFullName } from '../../../shared/utils/personName';
import SocialLoginButtons from '../components/SocialLoginButtons';
import { AuthAlert, AuthField, AuthFrame, authInputClass } from '../components/AuthFrame';

const ROLES = [
  { id: 'traveler', label: 'Traveler' },
  { id: 'guide', label: 'Guide' },
  { id: 'agency', label: 'Agency' }
];

const ROLE_NOTES = {
  traveler: 'Free to join. Message a guide, and pay the guide for the trip.',
  guide: 'A one-time fee is arranged with Sea & Tea before your profile is listed.',
  agency: 'Save an agency draft, then submit it for review.'
};

const accountTypeFromSearch = () => {
  const params = new URLSearchParams(window.location.search);
  const type = (params.get('type') || '').toLowerCase();
  if (params.get('agency') === '1' || type === 'agency') return 'agency';
  if (type === 'guide') return 'guide';
  return 'traveler';
};

const Register = () => {
  const features = useFeatures();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    userType: accountTypeFromSearch()
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [agencyIntent, setAgencyIntent] = useState(() => accountTypeFromSearch() === 'agency');
  const roles = features.agencies ? ROLES : ROLES.filter((role) => role.id !== 'agency');
  const chosenType = agencyIntent ? 'agency' : formData.userType;
  const accountType = roles.some((role) => role.id === chosenType) ? chosenType : 'traveler';
  const roleNote = accountType === 'traveler' && !features.messages
    ? 'Free to join. You pay the guide for the trip.'
    : ROLE_NOTES[accountType];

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

  const selectRole = (role) => {
    if (role === 'agency') {
      setAgencyIntent(true);
      setFormData((current) => ({ ...current, userType: 'agency' }));
      return;
    }
    setAgencyIntent(false);
    sessionStorage.removeItem('agencyIntent');
    setFormData((current) => ({ ...current, userType: role }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Enter your full name';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Use an uppercase letter, a lowercase letter, and a number';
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
      const name = splitFullName(formData.fullName);
      const registrationData = {
        email: formData.email,
        password: formData.password,
        firstName: name.firstName,
        lastName: name.lastName,
        userType: accountType
      };

      const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.AUTH.REGISTER), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });

      logApiCall('POST', buildApiUrl(API_CONFIG.ENDPOINTS.AUTH.REGISTER), null, response);

      const data = await response.json();

      if (!response.ok) {
        const detailText = data.details && typeof data.details === 'object'
          ? Object.values(data.details).filter((item) => typeof item === 'string' && item).join(' ')
          : '';
        throw new Error(detailText || data.message || 'Registration failed. Please try again.');
      }

      const authToken = data.accessToken || data.token;
      let signedIn = data.user || {};
      if (authToken && (accountType === 'guide' || accountType === 'agency') && signedIn.role !== 'GUIDE' && signedIn.role !== 'ADMIN') {
        const roleResponse = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.USERS.UPDATE_ROLE), {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ role: 'GUIDE' })
        });
        const roleData = await roleResponse.json().catch(() => ({}));
        if (!roleResponse.ok) {
          throw new Error(roleData.message || 'The account was created, but it could not be marked as a guide or agency.');
        }
        signedIn = roleData;
      }
      const invite = new URLSearchParams(window.location.search).get('invite');
      const next = invite
        ? `/invite/${invite}`
        : accountType === 'agency'
          ? '/agency/new'
          : accountType === 'guide'
            ? '/guide-profile'
            : '/';
      if (authToken) {
        login(signedIn, authToken);
        sessionStorage.removeItem('accountIntent');
        sessionStorage.removeItem('agencyIntent');
        sessionStorage.removeItem('postLoginPath');
        navigate(pathAfterLogin(signedIn, next));
      } else {
        navigate('/login');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setApiError(error.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFrame
      eyebrow="Join"
      title="Create an account"
      subtitle="A name, an email, and a password."
      footer={(
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-800 hover:text-accent-700">
            Sign in
          </Link>
        </>
      )}
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <AuthAlert>{apiError}</AuthAlert>

        <fieldset>
          <legend className="text-sm font-medium text-ink">I am a</legend>
          <div className={`mt-2 grid ${roles.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1 rounded-full bg-sand p-1`}>
            {roles.map((role) => {
              const selected = accountType === role.id;
              return (
                <label key={role.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="userType"
                    value={role.id}
                    checked={selected}
                    onChange={() => selectRole(role.id)}
                    className="sr-only"
                  />
                  <span className={`flex h-10 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-primary-800 text-white dark:bg-accent-500 dark:text-primary-900'
                      : 'text-primary-800 hover:bg-white'
                  }`}>
                    {role.label}
                  </span>
                </label>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-ink/70">{roleNote}</p>
        </fieldset>

        <AuthField id="fullName" label="Full name" error={errors.fullName}>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={formData.fullName}
            onChange={handleChange}
            className={authInputClass(errors.fullName)}
            placeholder="Your name"
          />
        </AuthField>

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
              autoComplete="new-password"
              required
              value={formData.password}
              onChange={handleChange}
              className={`${authInputClass(errors.password)} pr-12`}
              placeholder="8+ characters"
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

        <div className="flex items-start gap-3">
          <input
            id="terms"
            name="terms"
            type="checkbox"
            required
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-800 focus:ring-primary-500"
          />
          <label htmlFor="terms" className="text-sm text-ink/80">
            I agree to the{' '}
            <Link to="/terms" className="font-semibold text-primary-800 hover:text-accent-700">Terms of Service</Link>
            {' '}and the{' '}
            <Link to="/privacy" className="font-semibold text-primary-800 hover:text-accent-700">Privacy Policy</Link>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full py-3 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <SocialLoginButtons googleOnly accountType={accountType} onError={setApiError} />
    </AuthFrame>
  );
};

export default Register;
