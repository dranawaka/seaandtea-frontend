import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { User, MapPin, Lock, ShieldCheck, Settings, ChevronDown, Plus, X, AlertCircle, Star, Mail, Phone, Calendar, Clock, Compass, Edit3 } from 'lucide-react';
import { buildApiUrl, API_CONFIG, logApiCall } from '../../../shared/config/api';
import { joinFullName, splitFullName } from '../../../shared/utils/personName';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { useAccount } from '../../../shared/context/AccountContext';
import ProfilePictureUpload from '../../../shared/components/ProfilePictureUpload';
import GuideCardPhotoEditor from '../../admin/components/GuideCardPhotoEditor';
import { axis, zoomAxis } from '../../events/utils/cover';
import MyTrips from '../components/MyTrips';
import GuideSetupChecklist from '../../guides/components/GuideSetupChecklist';

const NATIONALITIES = [
  ['AF', 'Afghanistan'], ['AL', 'Albania'], ['DZ', 'Algeria'], ['AS', 'American Samoa'], ['AR', 'Argentina'],
  ['AM', 'Armenia'], ['AU', 'Australia'], ['AT', 'Austria'], ['AZ', 'Azerbaijan'], ['BH', 'Bahrain'],
  ['BD', 'Bangladesh'], ['BY', 'Belarus'], ['BE', 'Belgium'], ['BZ', 'Belize'], ['BT', 'Bhutan'],
  ['BO', 'Bolivia'], ['BA', 'Bosnia and Herzegovina'], ['BR', 'Brazil'], ['BG', 'Bulgaria'], ['BI', 'Burundi'],
  ['KH', 'Cambodia'], ['CA', 'Canada'], ['CL', 'Chile'], ['CN', 'China'], ['CO', 'Colombia'],
  ['CK', 'Cook Islands'], ['CR', 'Costa Rica'], ['HR', 'Croatia'], ['CY', 'Cyprus'], ['CZ', 'Czech Republic'],
  ['DK', 'Denmark'], ['EC', 'Ecuador'], ['EG', 'Egypt'], ['SV', 'El Salvador'], ['EE', 'Estonia'],
  ['ET', 'Ethiopia'], ['FK', 'Falkland Islands'], ['FO', 'Faroe Islands'], ['FJ', 'Fiji'], ['FI', 'Finland'],
  ['FR', 'France'], ['PF', 'French Polynesia'], ['GF', 'French Guiana'], ['GE', 'Georgia'], ['DE', 'Germany'],
  ['GH', 'Ghana'], ['GR', 'Greece'], ['GL', 'Greenland'], ['GU', 'Guam'], ['GT', 'Guatemala'],
  ['GY', 'Guyana'], ['HN', 'Honduras'], ['HK', 'Hong Kong'], ['HU', 'Hungary'], ['IS', 'Iceland'],
  ['IN', 'India'], ['ID', 'Indonesia'], ['IR', 'Iran'], ['IQ', 'Iraq'], ['IE', 'Ireland'],
  ['IT', 'Italy'], ['JP', 'Japan'], ['JO', 'Jordan'], ['KZ', 'Kazakhstan'], ['KE', 'Kenya'],
  ['KI', 'Kiribati'], ['XK', 'Kosovo'], ['KW', 'Kuwait'], ['KG', 'Kyrgyzstan'], ['LA', 'Laos'],
  ['LV', 'Latvia'], ['LB', 'Lebanon'], ['LY', 'Libya'], ['LT', 'Lithuania'], ['MG', 'Madagascar'],
  ['MY', 'Malaysia'], ['MV', 'Maldives'], ['MT', 'Malta'], ['MH', 'Marshall Islands'], ['MU', 'Mauritius'],
  ['MX', 'Mexico'], ['FM', 'Micronesia'], ['MD', 'Moldova'], ['MN', 'Mongolia'], ['ME', 'Montenegro'],
  ['MA', 'Morocco'], ['MM', 'Myanmar'], ['NR', 'Nauru'], ['NP', 'Nepal'], ['NL', 'Netherlands'],
  ['NC', 'New Caledonia'], ['NZ', 'New Zealand'], ['NI', 'Nicaragua'], ['NG', 'Nigeria'], ['NU', 'Niue'],
  ['MK', 'North Macedonia'], ['MP', 'Northern Mariana Islands'], ['NO', 'Norway'], ['OM', 'Oman'], ['PK', 'Pakistan'],
  ['PW', 'Palau'], ['PA', 'Panama'], ['PG', 'Papua New Guinea'], ['PY', 'Paraguay'], ['PE', 'Peru'],
  ['PH', 'Philippines'], ['PL', 'Poland'], ['PT', 'Portugal'], ['QA', 'Qatar'], ['RO', 'Romania'],
  ['RU', 'Russia'], ['RW', 'Rwanda'], ['WS', 'Samoa'], ['SA', 'Saudi Arabia'], ['RS', 'Serbia'],
  ['SC', 'Seychelles'], ['SG', 'Singapore'], ['SK', 'Slovakia'], ['SI', 'Slovenia'], ['SB', 'Solomon Islands'],
  ['ZA', 'South Africa'], ['KR', 'South Korea'], ['ES', 'Spain'], ['LK', 'Sri Lanka'], ['SD', 'Sudan'],
  ['SR', 'Suriname'], ['SE', 'Sweden'], ['CH', 'Switzerland'], ['SY', 'Syria'], ['TW', 'Taiwan'],
  ['TJ', 'Tajikistan'], ['TZ', 'Tanzania'], ['TH', 'Thailand'], ['TK', 'Tokelau'], ['TO', 'Tonga'],
  ['TN', 'Tunisia'], ['TR', 'Turkey'], ['TM', 'Turkmenistan'], ['TV', 'Tuvalu'], ['UG', 'Uganda'],
  ['UA', 'Ukraine'], ['AE', 'United Arab Emirates'], ['GB', 'United Kingdom'], ['US', 'United States'], ['UY', 'Uruguay'],
  ['UZ', 'Uzbekistan'], ['VU', 'Vanuatu'], ['VE', 'Venezuela'], ['VN', 'Vietnam'], ['WF', 'Wallis and Futuna']
];

const GUIDE_LANGUAGES = [
  'English', 'Sinhala', 'Tamil', 'Hindi', 'Arabic', 'Chinese', 'French', 'German',
  'Italian', 'Japanese', 'Korean', 'Russian', 'Spanish', 'Dutch', 'Portuguese'
];

const LANGUAGE_FLAGS = {
  english: '🇺🇸', sinhala: '🇱🇰', sinhalese: '🇱🇰', tamil: '🇱🇰', french: '🇫🇷', german: '🇩🇪',
  spanish: '🇪🇸', hindi: '🇮🇳', japanese: '🇯🇵', chinese: '🇨🇳', arabic: '🇸🇦', portuguese: '🇵🇹',
  italian: '🇮🇹', russian: '🇷🇺', dutch: '🇳🇱', korean: '🇰🇷'
};

function flagEmoji(code) {
  if (!code || !/^[a-z]{2}$/i.test(code)) return '';
  return String.fromCodePoint(...code.toUpperCase().split('').map((char) => 127397 + char.charCodeAt(0)));
}

function formatMemberSince(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function savedLabel(date) {
  if (!date || Number.isNaN(date.getTime())) return 'Not yet';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return 'Just now';
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min ago`;
  if (seconds < 86400) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function asDateInput(value) {
  if (!value) return '';
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day] = value;
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

function yearsFromSpecialties(specialties) {
  const years = (Array.isArray(specialties) ? specialties : [])
    .map((item) => (item && typeof item === 'object' ? Number(item.yearsExperience) : NaN))
    .filter((value) => Number.isFinite(value) && value >= 0);
  return years.length ? String(Math.max(...years)) : '';
}

function languageFlag(name) {
  return LANGUAGE_FLAGS[String(name || '').trim().toLowerCase()] || '';
}

function Field({ label, hint, error, required, children, className = '' }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-ink/80">
        {label}{required ? <span className="text-red-600"> *</span> : null}
      </label>
      {children}
      {error ? <p className="mt-1.5 text-sm text-red-600">{error}</p> : null}
      {hint ? <p className="mt-1.5 text-xs text-ink/50">{hint}</p> : null}
    </div>
  );
}

const AGENCY_MODES = new Set(['AGENCY_OWNER', 'AGENCY_MANAGER', 'AGENCY_GUIDE']);

const fieldClass = (invalid) => `input-field py-2.5 ${invalid ? 'border-red-400 focus:border-red-400 focus:ring-red-200' : ''}`;
const iconField = (invalid) => `input-field py-2.5 pl-10 ${invalid ? 'border-red-400 focus:border-red-400 focus:ring-red-200' : ''}`;

function IconField({ icon: Icon, trailing, children }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-400" />
      {children}
      {trailing}
    </div>
  );
}

const UserProfile = () => {
  const features = useFeatures();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, token, login, isAuthenticated, isLoading: authLoading } = useAuth();
  const { mode } = useAccount();
  const isAgencyAccount = AGENCY_MODES.has(mode);
  const isGuideAccount = user?.role === 'GUIDE' || isAgencyAccount;
  // /guide-profile is the explicit "become a guide" page. A traveler's My Profile does not include this section.
  const showGuideProfile = Boolean(user) && user.role !== 'ADMIN' && (isGuideAccount || pathname === '/guide-profile');
  
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [savedAt, setSavedAt] = useState(null);
  const [activeSection, setActiveSection] = useState(pathname === '/guide-profile' ? 'guide' : 'personal');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [specialtyDraft, setSpecialtyDraft] = useState('');
  
  // Guide profile state. idle/loading/found/missing/error — missing is the only state that offers a new profile.
  const [guideData, setGuideData] = useState(null);
  const [guideProfileState, setGuideProfileState] = useState('idle');
  const [guideProfileError, setGuideProfileError] = useState('');
  const [verificationStatus, setVerificationStatus] = useState(null);
  
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    nationality: '',
    location: '',
    profilePictureUrl: ''
  });
  
  // Guide profile form data
  const [guideFormData, setGuideFormData] = useState({
    bio: '',
    hourlyRate: '',
    dailyRate: '',
    responseTimeHours: 24,
    isAvailable: true,
    specialties: [],
    languages: [],
    address: '',
    nationalId: '',
    licenceNumber: '',
    yearsExperience: '',
    imageFocusX: 50,
    imageFocusY: 50,
    imageFocusZoom: 100
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState({});
  const [guideErrors, setGuideErrors] = useState({});

  // Load user data on component mount
  useEffect(() => {
    if (user) {
      setFullName(joinFullName(user.firstName, user.lastName));
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        dateOfBirth: asDateInput(user.dateOfBirth),
        nationality: user.nationality || '',
        location: user.location || '',
        profilePictureUrl: user.profilePictureUrl || ''
      });
      
      if (token && showGuideProfile) {
        loadGuideProfile();
      }
    }
  }, [user, token, showGuideProfile]);

  // Redirect if not authenticated
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (!showGuideProfile) {
      setActiveSection((section) => (
        section === 'guide' || (user?.role === 'ADMIN' && section === 'trips') ? 'personal' : section
      ));
      return;
    }
    if (pathname === '/guide-profile') {
      setActiveSection('guide');
      return;
    }
  }, [pathname, showGuideProfile, user?.role]);

  const applyGuideProfile = (data) => {
    setGuideData(data);
    setGuideProfileError('');
    setGuideProfileState('found');
    setVerificationStatus(data.verificationStatus || 'PENDING');
    setGuideFormData({
      bio: data.bio || '',
      hourlyRate: data.hourlyRate || data.rate?.hourly || '',
      dailyRate: data.dailyRate || data.rate?.daily || '',
      responseTimeHours: data.responseTimeHours || data.responseTime || 24,
      isAvailable: data.isAvailable !== false,
      specialties: Array.isArray(data.specialties) ? data.specialties.map(s => typeof s === 'string' ? s : s.specialty || '').filter(Boolean) : [],
      languages: Array.isArray(data.languages) ? data.languages.map(l => typeof l === 'string' ? l : l.language || '').filter(Boolean) : [],
      address: data.address || '',
      nationalId: data.nationalId || '',
      licenceNumber: data.licenceNumber || '',
      yearsExperience: yearsFromSpecialties(data.specialties),
      imageFocusX: axis(data.imageFocusX),
      imageFocusY: axis(data.imageFocusY),
      imageFocusZoom: zoomAxis(data.imageFocusZoom)
    });
  };

  const emptyGuideForm = () => ({
    bio: '',
    hourlyRate: '',
    dailyRate: '',
    responseTimeHours: 24,
    isAvailable: true,
    specialties: ['Cultural Tours'],
    languages: ['English'],
    address: '',
    nationalId: '',
    licenceNumber: '',
    yearsExperience: '',
    imageFocusX: 50,
    imageFocusY: 50,
    imageFocusZoom: 100
  });

  // The exists endpoint already returns the full profile. A failed follow-up request must not look like "no profile".
  const loadGuideProfile = async () => {
    if (!token) return;
    setGuideProfileState('loading');
    setGuideProfileError('');
    try {
      const existsUrl = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.PROFILE_EXISTS);
      const existsResponse = await fetch(existsUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (existsResponse.status === 404) {
        setGuideData(null);
        setGuideProfileState('missing');
        setGuideFormData(emptyGuideForm());
        return;
      }

      if (!existsResponse.ok) {
        setGuideProfileState('error');
        setGuideProfileError('We could not load your guide profile. Refresh this page before creating a new one.');
        return;
      }

      const existsData = await existsResponse.json();
      if (!existsData || existsData.exists === false || !(existsData.id || existsData.guideId)) {
        setGuideData(null);
        setGuideProfileState('missing');
        setGuideFormData(emptyGuideForm());
        return;
      }
      applyGuideProfile(existsData);
    } catch (error) {
      console.error('Error loading guide profile:', error);
      setGuideProfileState('error');
      setGuideProfileError('We could not load your guide profile. Refresh this page before creating a new one.');
    }
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Guide form handling
  const handleGuideFormChange = (field, value) => {
    setGuideFormData(prev => ({ ...prev, [field]: value }));
    // Clear validation error for this field
    if (guideErrors[field]) {
      setGuideErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  // Remove item from array field
  const removeArrayItem = (field, index) => {
    setGuideFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateProfile = () => {
    const newErrors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!profileData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    }

    if (!profileData.dateOfBirth) {
      newErrors.dateOfBirth = 'Date of birth is required';
    } else {
      const age = new Date().getFullYear() - new Date(profileData.dateOfBirth).getFullYear();
      if (age < 18) {
        newErrors.dateOfBirth = 'Must be at least 18 years old';
      }
    }

    if (!profileData.nationality) {
      newErrors.nationality = 'Nationality is required';
    }

    if (!profileData.location?.trim()) {
      newErrors.location = 'Location is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};

    if (!passwordData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    if (!passwordData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain uppercase, lowercase, and number';
    }

    if (!passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validate guide profile data
  const validateGuideProfile = () => {
    const newErrors = {};

    if (!guideFormData.bio?.trim()) {
      newErrors.bio = 'Bio is required';
    } else if (guideFormData.bio.length < 50) {
      newErrors.bio = 'Bio must be at least 50 characters';
    }

    if (!guideFormData.hourlyRate) {
      newErrors.hourlyRate = 'Hourly rate is required';
    } else if (parseFloat(guideFormData.hourlyRate) <= 0) {
      newErrors.hourlyRate = 'Hourly rate must be greater than 0';
    }

    if (guideFormData.specialties.length === 0) {
      newErrors.specialties = 'At least one specialty is required';
    } else if (guideFormData.specialties.some(s => !s.trim())) {
      newErrors.specialties = 'All specialties must have values';
    }

    if (guideFormData.languages.length === 0) {
      newErrors.languages = 'At least one language is required';
    } else if (guideFormData.languages.some(l => !l.trim())) {
      newErrors.languages = 'All languages must have values';
    }

    if (!guideFormData.address?.trim()) {
      newErrors.address = 'Address is required';
    } else if (guideFormData.address.trim().length > 500) {
      newErrors.address = 'Address cannot exceed 500 characters';
    }

    const years = Number(guideFormData.yearsExperience);
    if (guideFormData.yearsExperience === '' || !Number.isInteger(years) || years < 0 || years > 50) {
      newErrors.yearsExperience = 'Enter years of experience from 0 to 50';
    }

    setGuideErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    
    setGuideErrors({});
    if (!validateProfile()) {
      setActiveSection('personal');
      return;
    }

    setIsLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const url = buildApiUrl(API_CONFIG.ENDPOINTS.USERS.UPDATE_PROFILE);
      const name = splitFullName(fullName);
      const profileUpdateData = {
        firstName: name.firstName,
        lastName: name.lastName,
        phone: profileData.phone,
        nationality: profileData.nationality,
        location: profileData.location,
        dateOfBirth: profileData.dateOfBirth || null
      };
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profileUpdateData)
      });

      // Log the API call
      logApiCall('PUT', url, null, response);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      const updatedUser = {
        ...user,
        ...profileData,
        firstName: name.firstName,
        lastName: name.lastName,
        ...data,
        location: data.location ?? profileData.location,
        dateOfBirth: asDateInput(data.dateOfBirth) || profileData.dateOfBirth
      };
      setProfileData((current) => ({
        ...current,
        firstName: updatedUser.firstName || current.firstName,
        lastName: updatedUser.lastName || current.lastName,
        phone: updatedUser.phone || current.phone,
        nationality: updatedUser.nationality || current.nationality,
        location: updatedUser.location || '',
        dateOfBirth: asDateInput(updatedUser.dateOfBirth) || current.dateOfBirth
      }));
      login(updatedUser, token);

      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setSavedAt(new Date());
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);

    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to update profile' });
    } finally {
      setIsLoading(false);
    }
  };

  // Submit guide profile
  const handleGuideProfileSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateGuideProfile()) {
      setActiveSection('guide');
      return;
    }

    try {
      setIsLoading(true);
      setMessage({ type: '', text: '' });

      // Prepare request body - aligned with backend API
      const yearsExperience = Number(guideFormData.yearsExperience);
      const requestBody = {
        bio: guideFormData.bio.trim(),
        address: guideFormData.address.trim(),
        nationalId: guideFormData.nationalId.trim(),
        licenceNumber: guideFormData.licenceNumber.trim(),
        hourlyRate: parseFloat(guideFormData.hourlyRate),
        dailyRate: guideFormData.dailyRate ? parseFloat(guideFormData.dailyRate) : null,
        responseTimeHours: parseInt(guideFormData.responseTimeHours),
        isAvailable: guideFormData.isAvailable,
        imageFocusX: axis(guideFormData.imageFocusX),
        imageFocusY: axis(guideFormData.imageFocusY),
        imageFocusZoom: zoomAxis(guideFormData.imageFocusZoom),
        specialties: guideFormData.specialties.filter(s => s.trim()).map(specialty => ({
          specialty: specialty.trim(),
          yearsExperience,
          certificationUrl: null
        })),
        // Map languages to the expected format
        languages: guideFormData.languages.filter(l => l.trim()).map(language => ({
          language: language.trim(),
          proficiencyLevel: 'FLUENT' // Default value
        }))
      };

      let url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.MY_PROFILE);
      let method = 'PUT';
      if (!(guideData && guideData.id) && user?.role === 'USER') {
        url = buildApiUrl(`${API_CONFIG.ENDPOINTS.GUIDES.CREATE}/upgrade`);
        method = 'POST';
      } else if (!(guideData && guideData.id)) {
        const existsUrl = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.PROFILE_EXISTS);
        const existsResponse = await fetch(existsUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        if (existsResponse.ok) {
          const existing = await existsResponse.json();
          if (existing?.exists === false) {
            url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.CREATE);
            method = 'POST';
          } else if (existing?.id) {
            applyGuideProfile(existing);
            url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.MY_PROFILE);
            method = 'PUT';
          } else {
            url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.CREATE);
            method = 'POST';
          }
        } else if (existsResponse.status === 404) {
          url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.CREATE);
          method = 'POST';
        } else {
          throw new Error('We could not confirm your guide profile. Refresh this page before creating a new one.');
        }
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          await loadGuideProfile();
        }
        throw new Error(data.message || 'Failed to save guide profile');
      }

      if (method === 'PUT') {
        setMessage({ type: 'success', text: 'Guide profile updated successfully!' });
      } else {
        setMessage({ type: 'success', text: 'Guide profile created. It goes live after your one-time onboarding fee is confirmed. That fee is paid directly to Sea and Tea, not on this website.' });
        if (user && user.role !== 'GUIDE' && user.role !== 'ADMIN') {
          login({ ...user, role: 'GUIDE' }, token);
        }
      }
      
      applyGuideProfile(data);
      setSavedAt(new Date());
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);

    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to save guide profile' });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    
    if (!validatePassword()) {
      return;
    }

    setIsLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const url = buildApiUrl(API_CONFIG.ENDPOINTS.USERS.CHANGE_PASSWORD);
      const passwordUpdateData = {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      };
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(passwordUpdateData)
      });

      // Log the API call
      logApiCall('PUT', url, null, response);

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Failed to change password');
      }
      // Other devices are signed out. Keep this one signed in with the new token.
      if (data.accessToken) {
        login(user, data.accessToken);
      }

      setMessage({ type: 'success', text: 'Password changed. Other devices are signed out.' });
      setSavedAt(new Date());
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);

    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to change password' });
    } finally {
      setIsLoading(false);
    }
  };

  const cancelEdit = () => {
    setErrors({});
    if (user) {
      setFullName(joinFullName(user.firstName, user.lastName));
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        dateOfBirth: asDateInput(user.dateOfBirth),
        nationality: user.nationality || '',
        location: user.location || '',
        profilePictureUrl: user.profilePictureUrl || profileData.profilePictureUrl || ''
      });
    }
  };

  const cancelGuideEdit = () => {
    setGuideErrors({});
    setSpecialtyDraft('');
    if (guideData) {
      applyGuideProfile(guideData);
    } else {
      setGuideFormData(emptyGuideForm());
    }
  };

  const cancelPasswordChange = () => {
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setErrors({});
  };

  const commitTag = (field, draft, clearDraft) => {
    const value = draft.trim();
    if (!value) return;
    setGuideFormData((prev) => {
      const existing = prev[field].filter((item) => item.trim());
      if (existing.some((item) => item.toLowerCase() === value.toLowerCase())) return prev;
      return { ...prev, [field]: [...existing, value] };
    });
    clearDraft('');
    if (guideErrors[field]) {
      setGuideErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const showSection = (id) => {
    setActiveSection(id);
  };

  // Handle profile picture update
  const handleProfilePictureUpdate = (newImageUrl) => {
    setProfileData(prev => ({
      ...prev,
      profilePictureUrl: newImageUrl
    }));

    // Update the user context with new profile picture
    const updatedUser = { ...user, profilePictureUrl: newImageUrl };
    login(updatedUser, token);
    setGuideFormData((prev) => ({ ...prev, imageFocusX: 50, imageFocusY: 50, imageFocusZoom: 100 }));
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600" />
          <p className="text-ink/60">Loading profile...</p>
        </div>
      </div>
    );
  }

  const isGuide = user.role === 'GUIDE';
  const isAdmin = user.role === 'ADMIN';
  const section = activeSection === 'guide' && !showGuideProfile ? 'personal' : activeSection;
  const memberSince = formatMemberSince(user.createdAt);
  const knownNationality = NATIONALITIES.find(([code, name]) => code === profileData.nationality || name === profileData.nationality);
  const nationalityValue = knownNationality ? knownNationality[0] : (profileData.nationality || '');
  const publicGuideId = guideData?.id || guideData?.guideId;
  const guideReady = guideProfileState === 'found' || guideProfileState === 'missing';
  const guideSetup = showGuideProfile && guideProfileState !== 'idle' && guideProfileState !== 'loading' && verificationStatus !== 'VERIFIED';
  const statusLabel = !(isGuide || pathname === '/guide-profile')
    ? 'Active'
    : guideProfileState === 'missing'
      ? 'Setup needed'
      : verificationStatus === 'VERIFIED'
        ? (guideFormData.isAvailable ? 'Verified · Available' : 'Verified · Unavailable')
        : verificationStatus === 'REJECTED'
          ? 'Not approved'
          : 'Pending · Fee due';
  const navItems = [
    { id: 'personal', label: 'Personal Information', icon: User },
    ...(showGuideProfile ? [
      { id: 'guide', label: 'Guide Profile', icon: ShieldCheck },
    ] : []),
    ...(!isAdmin ? [
      { id: 'trips', label: 'My Trips', icon: Compass },
    ] : []),
    { id: 'security', label: 'Security & Password', icon: Lock },
    { id: 'account', label: 'Account Settings', icon: Settings }
  ];
  const responseTimeLabel = guideData
    ? `${guideFormData.responseTimeHours || 24} hours`
    : 'Arranged with your guide';
  const specialtyCount = guideFormData.specialties.filter((item) => item.trim()).length;
  const languageCount = guideFormData.languages.filter((item) => item.trim()).length;
  const lastSavedText = savedLabel(savedAt || (user.updatedAt ? new Date(user.updatedAt) : null));

  return (
    <div className="min-h-screen bg-sand">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <nav className="mb-4 text-sm text-ink/50" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-primary-800">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{guideSetup ? 'Guide setup' : 'My Profile'}</span>
        </nav>
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl text-primary-900">{guideSetup ? 'Guide setup' : 'My Profile'}</h1>
            <p className="mt-1 text-sm text-ink/60">{guideSetup ? 'Complete these steps before travelers can find you.' : (isAdmin ? 'Manage your account information and preferences.' : 'Manage your account information, bookings, and preferences.')}</p>
          </div>
          <p className="text-xs text-ink/50">Last saved: {lastSavedText}</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8">
          <aside className="lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-card">
              <div className="px-6 pb-5 pt-7">
                <ProfilePictureUpload
                  variant="sidebar"
                  currentImageUrl={profileData.profilePictureUrl}
                  onImageUpdate={handleProfilePictureUpdate}
                  userId={user?.id}
                  userRole={user?.role}
                  disabled={isLoading}
                />
                <h2 className="mt-4 text-center text-lg font-semibold text-ink">
                  {joinFullName(profileData.firstName, profileData.lastName) || fullName}
                </h2>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-primary-800">
                    {user.role || 'USER'}
                  </span>
                  <span className="rounded-full border border-accent-200 bg-accent-50 px-2.5 py-0.5 text-[11px] font-semibold text-accent-700">
                    {statusLabel}
                  </span>
                </div>
                {memberSince && (
                  <p className="mt-3 text-center text-xs text-ink/50">Member since {memberSince}</p>
                )}
              </div>

              <nav className="space-y-1 border-t border-primary-100 px-3 py-3" aria-label="Profile sections">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => showSection(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${active ? 'bg-primary-50 text-primary-900' : 'text-ink/70 hover:bg-primary-50/70 hover:text-primary-900'}`}
                      aria-current={active ? 'true' : undefined}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-primary-100">
                <button
                  type="button"
                  onClick={() => setSummaryOpen((open) => !open)}
                  className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-ink/80"
                  aria-expanded={summaryOpen}
                >
                  <span className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Quick account summary
                  </span>
                  <ChevronDown className={`h-4 w-4 transition ${summaryOpen ? 'rotate-180' : ''}`} />
                </button>
                {summaryOpen && (
                  <dl className="space-y-3 px-4 pb-4 text-sm">
                    <div>
                      <dt className="text-xs text-ink/50">Email</dt>
                      <dd className="text-ink">{profileData.email || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink/50">Phone</dt>
                      <dd className="text-ink">{profileData.phone || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink/50">Location</dt>
                      <dd className="text-ink">{profileData.location || '—'}</dd>
                    </div>
                    {isGuide && guideData && (
                      <div className="flex items-center gap-1.5 text-ink/70">
                        <Star className="h-3.5 w-3.5 text-accent-500" />
                        <span>{guideData.averageRating || 0} · {guideData.totalTours || 0} tours</span>
                      </div>
                    )}
                  </dl>
                )}
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            {guideSetup && (
              <GuideSetupChecklist
                user={{ ...user, ...profileData, dateOfBirth: profileData.dateOfBirth, firstName: profileData.firstName, lastName: profileData.lastName }}
                guide={guideProfileState === 'found' ? { ...guideData, ...guideFormData, verificationStatus } : null}
                token={token}
              />
            )}
            {message.text && (
              <div className={`rounded-xl border px-4 py-3 text-sm ${message.type === 'success' ? 'border-primary-200 bg-primary-50 text-primary-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                {message.text}
              </div>
            )}
            {section === 'personal' && (
            <>
            {!isAdmin && !isGuide && pathname !== '/guide-profile' && (
            <section className="rounded-2xl border border-primary-100 bg-white p-6 shadow-card">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                  <Compass className="h-4 w-4" />
                </span>
                <h2 className="text-base font-semibold text-ink">My Trips</h2>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-800">
                <Clock className="h-4 w-4 shrink-0 text-primary-600" />
                Trips are arranged directly with your local guide.
              </div>
              <Link to="/guides" className="btn-primary mt-4 inline-flex text-sm">{features.messages ? 'Message a Guide' : 'Find a Guide'}</Link>
              {features.tours && <p className="mt-4 border-t border-primary-100 pt-4 text-sm text-ink/60">
                Need assistance?{' '}
                <Link to="/tours" className="font-medium text-primary-800 hover:text-primary-900">Browse recommended experiences</Link>
                {' '}or connect with operators.
              </p>}
            </section>
            )}
            <section id="personal" className="rounded-2xl border border-primary-100 bg-white shadow-card">
              <div className="flex items-center justify-between gap-3 border-b border-primary-100 px-6 py-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <User className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-semibold text-ink">Personal information</h2>
                </div>
                <button
                  type="button"
                  onClick={() => document.getElementById('profile-first-name')?.focus()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 px-3 py-1.5 text-sm font-medium text-primary-800 hover:bg-primary-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              </div>
              <form onSubmit={handleProfileSubmit} className="space-y-5 px-6 py-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="Full name" required error={errors.fullName} className="md:col-span-2" hint="Enter your name as it should appear. You do not need to split it.">
                    <IconField icon={User}>
                      <input
                        id="profile-first-name"
                        name="fullName"
                        autoComplete="name"
                        value={fullName}
                        onChange={(event) => {
                          setFullName(event.target.value);
                          if (errors.fullName) setErrors((current) => ({ ...current, fullName: '' }));
                        }}
                        placeholder="Your full name"
                        className={iconField(errors.fullName)}
                      />
                    </IconField>
                  </Field>
                  <Field label="Email" hint="Email cannot be changed">
                    <IconField icon={Mail} trailing={<Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />}>
                      <input type="email" value={profileData.email} disabled className={`${iconField(false)} cursor-not-allowed bg-primary-50 pr-10 text-ink/50`} />
                    </IconField>
                  </Field>
                  <Field label="Phone" required error={errors.phone}>
                    <IconField icon={Phone}>
                      <input type="tel" name="phone" value={profileData.phone} onChange={handleProfileChange} className={iconField(errors.phone)} />
                    </IconField>
                  </Field>
                  <Field label="Date of Birth" required error={errors.dateOfBirth}>
                    <IconField icon={Calendar}>
                      <input type="date" name="dateOfBirth" value={profileData.dateOfBirth ? String(profileData.dateOfBirth).slice(0, 10) : ''} onChange={handleProfileChange} className={iconField(errors.dateOfBirth)} />
                    </IconField>
                  </Field>
                  <Field label="Nationality" required error={errors.nationality}>
                    <div className="relative">
                      <select name="nationality" value={nationalityValue} onChange={handleProfileChange} className={fieldClass(errors.nationality)}>
                        <option value="">Select nationality</option>
                        {nationalityValue && !knownNationality && (
                          <option value={nationalityValue}>{profileData.nationality}</option>
                        )}
                        {NATIONALITIES.map(([code, name]) => (
                          <option key={code} value={code}>{flagEmoji(code)} {name}</option>
                        ))}
                      </select>
                    </div>
                  </Field>
                  <Field label="Location" required error={errors.location}>
                    <IconField icon={MapPin}>
                      <input name="location" value={profileData.location} onChange={handleProfileChange} placeholder="Add city, country" className={iconField(errors.location)} />
                    </IconField>
                  </Field>
                  {!isAdmin && (
                  <Field label="Response Time">
                    <IconField icon={Clock}>
                      <input readOnly value={responseTimeLabel} className={`${iconField(false)} text-ink/70`} />
                    </IconField>
                  </Field>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" disabled={isLoading} className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50">
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" onClick={cancelEdit} className="text-sm font-semibold text-ink/70 hover:text-primary-800">
                    Cancel
                  </button>
                </div>
              </form>
            </section>
            </>
            )}

            {section === 'guide' && (
              <section id="guide" className="scroll-mt-24 rounded-2xl border border-primary-100 bg-white shadow-card">
                <div className="flex flex-wrap items-center gap-2 border-b border-primary-100 px-6 py-4">
                  <ShieldCheck className="h-4 w-4 text-primary-700" />
                  <h2 className="font-display text-xl text-primary-900">Guide Profile</h2>
                  {guideProfileState === 'found' && (
                    <span className="rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
                      {verificationStatus === 'VERIFIED' ? 'Certified Guide' : 'Verification pending'}
                    </span>
                  )}
                </div>
                <div className="px-6 py-6">
                  {guideProfileState === 'error' ? (
                    <div className="py-8 text-center">
                      <AlertCircle className="mx-auto mb-3 h-10 w-10 text-accent-500" />
                      <h3 className="font-semibold text-ink">Could not load your guide profile</h3>
                      <p className="mt-2 text-sm text-ink/60">{guideProfileError}</p>
                    </div>
                  ) : !guideReady ? (
                    <div className="py-8 text-center">
                      <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-b-2 border-primary-600" />
                      <p className="text-sm text-ink/60">Loading your guide profile...</p>
                    </div>
                  ) : (
                    <form onSubmit={handleGuideProfileSubmit} className="space-y-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {guideProfileState === 'missing' ? (
                          <p className="text-sm text-ink/70">
                            This is the next step. Create your guide profile so travelers can find you after the onboarding fee is confirmed.
                          </p>
                        ) : <span />}
                        <button type="submit" disabled={isLoading} className="btn-primary shrink-0 text-sm disabled:cursor-not-allowed disabled:opacity-50">
                          {isLoading ? 'Saving...' : (guideData ? 'Update Guide Profile' : 'Create Guide Profile')}
                        </button>
                      </div>
                      {guideProfileState === 'found' && verificationStatus !== 'VERIFIED' && (
                        <p className="rounded-xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-700">
                          Your profile is listed after the one-time onboarding fee is confirmed. That fee is paid directly to Sea and Tea, not on this website.
                        </p>
                      )}
                      <div>
                        <GuideCardPhotoEditor
                          url={profileData.profilePictureUrl}
                          alt={joinFullName(profileData.firstName, profileData.lastName) || fullName}
                          name={joinFullName(profileData.firstName, profileData.lastName) || fullName}
                          badgeLabel={verificationStatus === 'VERIFIED' ? 'Certified Guide' : 'Verification pending'}
                          dailyRate={guideFormData.dailyRate}
                          hourlyRate={guideFormData.hourlyRate}
                          focusX={guideFormData.imageFocusX}
                          focusY={guideFormData.imageFocusY}
                          zoom={guideFormData.imageFocusZoom}
                          idPrefix="my-guide-image"
                          emptyLabel="Upload a photo in the sidebar to position it"
                          onChange={(imageFocusX, imageFocusY, imageFocusZoom) => {
                            setGuideFormData((prev) => ({ ...prev, imageFocusX, imageFocusY, imageFocusZoom }));
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <Field label="Address" error={guideErrors.address} className="md:col-span-2">
                          <input
                            value={guideFormData.address}
                            onChange={(e) => handleGuideFormChange('address', e.target.value)}
                            placeholder="Street, city, and district"
                            className={fieldClass(guideErrors.address)}
                          />
                        </Field>
                        <Field label="National ID" hint="Stored on your account. It is not shown on your public profile.">
                          <input
                            value={guideFormData.nationalId}
                            onChange={(e) => handleGuideFormChange('nationalId', e.target.value)}
                            placeholder="NIC or national ID"
                            className={fieldClass(false)}
                          />
                        </Field>
                        <Field label="Guide licence number" hint="Optional. Add it if you already have a tourism licence.">
                          <input
                            value={guideFormData.licenceNumber}
                            onChange={(e) => handleGuideFormChange('licenceNumber', e.target.value)}
                            placeholder="Licence number"
                            className={fieldClass(false)}
                          />
                        </Field>
                        <Field label="Years of experience" error={guideErrors.yearsExperience}>
                          <input
                            type="number"
                            min="0"
                            max="50"
                            step="1"
                            value={guideFormData.yearsExperience}
                            onChange={(e) => handleGuideFormChange('yearsExperience', e.target.value)}
                            placeholder="5"
                            className={fieldClass(guideErrors.yearsExperience)}
                          />
                        </Field>
                      </div>
                      <Field label="Bio" error={guideErrors.bio}>
                        <textarea
                          name="bio"
                          rows={4}
                          value={guideFormData.bio}
                          onChange={(e) => handleGuideFormChange('bio', e.target.value)}
                          placeholder="Tell travelers about your experience, expertise, and what makes you a great guide..."
                          className={fieldClass(guideErrors.bio)}
                        />
                        <p className="mt-1.5 text-right text-xs text-ink/45">{guideFormData.bio.length} characters · minimum 50</p>
                      </Field>
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                        <Field label="Hourly Rate" error={guideErrors.hourlyRate}>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">$</span>
                            <input type="number" min="0" step="0.01" value={guideFormData.hourlyRate} onChange={(e) => handleGuideFormChange('hourlyRate', e.target.value)} placeholder="25.00" className={`${fieldClass(guideErrors.hourlyRate)} pl-7 pr-14`} />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-ink/40">USD</span>
                          </div>
                        </Field>
                        <Field label="Daily Rate">
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">$</span>
                            <input type="number" min="0" step="0.01" value={guideFormData.dailyRate} onChange={(e) => handleGuideFormChange('dailyRate', e.target.value)} placeholder="200.00" className={`${fieldClass(false)} pl-7 pr-14`} />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-ink/40">USD</span>
                          </div>
                        </Field>
                        <Field label="Response Time" hint="Typically responds within">
                          <div className="relative">
                            <input type="number" min="1" max="168" value={guideFormData.responseTimeHours} onChange={(e) => handleGuideFormChange('responseTimeHours', e.target.value)} className={`${fieldClass(false)} pr-16`} />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink/40">hours</span>
                          </div>
                        </Field>
                      </div>

                      <div>
                        <p className="mb-2 text-sm font-medium text-ink/80">Specialties</p>
                        <div className="flex flex-wrap gap-2">
                          {guideFormData.specialties.map((specialty, index) => (
                            specialty.trim() ? (
                              <span key={`${specialty}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-sm text-primary-800">
                                {specialty}
                                <button type="button" onClick={() => removeArrayItem('specialties', index)} className="text-primary-400 hover:text-primary-800" aria-label={`Remove ${specialty}`}>
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </span>
                            ) : null
                          ))}
                          {specialtyCount < 10 && (
                            <span className="inline-flex items-center rounded-full border border-dashed border-primary-300 pl-3 pr-1">
                              <input
                                value={specialtyDraft}
                                onChange={(e) => setSpecialtyDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitTag('specialties', specialtyDraft, setSpecialtyDraft);
                                  }
                                }}
                                placeholder="+ Add Specialty"
                                className="w-32 bg-transparent py-1 text-sm text-ink placeholder:text-primary-500 focus:outline-none"
                              />
                              <button type="button" onClick={() => commitTag('specialties', specialtyDraft, setSpecialtyDraft)} className="rounded-full p-1 text-primary-700 hover:bg-primary-50" aria-label="Add specialty">
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          )}
                        </div>
                        {guideErrors.specialties && <p className="mt-1.5 text-sm text-red-600">{guideErrors.specialties}</p>}
                      </div>

                      <div>
                        <p className="mb-2 text-sm font-medium text-ink/80">Languages</p>
                        <div className="flex flex-wrap gap-2">
                          {guideFormData.languages.map((language, index) => (
                            language.trim() ? (
                              <span key={`${language}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-sm text-primary-800">
                                {languageFlag(language) && <span aria-hidden>{languageFlag(language)}</span>}
                                {language}
                                <button type="button" onClick={() => removeArrayItem('languages', index)} className="text-primary-400 hover:text-primary-800" aria-label={`Remove ${language}`}>
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </span>
                            ) : null
                          ))}
                          {languageCount < 5 && (
                            <select
                              aria-label="Add a language"
                              value=""
                              onChange={(e) => {
                                if (e.target.value) commitTag('languages', e.target.value, () => {});
                              }}
                              className="rounded-full border border-dashed border-primary-300 bg-white px-3 py-1 text-sm text-primary-800"
                            >
                              <option value="">Add a language</option>
                              {GUIDE_LANGUAGES.filter((language) => !guideFormData.languages.some((item) => item.toLowerCase() === language.toLowerCase())).map((language) => (
                                <option key={language} value={language}>{language}</option>
                              ))}
                            </select>
                          )}
                        </div>
                        {guideErrors.languages && <p className="mt-1.5 text-sm text-red-600">{guideErrors.languages}</p>}
                      </div>

                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={guideFormData.isAvailable}
                          onClick={() => handleGuideFormChange('isAvailable', !guideFormData.isAvailable)}
                          className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${guideFormData.isAvailable ? 'bg-primary-800' : 'bg-primary-200'}`}
                        >
                          <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${guideFormData.isAvailable ? 'translate-x-5' : 'translate-x-0.5'}`} />
                        </button>
                        <div>
                          <p className="text-sm font-medium text-ink">Available for new tour bookings</p>
                          <p className="text-xs text-ink/50">Show your profile in guide searches and accept traveler inquiries</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button type="submit" disabled={isLoading} className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50">
                          {isLoading ? 'Saving...' : (guideData ? 'Update Guide Profile' : 'Create Guide Profile')}
                        </button>
                        <button type="button" onClick={cancelGuideEdit} className="text-sm font-semibold text-ink/70 hover:text-primary-800">
                          Cancel
                        </button>
                        {publicGuideId && verificationStatus === 'VERIFIED' ? (
                          <Link to={`/guide/${publicGuideId}`} className="btn-outline px-5 py-2 text-sm">View Public Profile</Link>
                        ) : publicGuideId ? (
                          <Link to="/guide/verification" className="btn-outline px-5 py-2 text-sm">Profile not public yet</Link>
                        ) : (
                          <span className="btn-outline pointer-events-none px-5 py-2 text-sm opacity-50">View Public Profile</span>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              </section>
            )}

            {section === 'trips' && !isAdmin && <MyTrips />}

            {section === 'security' && (
            <section id="security" className="rounded-2xl border border-primary-100 bg-white shadow-card">
              <div className="flex items-center gap-2 border-b border-primary-100 px-6 py-4">
                <Lock className="h-4 w-4 text-primary-700" />
                <h2 className="font-display text-xl text-primary-900">Security & Password</h2>
              </div>
              <form onSubmit={handlePasswordSubmit} className="space-y-5 px-6 py-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  <Field label="Current Password" error={errors.currentPassword}>
                    <input type="password" name="currentPassword" value={passwordData.currentPassword} onChange={handlePasswordChange} autoComplete="current-password" className={fieldClass(errors.currentPassword)} />
                  </Field>
                  <Field label="New Password" error={errors.newPassword} hint="At least 8 characters, with an uppercase letter, a lowercase letter, and a number. Symbols are allowed.">
                    <input type="password" name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} autoComplete="new-password" className={fieldClass(errors.newPassword)} />
                  </Field>
                  <Field label="Confirm New Password" error={errors.confirmPassword}>
                    <input type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={handlePasswordChange} autoComplete="new-password" className={fieldClass(errors.confirmPassword)} />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" disabled={isLoading} className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50">
                    {isLoading ? 'Updating...' : 'Update Password'}
                  </button>
                  <button type="button" onClick={cancelPasswordChange} className="text-sm font-semibold text-ink/70 hover:text-primary-800">
                    Cancel
                  </button>
                </div>
              </form>
            </section>
            )}

            {section === 'account' && (
            <section id="account" className="rounded-2xl border border-primary-100 bg-white shadow-card">
              <div className="flex items-center gap-2 border-b border-primary-100 px-6 py-4">
                <Settings className="h-4 w-4 text-primary-700" />
                <h2 className="font-display text-xl text-primary-900">Account Settings</h2>
              </div>
              <dl className="grid grid-cols-1 gap-5 px-6 py-6 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-ink/50">Account type</dt>
                  <dd className="mt-1 text-sm font-medium capitalize text-ink">{String(user.role || 'User').toLowerCase()}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink/50">Email</dt>
                  <dd className="mt-1 text-sm text-ink">{profileData.email || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink/50">Member since</dt>
                  <dd className="mt-1 text-sm text-ink">{memberSince || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink/50">Status</dt>
                  <dd className="mt-1">
                    <span className="inline-flex rounded-full border border-accent-200 bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-700">{statusLabel}</span>
                  </dd>
                </div>
              </dl>
            </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
