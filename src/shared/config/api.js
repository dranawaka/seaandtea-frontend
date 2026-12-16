import {
  clearCatalogCache,
  isCatalogRead,
  isCatalogWrite,
  readCatalogCacheState,
  writeCatalogCache
} from './readCache';

// API Configuration
// Swagger UI: http://localhost:8080/api/v1/swagger-ui/index.html
const localBaseUrl = 'http://localhost:8080/api/v1';
const remoteBaseUrl = 'https://api.seaandtea.com/api/v1';
const runningOnLocalhost = typeof window !== 'undefined'
  && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const defaultBaseUrl = runningOnLocalhost || process.env.NODE_ENV === 'development'
  ? localBaseUrl
  : remoteBaseUrl;
export const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_BASE_URL || defaultBaseUrl,
  TIMEOUT: 10000, // 10 seconds
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      PROVIDERS: '/auth/providers',
      OAUTH: '/auth/oauth/:provider',
      REFRESH: '/auth/refresh',
      LOGOUT: '/auth/logout'
    },
    USERS: {
      PROFILE: '/users/profile',
      UPDATE_ROLE: '/users/role',
      UPDATE_PROFILE: '/users/profile',
      CHANGE_PASSWORD: '/users/password',
      UPLOAD_PROFILE_PICTURE: '/upload/profile-picture'
    },
    GUIDES: {
      LIST: '/guides',
      DETAIL: '/guides/:id',
      MANAGE: '/guides/:id/manage',
      PICTURE: '/guides/:id/picture',
      CREATE: '/guides',
      UPDATE: '/guides/:id',
      DELETE: '/guides/:id',
      // Guide-specific endpoints that actually exist
      PROFILE_EXISTS: '/guides/my-profile/exists', // Check if profile exists
      MY_PROFILE: '/guides/my-profile', // Get current user's guide profile
      DASHBOARD: '/guides/dashboard',
      VERIFICATION: '/guides/verification',
      AVAILABILITY: '/guides/availability',
      SPECIALTIES: '/guides/specialties',
      LANGUAGES: '/guides/languages',
      CERTIFICATIONS: '/guides/certifications',
      UPLOAD_PROFILE_PICTURE: '/upload/profile-picture',
      // New endpoint for getting guides by verification status
      BY_VERIFICATION_STATUS: '/guides?verificationStatus=:status',
      VERIFIED_PAGINATED: '/guides/verified/paginated?page=:page&size=:size'
    },
    ADMIN: {
      USERS: '/admin/users',
      USER_BY_ID: '/admin/users/:id',
      USER_ADMIN: '/admin/users/:id/admin',
      USER_BAN: '/admin/users/:id/ban',
      USER_UNBAN: '/admin/users/:id/unban',
      USER_REMOVE: '/admin/users/:id',
      USER_RESET_VERIFICATION: '/admin/users/:id/verification/reset',
      USER_RESET_REVIEWS: '/admin/users/:id/verification/reset',
      STATISTICS: '/admin/statistics',
      BOOKINGS: '/admin/bookings',
      UNVERIFIED_GUIDES: '/guides?verificationStatus=PENDING',
      VERIFY_GUIDE: '/guides/:id/verify',
      REJECT_GUIDE: '/guides/:id/reject'
    },
    BOOKINGS: {
      LIST: '/bookings',
      DETAIL: '/bookings/:id',
      CREATE: '/bookings',
      UPDATE: '/bookings/:id',
      CANCEL: '/bookings/:id/cancel'
    },
    TOURS: {
      LIST: '/tours',
      DETAIL: '/tours/:id',
      CREATE: '/tours',
      UPDATE: '/tours/:id',
      DELETE: '/tours/:id',
      SEARCH: '/tours/search',
      PUBLIC_VERIFIED_PAGINATED: '/tours/public/verified/paginated',
      GUIDE_TOURS: '/tours/my-tours'
    },
    FILES: {
      UPLOAD_PROFILE_PICTURE: '/upload/profile-picture',
      UPLOAD_GUIDE_PROFILE_PICTURE: '/upload/guide-profile-picture',
      UPLOAD_TOUR_IMAGE: '/upload/tour/:tourId/image',
      DELETE_IMAGE: '/upload/image',
      HOMEPAGE_SLIDER_LIST: '/upload/homepage-slider',
      HOMEPAGE_SLIDER_ADD: '/upload/homepage-slider',
      HOMEPAGE_SLIDER_DELETE: '/upload/homepage-slider/:id',
      ARTICLE_IMAGE: '/upload/article-image'
    },
    REVIEWS: {
      LIST: '/reviews',
      RATING: '/reviews/rating',
      CREATE: '/reviews'
    },
    PRODUCTS: {
      LIST: '/products',
      DETAIL: '/products/:id',
      CREATE: '/products',
      UPDATE: '/products/:id',
      DELETE: '/products/:id'
    },
    CART: {
      MINE: '/cart',
      ITEMS: '/cart/items',
      ITEM_BY_ID: '/cart/items/:id'
    },
    MESSAGES: {
      SEND: '/messages',
      CONVERSATIONS: '/messages/conversations',
      CONVERSATION: '/messages/conversations/:partnerId',
      MARK_READ: '/messages/conversations/:partnerId/read',
      UNREAD_COUNT: '/messages/unread-count'
    },
    THINGS_TO_DO: {
      SUMMARY: '/things-to-do/summary',
      SITEMAP: '/things-to-do/sitemap',
      ACTIVITIES: '/activities',
      ACTIVITY: '/activities/:slug',
      ACTIVITY_TOURS: '/activities/:slug/tours',
      EVENTS: '/events',
      EVENT: '/events/:slug',
      EVENT_TOURS: '/events/:slug/tours',
      EVENT_RELATED: '/events/:slug/related',
      EVENT_CALENDAR: '/events/calendar',
      EVENT_INTEREST: '/events/:slug/interest',
      EVENT_SITEMAP: '/events/sitemap',
      RESTAURANTS: '/restaurants',
      RESTAURANT: '/restaurants/:slug',
      RESTAURANT_TOURS: '/restaurants/:slug/tours',
      DESTINATIONS: '/destinations',
      DESTINATION_BUNDLE: '/destinations/:slug/things-to-do',
      SUGGEST: '/things-to-do/suggestions',
      MY_SUGGESTIONS: '/things-to-do/suggestions/mine',
      TOUR_LINKS: '/tours/:id/things-to-do',
      ADMIN_ACTIVITIES: '/admin/activities',
      ADMIN_ACTIVITY: '/admin/activities/:id',
      ADMIN_EVENTS: '/admin/events',
      ADMIN_EVENT: '/admin/events/:id',
      ADMIN_EVENT_OCCURRENCES: '/admin/events/:id/occurrences',
      ADMIN_OCCURRENCE: '/admin/event-occurrences/:id',
      ADMIN_RESTAURANTS: '/admin/restaurants',
      ADMIN_RESTAURANT: '/admin/restaurants/:id',
      ADMIN_STATUS: '/admin/:type/:id/status',
      ADMIN_PENDING: '/admin/things-to-do/pending',
      UPLOAD_IMAGE: '/upload/things-to-do/:type/:id/image'
    },
    NEWS: {
      LIST: '/news',
      DETAIL: '/news/:id',
      CREATE: '/news',
      UPDATE: '/news/:id',
      DELETE: '/news/:id',
      ADMIN_ALL: '/news/admin/all',
      LIKE: '/news/:id/like',
      COMMENTS: '/news/:id/comments',
      COMMENT_DELETE: '/news/:id/comments/:commentId'
    }
  }
};

// Utility functions
export const buildApiUrl = (endpoint, params = {}) => {
  let url = endpoint;
  Object.keys(params).forEach(key => {
    url = url.replace(`:${key}`, params[key]);
  });
  return `${API_CONFIG.BASE_URL}${url}`;
};

export const getDefaultHeaders = (includeAuth = false, token = null) => {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (includeAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

/**
 * Development only. Request data is accepted but never printed, because it can hold passwords
 * and personal details.
 */
export const logApiCall = (method, url, _requestData = null, response = null, error = null) => {
  if (process.env.NODE_ENV !== 'development') return;
  if (response) console.log(`API ${method} ${url} ${response.status}`);
  if (error) console.log(`API ${method} ${url} failed: ${error.message || error}`);
};

// File constraints for upload API (JPEG, JPG, PNG, WebP; max 10 MB)
export const UPLOAD_CONSTRAINTS = {
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  MAX_SIZE_BYTES: 10 * 1024 * 1024,
  MAX_SIZE_MB: 10,
  FORM_FIELD_NAME: 'file'
};

/**
 * Validate image file for upload API (type and size).
 * @param {File} file
 * @returns {string|null} Error message or null if valid
 */
export const validateUploadFile = (file) => {
  if (!file || file.size === 0) return 'File is empty';
  if (!UPLOAD_CONSTRAINTS.ALLOWED_TYPES.includes(file.type)) {
    return 'Allowed types: JPEG, JPG, PNG, WebP';
  }
  if (file.size > UPLOAD_CONSTRAINTS.MAX_SIZE_BYTES) {
    return `File must be under ${UPLOAD_CONSTRAINTS.MAX_SIZE_MB} MB`;
  }
  return null;
};

/**
 * Upload an image for a specific tour. POST /api/v1/upload/tour/{tourId}/image.
 * Returns the full tour with updated images; use tour.images for the new image URL.
 * @param {number} tourId - Tour ID
 * @param {File} file - Image file (JPEG, PNG, WebP; max 10 MB)
 * @param {{ isPrimary?: boolean, altText?: string }} [options]
 * @param {string} [token] - JWT (uses localStorage 'authToken' if not provided)
 * @returns {Promise<Object>} Full TourResponse with updated images array
 */
export const uploadTourImageApi = async (tourId, file, options = {}, token = null) => {
  const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
  if (!authToken) throw new Error('Authentication required');
  const err = validateUploadFile(file);
  if (err) throw new Error(err);

  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.UPLOAD_TOUR_IMAGE, { tourId });
  const formData = new FormData();
  formData.append(UPLOAD_CONSTRAINTS.FORM_FIELD_NAME, file);
  if (options.isPrimary === true) formData.append('isPrimary', 'true');
  if (options.altText != null && String(options.altText).trim()) formData.append('altText', String(options.altText).trim());

  const headers = { 'Authorization': `Bearer ${authToken}` };
  logApiCall('POST', url, { file: file.name, size: file.size });
  const response = await fetch(url, { method: 'POST', headers, body: formData });
  logApiCall('POST', url, null, response);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error || `Upload failed: ${response.status}`);
  }
  return response.json();
};

/**
 * Delete an image from storage by URL. DELETE /api/v1/upload/image?imageUrl=...
 * Only for Cloudinary URLs returned by this API. GUIDE or ADMIN.
 * @param {string} imageUrl - Full URL of the image to delete
 * @param {string} [token] - JWT
 * @returns {Promise<void>}
 */
export const deleteImageApi = async (imageUrl, token = null) => {
  const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
  if (!authToken) throw new Error('Authentication required');
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.DELETE_IMAGE);
  const fullUrl = `${url}?imageUrl=${encodeURIComponent(imageUrl)}`;
  const headers = { 'Authorization': `Bearer ${authToken}` };
  logApiCall('DELETE', fullUrl);
  const response = await fetch(fullUrl, { method: 'DELETE', headers });
  logApiCall('DELETE', fullUrl, null, response);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error || `Delete failed: ${response.status}`);
  }
};

/**
 * List homepage slider images. GET /api/v1/upload/homepage-slider. No auth required.
 * @returns {Promise<Array<{ id: number, imageUrl: string, sortOrder: number, altText?: string, createdAt: string }>>}
 */
export const getHomepageSliderApi = async () => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.HOMEPAGE_SLIDER_LIST);
  logApiCall('GET', url);
  const response = await fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
  logApiCall('GET', url, null, response);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error || `Failed to load slider: ${response.status}`);
  }
  return response.json();
};

/**
 * Add image to homepage slider. POST /api/v1/upload/homepage-slider. ADMIN only.
 * @param {File} file - Image file (JPEG, PNG, WebP; max 10 MB)
 * @param {{ sortOrder?: number, altText?: string }} [options]
 * @param {string} [token] - JWT
 * @returns {Promise<{ id: number, imageUrl: string, sortOrder: number, altText?: string, createdAt: string }>}
 */
export const uploadHomepageSliderImageApi = async (file, options = {}, token = null) => {
  const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
  if (!authToken) throw new Error('Authentication required');
  const err = validateUploadFile(file);
  if (err) throw new Error(err);

  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.HOMEPAGE_SLIDER_ADD);
  const formData = new FormData();
  formData.append(UPLOAD_CONSTRAINTS.FORM_FIELD_NAME, file);
  if (options.sortOrder != null && !Number.isNaN(Number(options.sortOrder))) formData.append('sortOrder', String(Number(options.sortOrder)));
  if (options.altText != null && String(options.altText).trim()) formData.append('altText', String(options.altText).trim());

  const headers = { 'Authorization': `Bearer ${authToken}` };
  logApiCall('POST', url, { file: file.name, size: file.size });
  const response = await fetch(url, { method: 'POST', headers, body: formData });
  logApiCall('POST', url, null, response);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error || `Upload failed: ${response.status}`);
  }
  return response.json();
};

/**
 * Upload an image for an article. POST /api/v1/upload/article-image. ADMIN only.
 * @param {File} file
 * @param {string} token
 * @returns {Promise<{ imageUrl: string }>}
 */
export const uploadArticleImageApi = async (file, token = null) => {
  const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
  if (!authToken) throw new Error('Authentication required');
  const err = validateUploadFile(file);
  if (err) throw new Error(err);

  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.ARTICLE_IMAGE);
  const formData = new FormData();
  formData.append(UPLOAD_CONSTRAINTS.FORM_FIELD_NAME, file);
  const headers = { Authorization: `Bearer ${authToken}` };
  const response = await fetch(url, { method: 'POST', headers, body: formData });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (response.status === 404) {
      throw new Error('Image upload is not on this server yet. Run the local backend (http://localhost:8080) and refresh this page.');
    }
    throw new Error(data.message || data.error || `Upload failed: ${response.status}`);
  }
  return response.json();
};

/**
 * Delete homepage slider image by ID. DELETE /api/v1/upload/homepage-slider/{id}. ADMIN only.
 * @param {number} id - Slider image ID
 * @param {string} [token] - JWT
 * @returns {Promise<void>}
 */
export const deleteHomepageSliderImageApi = async (id, token = null) => {
  const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
  if (!authToken) throw new Error('Authentication required');
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.FILES.HOMEPAGE_SLIDER_DELETE, { id });
  const headers = { 'Authorization': `Bearer ${authToken}` };
  logApiCall('DELETE', url);
  const response = await fetch(url, { method: 'DELETE', headers });
  logApiCall('DELETE', url, null, response);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error || `Delete failed: ${response.status}`);
  }
};

// Guide profile utility functions
export const getGuideProfileById = async (guideId, token = null) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.DETAIL, { id: guideId });
    const headers = getDefaultHeaders(true, token);
    
    logApiCall('GET', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: headers
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch guide profile: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.DETAIL, { id: guideId }), null, null, error);
    throw error;
  }
};

// Full guide profile for the admin editor, including fields hidden on the public profile.
export const getGuideForAdmin = async (guideId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.MANAGE, { id: guideId });
  const headers = getDefaultHeaders(true, token);
  logApiCall('GET', url);
  const response = await fetch(url, { method: 'GET', headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Failed to fetch guide profile: ${response.status}`);
  }
  logApiCall('GET', url, null, response);
  return data;
};

// Get current user's guide profile using the existing working endpoint
export const getMyGuideProfile = async (token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.PROFILE_EXISTS);
    const headers = getDefaultHeaders(true, token);
    
    logApiCall('GET', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: headers
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch guide profile: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (!data || data.exists === false || !(data.id || data.guideId)) {
      return null;
    }
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.PROFILE_EXISTS), null, null, error);
    throw error;
  }
};

export const getGuideDashboard = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.DASHBOARD);
  const headers = getDefaultHeaders(true, token);
  logApiCall('GET', url);
  const response = await fetch(url, { method: 'GET', headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Failed to load guide dashboard: ${response.status}`);
    error.status = response.status;
    logApiCall('GET', url, null, null, error);
    throw error;
  }
  logApiCall('GET', url, null, response);
  return data;
};

// Get guide profile by ID without authentication (public endpoint)
export const getPublicGuideProfile = async (guideId, token = null) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.DETAIL, { id: guideId });
    const headers = { 'Content-Type': 'application/json' };
    const authToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null);
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    logApiCall('GET', url);

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch guide profile: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.DETAIL, { id: guideId }), null, null, error);
    throw error;
  }
};

// Get guides by verification status
export const getGuidesByVerificationStatus = async (status = 'VERIFIED', token = null) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.BY_VERIFICATION_STATUS, { status });
    
    logApiCall('GET', url);
    
    const headers = getDefaultHeaders(!!token, token);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: headers
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch guides by verification status: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.BY_VERIFICATION_STATUS, { status }), null, null, error);
    throw error;
  }
};

// Get all guides (public endpoint)
export const getAllGuides = async () => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.LIST);
    
    logApiCall('GET', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch all guides: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.LIST), null, null, error);
    throw error;
  }
};

// Get verified guides with pagination (public endpoint)
export const getVerifiedGuidesPaginated = async (page = 0, size = 10) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.VERIFIED_PAGINATED, { page, size });
    
    logApiCall('GET', url);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);
    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });
    } catch (error) {
      if (error.name === 'AbortError') {
        const timeout = new Error('Guides are taking too long to load');
        logApiCall('GET', url, null, null, timeout);
        throw timeout;
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch verified guides: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.VERIFIED_PAGINATED, { page, size }), null, null, error);
    throw error;
  }
};

// Get public verified tours with pagination (public endpoint)
export const getPublicVerifiedToursPaginated = async (page = 0, size = 20, filters = {}) => {
  try {
    let url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.PUBLIC_VERIFIED_PAGINATED);
    
    // Add query parameters
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('size', size);
    
    // Add filters if provided
    if (filters.searchTerm) params.append('searchTerm', filters.searchTerm);
    if (filters.category) params.append('category', filters.category);
    if (filters.minPrice) params.append('minPrice', filters.minPrice);
    if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
    if (filters.duration) params.append('duration', filters.duration);
    if (filters.location) params.append('location', filters.location);
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }
    
    logApiCall('GET', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch tours: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.PUBLIC_VERIFIED_PAGINATED), null, null, error);
    throw error;
  }
};

// Get tour by ID (public endpoint)
export const getTourById = async (tourId) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.DETAIL, { id: tourId });
    const headers = { 'Content-Type': 'application/json' };
    const authToken = typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null;
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    logApiCall('GET', url);

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch tour: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);
    
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.DETAIL, { id: tourId }), null, null, error);
    throw error;
  }
};

// Get current user's tours with pagination
export const getGuideTours = async (guideId, page = 0, size = 10, token = null) => {
  try {
    let url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.GUIDE_TOURS);

    // Add query parameters
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('size', size);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    logApiCall('GET', url);

    const headers = getDefaultHeaders(!!token, token);

    const response = await fetch(url, {
      method: 'GET',
      headers: headers
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch guide tours: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logApiCall('GET', url, null, response);

    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.GUIDE_TOURS), null, null, error);
    throw error;
  }
};

export const listPublicGuideTours = async (guideId) => {
  const url = buildApiUrl('/tours/guide/:guideId/cards', { guideId });
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch guide tours: ${response.status} ${response.statusText}`);
  }
  return response.json();
};

/**
 * Create a new tour (GUIDE or ADMIN). Requires JWT. Tour is created for the authenticated guide.
 * @param {Object} body - Tour create payload
 * @param {string} body.title - 3–200 chars
 * @param {string} body.description - 10–2000 chars
 * @param {string} body.category - TEA_TOURS | BEACH_TOURS | CULTURAL_TOURS | ADVENTURE_TOURS | FOOD_TOURS | WILDLIFE_TOURS | SCENIC_TOURS | FAMILY_TOURS
 * @param {number} body.durationHours - 1–168
 * @param {number} [body.maxGroupSize] - 1–50, default 10
 * @param {number} body.pricePerPerson - 0.01–10000
 * @param {boolean} [body.instantBooking] - default false
 * @param {boolean} [body.securePayment] - default true
 * @param {string[]} [body.languages] - max 10
 * @param {string[]} [body.highlights] - max 20
 * @param {string[]} [body.includedItems] - max 30
 * @param {string[]} [body.excludedItems] - max 30
 * @param {string} [body.meetingPoint] - max 500
 * @param {string} [body.cancellationPolicy] - max 1000
 * @param {string[]} [body.imageUrls] - max 24
 * @param {number} [body.primaryImageIndex] - 0-based, default 0
 * @param {string} token - JWT
 * @returns {Promise<Object>} Created tour (TourResponse)
 */
export const createTour = async (body, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.CREATE);
  const headers = getDefaultHeaders(true, token);
  const payload = {
    title: String(body.title).trim(),
    description: String(body.description).trim(),
    category: String(body.category).trim(),
    destination: String(body.destination || '').trim(),
    durationHours: Number(body.durationHours),
    pricePerPerson: Number(body.pricePerPerson)
  };
  if (body.maxGroupSize != null && body.maxGroupSize !== '') payload.maxGroupSize = Math.min(50, Math.max(1, Number(body.maxGroupSize) || 10));
  if (body.instantBooking !== undefined) payload.instantBooking = Boolean(body.instantBooking);
  if (body.securePayment !== undefined) payload.securePayment = Boolean(body.securePayment);
  if (Array.isArray(body.languages) && body.languages.length) payload.languages = body.languages.slice(0, 10);
  if (Array.isArray(body.highlights) && body.highlights.length) payload.highlights = body.highlights.slice(0, 20);
  if (Array.isArray(body.includedItems) && body.includedItems.length) payload.includedItems = body.includedItems.slice(0, 30);
  if (Array.isArray(body.excludedItems) && body.excludedItems.length) payload.excludedItems = body.excludedItems.slice(0, 30);
  if (body.meetingPoint != null && String(body.meetingPoint).trim()) payload.meetingPoint = String(body.meetingPoint).trim().slice(0, 500);
  if (body.cancellationPolicy != null && String(body.cancellationPolicy).trim()) payload.cancellationPolicy = String(body.cancellationPolicy).trim().slice(0, 1000);
  const imageUrls = Array.isArray(body.imageUrls) ? body.imageUrls.filter(Boolean).slice(0, 24) : [];
  if (imageUrls.length) payload.imageUrls = imageUrls;
  if (body.primaryImageIndex != null && imageUrls.length) payload.primaryImageIndex = Math.max(0, Math.min(imageUrls.length - 1, Number(body.primaryImageIndex) || 0));

  logApiCall('POST', url, payload);
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (response.status === 201) {
    const data = await response.json();
    logApiCall('POST', url, payload, response);
    return data;
  }

  let errMessage = `Failed to create tour (${response.status})`;
  try {
    const errBody = await response.json();
    if (errBody.message) errMessage = errBody.message;
    else if (errBody.error) errMessage = errBody.error;
    else if (Array.isArray(errBody.errors)) errMessage = errBody.errors.map(e => e.defaultMessage || e.message).join(', ') || errMessage;
  } catch (_) {
    const text = await response.text();
    if (text && text.length < 300) errMessage = text;
  }
  logApiCall('POST', url, payload, null, new Error(errMessage));
  throw new Error(errMessage);
};

export const saveTourListing = async (body, token, tourId = null) => {
  const url = tourId
    ? buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.UPDATE, { id: tourId })
    : buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.CREATE);
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, {
    method: tourId ? 'PUT' : 'POST',
    headers,
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 201 || response.ok) return data;
  throw new Error(data.message || data.error || `Could not save the tour (${response.status})`);
};

// --- Reviews API (v1: booking-based, tour/guide listing and rating) ---

/**
 * List reviews by tour or guide (paginated). Provide either tourId or guideId.
 * @param {{ tourId?: number, guideId?: number, page?: number, size?: number }} params
 * @returns {Promise<{ content: array, totalPages: number, totalElements: number, ... }>}
 */
export const getReviews = async ({ tourId, guideId, page = 0, size = 10 } = {}) => {
  if (tourId == null && guideId == null) {
    throw new Error('Either tourId or guideId is required');
  }
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.LIST);
    const params = new URLSearchParams();
    if (tourId != null) params.set('tourId', String(tourId));
    if (guideId != null) params.set('guideId', String(guideId));
    params.set('page', String(page));
    params.set('size', String(size));
    const fullUrl = `${url}?${params.toString()}`;
    logApiCall('GET', fullUrl);
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (response.status === 400) {
      return { content: [], totalElements: 0, totalPages: 0, first: true, last: true };
    }
    if (response.status === 404) {
      return { content: [], totalElements: 0, totalPages: 0, first: true, last: true };
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch reviews: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', fullUrl, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.LIST), null, null, error);
    throw error;
  }
};

/**
 * Get overall rating and count for a tour or guide (and optional star breakdown).
 * @param {{ tourId?: number, guideId?: number }} params
 * @returns {Promise<{ averageRating: number, totalCount: number, ratingBreakdown?: object }>}
 */
export const getReviewsRating = async ({ tourId, guideId } = {}) => {
  if (tourId == null && guideId == null) {
    throw new Error('Either tourId or guideId is required');
  }
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.RATING);
    const params = new URLSearchParams();
    if (tourId != null) params.set('tourId', String(tourId));
    if (guideId != null) params.set('guideId', String(guideId));
    const fullUrl = `${url}?${params.toString()}`;
    logApiCall('GET', fullUrl);
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (response.status === 400 || response.status === 404) {
      return { averageRating: 0, totalCount: 0, ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch rating: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', fullUrl, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.RATING), null, null, error);
    throw error;
  }
};

/**
 * Submit a review for a completed booking. Auth required. One review per booking.
 * @param {{ bookingId: number, rating: number, comment?: string }} body - rating 1-5, comment max 2000 chars
 * @param {string} token - JWT
 * @returns {Promise<{ id, rating, comment, touristName, isVerified, createdAt, tourId, guideId }>}
 * @throws 409 if user has already reviewed this booking
 */
export const submitReview = async (body, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.CREATE);
    const headers = getDefaultHeaders(true, token);
    const payload = {
      bookingId: Number(body.bookingId),
      rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
      comment: body.comment != null ? String(body.comment).slice(0, 2000) : ''
    };
    logApiCall('POST', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    if (response.status === 409) {
      const errData = await response.json().catch(() => ({}));
      const msg = errData.message || 'You have already reviewed this booking.';
      throw new Error(msg);
    }
    if (!response.ok) {
      let errMessage = `Failed to submit review (${response.status})`;
      try {
        const errBody = await response.json();
        if (errBody.message) errMessage = errBody.message;
        else if (errBody.error) errMessage = errBody.error;
        else if (Array.isArray(errBody.errors)) errMessage = errBody.errors.map(e => e.defaultMessage || e.message).join(', ') || errMessage;
      } catch (_) {
        const text = await response.text();
        if (text) errMessage = text.length > 200 ? text.slice(0, 200) + '...' : text;
      }
      throw new Error(errMessage);
    }
    const data = await response.json();
    logApiCall('POST', url, payload, response);
    return data;
  } catch (error) {
    logApiCall('POST', buildApiUrl(API_CONFIG.ENDPOINTS.REVIEWS.CREATE), body, null, error);
    throw error;
  }
};

/** List reviews for a tour (wrapper). */
export const getTourReviews = async (tourId, page = 0, size = 10) => {
  return getReviews({ tourId: Number(tourId), page, size });
};

/** List reviews for a guide (wrapper). */
export const getGuideReviews = async (guideId, page = 0, size = 10) => {
  return getReviews({ guideId: Number(guideId), page, size });
};

/** @deprecated Use submitReview({ bookingId, rating, comment }, token) instead. */
export const createReview = async (body, token) => {
  if (body.bookingId != null) {
    return submitReview({ bookingId: body.bookingId, rating: body.rating, comment: body.comment }, token);
  }
  throw new Error('bookingId is required to submit a review');
};

// --- Admin user (view / reset reviews) ---
export const getAdminStatistics = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.STATISTICS);
  const response = await fetch(url, { method: 'GET', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to load statistics: ${response.status}`);
  }
  return response.json();
};

export const getAdminGuides = async (token, verificationStatus) => {
  let url = buildApiUrl(API_CONFIG.ENDPOINTS.GUIDES.LIST);
  if (verificationStatus) {
    url += `?verificationStatus=${encodeURIComponent(verificationStatus)}`;
  }
  const response = await fetch(url, { method: 'GET', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to load guides: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : (data?.content ?? []);
};

export const verifyGuideApi = async (guideId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.VERIFY_GUIDE, { id: guideId });
  const response = await fetch(url, { method: 'POST', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || 'Failed to approve guide');
  }
  return response.json();
};

export const rejectGuideApi = async (guideId, token, reason) => {
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.REJECT_GUIDE, { id: guideId })}?reason=${encodeURIComponent(reason)}`;
  const response = await fetch(url, { method: 'POST', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || 'Failed to reject guide');
  }
  return response.json();
};

export const listAdminBookings = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.BOOKINGS);
  const response = await fetch(url, { method: 'GET', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to load bookings: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
};

export const getAdminUserById = async (userId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.USER_BY_ID, { id: userId });
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch user: ${response.status}`);
  }
  return response.json();
};

export const listAdminUsers = async (token, { q, role, status, sort = 'createdAt,desc', page = 0, size = 20 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (role) params.set('role', role);
  if (status) params.set('status', status);
  params.set('sort', sort);
  params.set('page', String(page));
  params.set('size', String(size));
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.USERS)}?${params.toString()}`;
  const response = await fetch(url, { method: 'GET', headers: getDefaultHeaders(true, token) });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to load users: ${response.status}`);
  }
  return response.json();
};

export const resetGuideVerification = async (userId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.USER_RESET_VERIFICATION, { id: userId });
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'POST', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to reset guide verification: ${response.status}`);
  }
  return response.status === 204 ? null : await response.json();
};

export const resetUserReviews = resetGuideVerification;

// --- Bookings (for review flow: completed bookings only) ---
/**
 * List current user's bookings. Use to find completed bookings for submitting a review.
 * @param {string} token - JWT
 * @returns {Promise<Array>} list of bookings (shape depends on backend; filter status === 'COMPLETED')
 */
export const listBookings = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.BOOKINGS.LIST);
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch bookings: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : (data.content ?? []);
};

const throwApiError = async (response, fallback) => {
  const errData = await response.json().catch(() => ({}));
  const details = errData.details && typeof errData.details === 'object'
    ? Object.values(errData.details).join(', ')
    : '';
  throw new Error(details || errData.message || fallback);
};

export const searchTours = async ({
  searchTerm,
  destination,
  category,
  minPrice,
  maxPrice,
  sortBy = 'createdAt',
  sortDirection = 'desc',
  page = 0,
  size = 12
} = {}) => {
  const params = new URLSearchParams();
  params.set('page', page);
  params.set('size', size);
  params.set('sortBy', sortBy);
  params.set('sortDirection', sortDirection);
  if (searchTerm) params.set('searchTerm', searchTerm);
  if (destination) params.set('destination', destination);
  if (category) params.set('category', category);
  if (minPrice) params.set('minPrice', minPrice);
  if (maxPrice) params.set('maxPrice', maxPrice);
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.LIST)}?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, 'Failed to search tours');
  return response.json();
};

export const getTourAvailability = async (tourId, from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.DETAIL, { id: tourId })}/availability?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, 'Failed to load availability');
  return response.json();
};

export const createBooking = async (body, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.BOOKINGS.CREATE);
  const response = await fetch(url, {
    method: 'POST',
    headers: getDefaultHeaders(true, token),
    body: JSON.stringify(body)
  });
  if (!response.ok) await throwApiError(response, 'Failed to create booking');
  return response.json();
};

export const getBooking = async (bookingId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.BOOKINGS.DETAIL, { id: bookingId });
  const response = await fetch(url, { headers: getDefaultHeaders(true, token) });
  if (!response.ok) await throwApiError(response, 'Failed to load booking');
  return response.json();
};

export const cancelBooking = async (bookingId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.BOOKINGS.CANCEL, { id: bookingId });
  const response = await fetch(url, { method: 'POST', headers: getDefaultHeaders(true, token) });
  if (!response.ok) await throwApiError(response, 'Failed to cancel booking');
  return response.json();
};

export const createPaymentIntent = async (bookingId, token) => {
  const url = `${buildApiUrl('/payments/intent')}?bookingId=${bookingId}`;
  const response = await fetch(url, { method: 'POST', headers: getDefaultHeaders(true, token) });
  if (!response.ok) await throwApiError(response, 'Failed to start payment');
  return response.json();
};

export const confirmPayment = async (body, token) => {
  const url = buildApiUrl('/payments/confirm');
  const response = await fetch(url, {
    method: 'POST',
    headers: getDefaultHeaders(true, token),
    body: JSON.stringify(body)
  });
  if (!response.ok) await throwApiError(response, 'Failed to confirm payment');
  return response.json();
};

export const getWishlist = async (token) => {
  const url = buildApiUrl('/wishlist');
  const response = await fetch(url, { headers: getDefaultHeaders(true, token) });
  if (!response.ok) await throwApiError(response, 'Failed to load wishlist');
  return response.json();
};

export const addWishlist = async (tourId, token) => {
  const url = buildApiUrl('/wishlist');
  const response = await fetch(url, {
    method: 'POST',
    headers: getDefaultHeaders(true, token),
    body: JSON.stringify({ tourId })
  });
  if (!response.ok && response.status !== 201) await throwApiError(response, 'Failed to save tour');
};

export const removeWishlist = async (tourId, token) => {
  const url = buildApiUrl('/wishlist/:tourId', { tourId });
  const response = await fetch(url, { method: 'DELETE', headers: getDefaultHeaders(true, token) });
  if (!response.ok && response.status !== 204) await throwApiError(response, 'Failed to remove saved tour');
};

// --- Products API ---

/**
 * List products with optional filters and pagination (public).
 * @param {{ category?: string, searchTerm?: string, page?: number, size?: number, sortBy?: string, sortDirection?: string }} params
 * @returns {Promise<{ content: array, totalPages: number, totalElements: number, ... }>}
 */
export const listProductsApi = async (params = {}, token = null) => {
  try {
    let url = buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.LIST);
    const search = new URLSearchParams();
    const { category, searchTerm, page = 0, size = 10, sortBy, sortDirection, sort } = params;
    if (category && category !== 'all') search.append('category', String(category).toUpperCase());
    if (searchTerm && searchTerm.trim()) search.append('searchTerm', searchTerm.trim());
    search.append('page', page);
    search.append('size', size);
    if (sort != null && sort !== '') {
      search.append('sort', sort);
    } else if (sortBy != null || sortDirection != null) {
      search.append('sortBy', sortBy ?? 'createdAt');
      search.append('sortDirection', sortDirection ?? 'desc');
    } else {
      search.append('sort', 'createdAt,desc');
    }
    url += `?${search.toString()}`;
    logApiCall('GET', url);
    const response = await fetch(url, {
      method: 'GET',
      headers: getDefaultHeaders(!!token, token)
    });
    if (!response.ok) {
      let errMessage = `Failed to fetch products: ${response.status}`;
      try {
        const body = await response.json();
        if (body.message) errMessage = body.message;
        else if (body.error) errMessage = `${response.status} – ${body.error}`;
      } catch (_) {
        const text = await response.text();
        if (text && text.length < 200) errMessage = text;
      }
      throw new Error(errMessage);
    }
    const data = await response.json();
    logApiCall('GET', url, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.LIST), null, null, error);
    throw error;
  }
};

/** Best sellers (public). Returns same paginated shape as listProductsApi. */
export const getBestSellersApi = async (page = 0, size = 10) => {
  try {
    let url = `${API_CONFIG.BASE_URL}/products/best-sellers?page=${page}&size=${size}`;
    logApiCall('GET', url);
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch best sellers: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', url, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', `${API_CONFIG.BASE_URL}/products/best-sellers`, null, null, error);
    throw error;
  }
};

/** Products by category (public). Returns same paginated shape. */
export const getProductsByCategoryApi = async (category, page = 0, size = 10) => {
  try {
    const categoryPath = String(category).toLowerCase() === 'all' ? 'all' : String(category).toUpperCase();
    let url = `${API_CONFIG.BASE_URL}/products/category/${encodeURIComponent(categoryPath)}?page=${page}&size=${size}`;
    logApiCall('GET', url);
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch products by category: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', url, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', `${API_CONFIG.BASE_URL}/products/category/${category}`, null, null, error);
    throw error;
  }
};

/** Legacy: fetch all products (first page, no filter). Returns content array for backward compat. */
// Admins pass their token so products still load while the shop is switched off.
export const getProductsApi = async (token = null) => {
  const data = await listProductsApi({ page: 0, size: 100 }, token);
  return Array.isArray(data.content) ? data.content : (data.content ?? []);
};

export const getProductByIdApi = async (productId, token = null) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.DETAIL, { id: productId });
    logApiCall('GET', url);
    const response = await fetch(url, {
      method: 'GET',
      headers: getDefaultHeaders(!!token, token)
    });
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch product: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', url, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.DETAIL, { id: productId }), null, null, error);
    throw error;
  }
};

export const createProductApi = async (body, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.CREATE);
    const headers = getDefaultHeaders(true, token);
    logApiCall('POST', url, body);
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to create product: ${response.status}`);
    }
    const data = await response.json();
    logApiCall('POST', url, body, response);
    return data;
  } catch (error) {
    logApiCall('POST', buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.CREATE), body, null, error);
    throw error;
  }
};

export const updateProductApi = async (productId, body, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.UPDATE, { id: productId });
    const headers = getDefaultHeaders(true, token);
    logApiCall('PUT', url, body);
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to update product: ${response.status}`);
    }
    const data = await response.json();
    logApiCall('PUT', url, body, response);
    return data;
  } catch (error) {
    logApiCall('PUT', buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.UPDATE, { id: productId }), body, null, error);
    throw error;
  }
};

export const deleteProductApi = async (productId, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.DELETE, { id: productId });
    const headers = getDefaultHeaders(true, token);
    logApiCall('DELETE', url);
    const response = await fetch(url, {
      method: 'DELETE',
      headers
    });
    if (!response.ok && response.status !== 204) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to delete product: ${response.status}`);
    }
    logApiCall('DELETE', url, null, response);
    return response.status === 204 ? null : (response.headers.get('content-length') === '0' ? null : await response.json().catch(() => null));
  } catch (error) {
    logApiCall('DELETE', buildApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS.DELETE, { id: productId }), null, null, error);
    throw error;
  }
};

// --- Cart API ---

export const getCartApi = async (token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.CART.MINE);
    const headers = getDefaultHeaders(true, token);
    logApiCall('GET', url);
    const response = await fetch(url, { method: 'GET', headers });
    if (!response.ok) {
      throw new Error(`Failed to fetch cart: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    logApiCall('GET', url, null, response);
    return data;
  } catch (error) {
    logApiCall('GET', buildApiUrl(API_CONFIG.ENDPOINTS.CART.MINE), null, null, error);
    throw error;
  }
};

export const addCartItemApi = async (productId, quantity, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEMS);
    const headers = getDefaultHeaders(true, token);
    const body = { productId: Number(productId), quantity: Number(quantity) || 1 };
    logApiCall('POST', url, body);
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to add to cart: ${response.status}`);
    }
    const data = await response.json();
    logApiCall('POST', url, body, response);
    return data;
  } catch (error) {
    logApiCall('POST', buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEMS), { productId, quantity }, null, error);
    throw error;
  }
};

export const updateCartItemApi = async (itemId, quantity, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEM_BY_ID, { id: itemId });
    const headers = getDefaultHeaders(true, token);
    const body = { quantity: Number(quantity) };
    logApiCall('PUT', url, body);
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to update cart item: ${response.status}`);
    }
    const data = await response.json();
    logApiCall('PUT', url, body, response);
    return data;
  } catch (error) {
    logApiCall('PUT', buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEM_BY_ID, { id: itemId }), { quantity }, null, error);
    throw error;
  }
};

export const removeCartItemApi = async (itemId, token) => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEM_BY_ID, { id: itemId });
    const headers = getDefaultHeaders(true, token);
    logApiCall('DELETE', url);
    const response = await fetch(url, { method: 'DELETE', headers });
    if (!response.ok && response.status !== 204) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to remove cart item: ${response.status}`);
    }
    logApiCall('DELETE', url, null, response);
    // API returns 200 with full cart body; 204 = no content
    if (response.status === 204) return null;
    return await response.json().catch(() => null);
  } catch (error) {
    logApiCall('DELETE', buildApiUrl(API_CONFIG.ENDPOINTS.CART.ITEM_BY_ID, { id: itemId }), null, null, error);
    throw error;
  }
};

// --- Messages API (internal chat: customers, guides, admins) ---

/**
 * Send a message to another user.
 * @param {{ receiverId: number, message: string, bookingId?: number }} body
 * @param {string} token - JWT
 * @returns {Promise<{ id, senderId, senderName, receiverId, receiverName, bookingId, message, isRead, createdAt }>}
 */
export const sendMessageApi = async (body, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.MESSAGES.SEND);
  const headers = getDefaultHeaders(true, token);
  const payload = {
    receiverId: Number(body.receiverId),
    message: String(body.message).slice(0, 5000)
  };
  if (body.bookingId != null) payload.bookingId = Number(body.bookingId);
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to send message: ${response.status}`);
  }
  return response.json();
};

/**
 * List current user's conversations (one per partner).
 * @param {string} token - JWT
 * @returns {Promise<Array<{ partnerId, partnerName, partnerEmail, partnerRole, lastMessagePreview, lastMessageAt, unreadCount }>>}
 */
export const getConversationsApi = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.MESSAGES.CONVERSATIONS);
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch conversations: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
};

/**
 * Get paginated messages with a partner. Newest first.
 * @param {number} partnerId
 * @param {{ page?: number, size?: number }} params
 * @param {string} token - JWT
 * @returns {Promise<{ content: array, totalElements, totalPages, number, size, first, last }>}
 */
export const getConversationMessagesApi = async (partnerId, params = {}, token) => {
  const { page = 0, size = 20 } = params;
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.MESSAGES.CONVERSATION, { partnerId });
  const fullUrl = `${url}?page=${page}&size=${size}`;
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(fullUrl, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch messages: ${response.status}`);
  }
  return response.json();
};

/**
 * Mark all messages from partner as read.
 * @param {number} partnerId
 * @param {string} token - JWT
 */
export const markConversationReadApi = async (partnerId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.MESSAGES.MARK_READ, { partnerId });
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'PUT', headers });
  if (!response.ok && response.status !== 204) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to mark as read: ${response.status}`);
  }
};

/**
 * Get total unread message count for current user.
 * @param {string} token - JWT
 * @returns {Promise<{ unreadCount: number }>}
 */
export const getUnreadCountApi = async (token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.MESSAGES.UNREAD_COUNT);
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    return { unreadCount: 0 };
  }
  const data = await response.json();
  return { unreadCount: data.unreadCount ?? 0 };
};

// --- News & Posts API ---

/**
 * List published posts (feed). Optional auth for likedByCurrentUser.
 * @param {{ page?: number, size?: number }} params
 * @param {string|null} token - JWT optional
 * @returns {Promise<{ content: array, totalElements, totalPages, ... }>}
 */
export const listPublishedNewsApi = async (params = {}, token = null) => {
  const { page = 0, size = 10 } = params;
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.LIST)}?page=${page}&size=${size}`;
  const headers = getDefaultHeaders(!!token, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch news: ${response.status}`);
  }
  return response.json();
};

/**
 * Get single post by ID (full body + comments). Admin can see unpublished.
 * @param {number} id - Post ID
 * @param {string|null} token - JWT optional (required for unpublished as admin)
 */
export const getNewsByIdApi = async (id, token = null) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.DETAIL, { id });
  const headers = getDefaultHeaders(!!token, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    if (response.status === 404) return null;
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch post: ${response.status}`);
  }
  return response.json();
};

/**
 * List all posts (admin only, includes drafts).
 * @param {{ page?: number, size?: number }} params
 * @param {string} token - JWT (Admin)
 */
export const listAllNewsAdminApi = async (params = {}, token) => {
  const { page = 0, size = 10 } = params;
  const url = `${buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.ADMIN_ALL)}?page=${page}&size=${size}`;
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch news: ${response.status}`);
  }
  return response.json();
};

/**
 * Create post (Admin only).
 * @param {{ title: string, body: string, isPublished?: boolean }} body
 * @param {string} token - JWT (Admin)
 */
export const createNewsPostApi = async (body, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.CREATE);
  const headers = getDefaultHeaders(true, token);
  const payload = {
    title: String(body.title).trim(),
    body: String(body.body || '').trim(),
    isPublished: body.isPublished !== false
  };
  if (body.excerpt != null) payload.excerpt = String(body.excerpt).trim();
  if (body.coverImageUrl != null) payload.coverImageUrl = String(body.coverImageUrl).trim();
  if (body.authorName != null) payload.authorName = String(body.authorName).trim();
  if (body.authorImageUrl != null) payload.authorImageUrl = String(body.authorImageUrl).trim();
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to create post: ${response.status}`);
  }
  return response.json();
};

/**
 * Update post (Admin only). Send only fields to change.
 * @param {number} id - Post ID
 * @param {{ title?: string, body?: string, isPublished?: boolean }} body
 * @param {string} token - JWT (Admin)
 */
export const updateNewsPostApi = async (id, body, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.UPDATE, { id });
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to update post: ${response.status}`);
  }
  return response.json();
};

/**
 * Delete post (Admin only).
 * @param {number} id - Post ID
 * @param {string} token - JWT (Admin)
 */
export const deleteNewsPostApi = async (id, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.DELETE, { id });
  const headers = getDefaultHeaders(true, token);
  const response = await fetch(url, { method: 'DELETE', headers });
  if (!response.ok && response.status !== 204) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to delete post: ${response.status}`);
  }
};

const readApiError = async (response, fallback) => {
  const errData = await response.json().catch(() => ({}));
  const error = new Error(errData.message || `${fallback}: ${response.status}`);
  error.status = response.status;
  return error;
};

/** Like a published article. POST /news/:id/like. Any logged-in user. */
export const likeNewsPostApi = async (id, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.LIKE, { id });
  const response = await fetch(url, { method: 'POST', headers: getDefaultHeaders(true, token) });
  if (!response.ok && response.status !== 204) throw await readApiError(response, 'Failed to like article');
};

/** Remove the current user's like. DELETE /news/:id/like. */
export const unlikeNewsPostApi = async (id, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.LIKE, { id });
  const response = await fetch(url, { method: 'DELETE', headers: getDefaultHeaders(true, token) });
  if (!response.ok && response.status !== 204) throw await readApiError(response, 'Failed to remove like');
};

/** Add a comment. POST /news/:id/comments. */
export const addNewsCommentApi = async (id, text, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.COMMENTS, { id });
  const response = await fetch(url, {
    method: 'POST',
    headers: getDefaultHeaders(true, token),
    body: JSON.stringify({ text: String(text).trim() })
  });
  if (!response.ok) throw await readApiError(response, 'Failed to post comment');
  return response.json();
};

/** Delete a comment. The author or an admin. */
export const deleteNewsCommentApi = async (id, commentId, token) => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.NEWS.COMMENT_DELETE, { id, commentId });
  const response = await fetch(url, { method: 'DELETE', headers: getDefaultHeaders(true, token) });
  if (!response.ok && response.status !== 204) throw await readApiError(response, 'Failed to delete comment');
};

const fillPath = (template, params = {}) => {
  let path = template;
  Object.keys(params).forEach((key) => {
    path = path.replace(`:${key}`, encodeURIComponent(params[key]));
  });
  return path;
};

const appendQuery = (query) => {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) return;
    const values = Array.isArray(value) ? value : [value];
    values.forEach((item) => {
      if (item !== undefined && item !== null && item !== '') params.append(key, item);
    });
  });
  const text = params.toString();
  return text ? `?${text}` : '';
};

const abortError = () => {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
};

const watchAbort = (promise, signal) => {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort);
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
};

const readFailedResponse = async (response) => {
  let message = 'Something went wrong. Please try again.';
  let errorCode = null;
  let errorFlags = null;
  try {
    const data = await response.json();
    if (data && data.message) message = data.message;
    if (data && data.details && typeof data.details === 'object') {
      const detailText = Object.values(data.details).filter((item) => typeof item === 'string' && item).join(' ');
      if (detailText) message = detailText;
    }
    if (data && data.code) errorCode = data.code;
    if (data && data.flags) errorFlags = data.flags;
  } catch (parseError) {
    message = 'Something went wrong. Please try again.';
  }
  const error = new Error(message);
  error.status = response.status;
  if (errorCode) error.code = errorCode;
  if (errorFlags) error.flags = errorFlags;
  return error;
};

const catalogInflight = new Map();

const fetchCatalog = (url, nullOn404) => {
  const existing = catalogInflight.get(url);
  if (existing) return existing;
  const pending = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);
    try {
      const response = await fetch(url, { method: 'GET', signal: controller.signal, cache: 'no-store' });
      if (response.status === 404 && nullOn404) return null;
      if (!response.ok) throw await readFailedResponse(response);
      const text = await response.text();
      const parsed = text ? JSON.parse(text) : null;
      writeCatalogCache(url, parsed);
      return parsed;
    } catch (error) {
      if (error.name === 'AbortError') {
        const timeout = new Error('The request timed out');
        timeout.status = 0;
        throw timeout;
      }
      throw error;
    } finally {
      clearTimeout(timer);
      catalogInflight.delete(url);
    }
  })();
  catalogInflight.set(url, pending);
  return pending;
};

const thingsRequest = async (path, options = {}) => {
  const { method = 'GET', token, body, signal, query, nullOn404 = false, formData } = options;
  const url = `${API_CONFIG.BASE_URL}${path}${appendQuery(query)}`;
  const cacheable = isCatalogRead(method, url, token);
  if (cacheable) {
    if (signal?.aborted) throw abortError();
    const hit = readCatalogCacheState(url);
    if (hit) {
      if (hit.stale) fetchCatalog(url, nullOn404).catch(() => {});
      return hit.value;
    }
    try {
      return await watchAbort(fetchCatalog(url, nullOn404), signal);
    } catch (error) {
      if (error.name === 'AbortError') throw abortError();
      throw error;
    }
  }
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, API_CONFIG.TIMEOUT);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort);
  }
  try {
    const headers = {};
    if (!formData && body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, {
      method,
      headers,
      body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal
    });
    if (response.status === 404 && nullOn404) return null;
    if (!response.ok) throw await readFailedResponse(response);
    if (response.status === 204) {
      if (isCatalogWrite(method, url)) clearCatalogCache();
      return null;
    }
    const text = await response.text();
    const parsed = text ? JSON.parse(text) : null;
    if (isCatalogWrite(method, url)) clearCatalogCache();
    return parsed;
  } catch (error) {
    if (error.name === 'AbortError') {
      if (!timedOut) throw abortError();
      const timeout = new Error('The request timed out');
      timeout.status = 0;
      throw timeout;
    }
    throw error;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
};

const thingEndpoints = API_CONFIG.ENDPOINTS.THINGS_TO_DO;
const adminCollection = {
  activities: thingEndpoints.ADMIN_ACTIVITIES,
  events: thingEndpoints.ADMIN_EVENTS,
  restaurants: thingEndpoints.ADMIN_RESTAURANTS
};
const adminItem = {
  activities: thingEndpoints.ADMIN_ACTIVITY,
  events: thingEndpoints.ADMIN_EVENT,
  restaurants: thingEndpoints.ADMIN_RESTAURANT
};

export const getThingsToDoSummary = (params = {}, signal) =>
  thingsRequest(thingEndpoints.SUMMARY, { query: params, signal });

export const listActivities = (params = {}, signal) =>
  thingsRequest(thingEndpoints.ACTIVITIES, { query: params, signal });

export const getActivity = (slug, params = {}, signal) =>
  thingsRequest(fillPath(thingEndpoints.ACTIVITY, { slug }), { query: params, signal, nullOn404: true });

export const getActivityTours = (slug, params = {}, signal) =>
  thingsRequest(fillPath(thingEndpoints.ACTIVITY_TOURS, { slug }), { query: params, signal });

export const listEvents = (params = {}, signal) =>
  thingsRequest(thingEndpoints.EVENTS, { query: params, signal });

export const getEvent = (slug, signal) =>
  thingsRequest(fillPath(thingEndpoints.EVENT, { slug }), { signal, nullOn404: true });

export const getEventTours = (slug, params = {}, signal) =>
  thingsRequest(fillPath(thingEndpoints.EVENT_TOURS, { slug }), { query: params, signal });

export const getEvents = listEvents;

export const getEventDetail = getEvent;

export const getEventRelated = (slug, size = 3, signal) =>
  thingsRequest(fillPath(thingEndpoints.EVENT_RELATED, { slug }), { query: { size }, signal });

export const getEventCalendar = (month, type, signal) =>
  thingsRequest(thingEndpoints.EVENT_CALENDAR, { query: { month, type }, signal });

export const saveEventInterest = (slug, token) =>
  thingsRequest(fillPath(thingEndpoints.EVENT_INTEREST, { slug }), { method: 'POST', token });

export const removeEventInterest = (slug, token) =>
  thingsRequest(fillPath(thingEndpoints.EVENT_INTEREST, { slug }), { method: 'DELETE', token });

export const getTourThingLinks = (tourId, token) =>
  thingsRequest(fillPath(thingEndpoints.TOUR_LINKS, { id: tourId }), { token });

export const listRestaurants = (params = {}, signal) =>
  thingsRequest(thingEndpoints.RESTAURANTS, { query: params, signal });

export const getRestaurant = (slug, signal) =>
  thingsRequest(fillPath(thingEndpoints.RESTAURANT, { slug }), { signal, nullOn404: true });

export const getRestaurantTours = (slug, params = {}, signal) =>
  thingsRequest(fillPath(thingEndpoints.RESTAURANT_TOURS, { slug }), { query: params, signal });

export const listThingsDestinations = (signal) =>
  thingsRequest(thingEndpoints.DESTINATIONS, { signal });

export const getDestinationBundle = (slug, signal) =>
  thingsRequest(fillPath(thingEndpoints.DESTINATION_BUNDLE, { slug }), { signal, nullOn404: true });

export const suggestThing = (body, token) =>
  thingsRequest(thingEndpoints.SUGGEST, { method: 'POST', body, token });

export const setTourThingLinks = (tourId, links, token) =>
  thingsRequest(fillPath(thingEndpoints.TOUR_LINKS, { id: tourId }), { method: 'PUT', body: links, token });

export const adminListThings = (type, params, token) =>
  thingsRequest(adminCollection[type], { query: params, token });

export const adminGetThing = (type, id, token) =>
  thingsRequest(fillPath(adminItem[type], { id }), { token, nullOn404: true });

export const adminCreateThing = (type, body, token) =>
  thingsRequest(adminCollection[type], { method: 'POST', body, token });

export const adminUpdateThing = (type, id, body, token) =>
  thingsRequest(fillPath(adminItem[type], { id }), { method: 'PUT', body, token });

export const adminDeleteThing = (type, id, token) =>
  thingsRequest(fillPath(adminItem[type], { id }), { method: 'DELETE', token });

export const adminSetThingStatus = (type, id, body, token) =>
  thingsRequest(fillPath(thingEndpoints.ADMIN_STATUS, { type, id }), { method: 'PATCH', body, token });

export const adminPendingThings = (token) =>
  thingsRequest(thingEndpoints.ADMIN_PENDING, { token });

export const adminSaveOccurrence = (eventId, occurrence, token) => {
  if (occurrence && occurrence.id) {
    return thingsRequest(fillPath(thingEndpoints.ADMIN_OCCURRENCE, { id: occurrence.id }), {
      method: 'PUT', body: occurrence, token
    });
  }
  return thingsRequest(fillPath(thingEndpoints.ADMIN_EVENT_OCCURRENCES, { id: eventId }), {
    method: 'POST', body: occurrence, token
  });
};

export const adminDeleteOccurrence = (id, token) =>
  thingsRequest(fillPath(thingEndpoints.ADMIN_OCCURRENCE, { id }), { method: 'DELETE', token });

export const uploadThingImage = async (type, id, file, token) => {
  const problem = validateUploadFile(file);
  if (problem) {
    const error = new Error(problem);
    error.status = 400;
    throw error;
  }
  const formData = new FormData();
  formData.append('file', file);
  return thingsRequest(fillPath(thingEndpoints.UPLOAD_IMAGE, { type, id }), {
    method: 'POST', token, formData
  });
};

export const apiRequest = thingsRequest;

export const submitContactMessage = (body) => apiRequest('/contact', { method: 'POST', body });

export const listAdminContactMessages = (token, signal) => apiRequest('/admin/contact-messages', { token, signal });

export const getSiteContact = (signal) => apiRequest('/contact/details', { signal });

export const getAdminContactDetails = (token, signal) => apiRequest('/admin/contact-details', { token, signal });

export const saveAdminContactDetails = (token, body) => apiRequest('/admin/contact-details', { method: 'PUT', token, body });

export const recordPageView = (body) => apiRequest('/traffic/view', { method: 'POST', body });

export const recordPresence = (body) => apiRequest('/traffic/presence', { method: 'POST', body });

export const getAdminTrafficLive = (token, signal) => apiRequest('/admin/traffic/live', { token, signal });

export const getAdminTrafficPages = (token, range, signal) =>
  apiRequest('/admin/traffic/pages', { token, query: { range }, signal });

export const getPublicConfig = (signal) => apiRequest('/config/public', { signal });

export const getAccountContext = (token, signal) => apiRequest('/me/context', { token, signal });
export const getGuideMeBookings = (token, query, signal) => apiRequest('/guides/me/bookings', { token, query, signal });
export const getProviderBooking = (id, token, signal) => apiRequest(`/bookings/${id}/manage`, { token, signal });
export const confirmBooking = (id, token) => apiRequest(`/bookings/${id}/confirm`, { method: 'POST', token });
export const declineBooking = (id, reason, token) => apiRequest(`/bookings/${id}/decline`, { method: 'POST', token, body: { reason } });
export const completeBooking = (id, token) => apiRequest(`/bookings/${id}/complete`, { method: 'POST', token });
/** `amount` is needed only for a booking without a price. */
export const markBookingPaid = (id, token, amount) => apiRequest(`/bookings/${id}/mark-paid`, { method: 'POST', token, body: amount == null ? {} : { amount: String(amount) } });
export const getGuideCalendar = (token, query, signal) => apiRequest('/guides/me/calendar', { token, query, signal });
export const createAvailabilityBlock = (body, token) => apiRequest('/guides/me/availability-blocks', { method: 'POST', token, body });
export const deleteAvailabilityBlock = (id, token) => apiRequest(`/guides/me/availability-blocks/${id}`, { method: 'DELETE', token });
export const getGuideEarnings = (token, signal) => apiRequest('/guides/me/earnings', { token, signal });
export const getMyGuideReviews = (token, signal) => apiRequest('/guides/me/reviews', { token, signal });
export const listMyLicences = (token, signal) => apiRequest('/guides/my-profile/licences', { token, signal });

export const addMyLicence = (token, { category = 'NATIONAL', licenceNumber }) => {
  const formData = new FormData();
  formData.append('category', category);
  if (licenceNumber) formData.append('licenceNumber', licenceNumber);
  return apiRequest('/guides/my-profile/licences', { method: 'POST', token, formData });
};
export const updatePublicContact = (body, token) => apiRequest('/guides/my-profile/public-contact', { method: 'PUT', token, body });
export const getInvitePreview = (token, signal) => apiRequest(`/invites/${encodeURIComponent(token)}`, { signal });
export const acceptInvite = (token, body, authToken) => apiRequest(`/invites/${encodeURIComponent(token)}/accept`, { method: 'POST', token: authToken, body });
export const declineInvite = (token, authToken) => apiRequest(`/invites/${encodeURIComponent(token)}/decline`, { method: 'POST', token: authToken });
export const createAgency = (body, token) => apiRequest('/agencies', { method: 'POST', token, body });
export const getMyAgency = (token, signal) => apiRequest('/agencies/mine', { token, signal, nullOn404: true });
export const updateAgency = (id, body, token) => apiRequest(`/agencies/${id}`, { method: 'PUT', token, body });
export const submitAgency = (id, token) => apiRequest(`/agencies/${id}/submit`, { method: 'POST', token });
export const listAgencyMembers = (id, token, signal) => apiRequest(`/agencies/${id}/members`, { token, signal });
export const createAgencyInvite = (id, body, token) => apiRequest(`/agencies/${id}/invites`, { method: 'POST', token, body });
export const removeAgencyMember = (id, memberId, body, token) => apiRequest(`/agencies/${id}/members/${memberId}/remove`, { method: 'POST', token, body });
export const listPublicAgencies = (query, signal) => apiRequest('/agencies/public', { query, signal });
export const getPublicAgency = (slug, signal) => apiRequest(`/agencies/public/${encodeURIComponent(slug)}`, { signal, nullOn404: true });
export const getAgencyBookings = (id, token, signal) => apiRequest(`/agencies/${id}/bookings`, { token, signal });
export const getAgencyEarnings = (id, token, signal) => apiRequest(`/agencies/${id}/earnings`, { token, signal });
export const getAgencyInbox = (id, token, signal) => apiRequest(`/agencies/${id}/conversations`, { token, signal });
export const assignBooking = (id, body, token) => apiRequest(`/bookings/${id}/assign`, { method: 'POST', token, body });
export const createCommissionRule = (id, body, token) => apiRequest(`/agencies/${id}/commission-rules`, { method: 'POST', token, body });
export const adminListAgencies = (token, query, signal) => apiRequest('/admin/agencies', { token, query, signal });
export const adminGetAgency = (id, token, signal) => apiRequest(`/admin/agencies/${id}`, { token, signal });
export const adminApproveAgency = (id, token, body = {}) => apiRequest(`/admin/agencies/${id}/approve`, { method: 'POST', token, body });
export const adminRejectAgency = (id, body, token) => apiRequest(`/admin/agencies/${id}/reject`, { method: 'POST', token, body });
export const adminRequestAgencyChanges = (id, note, token) => apiRequest(`/admin/agencies/${id}/request-changes`, { method: 'POST', token, body: { note } });
export const adminSuspendAgency = (id, body, token) => apiRequest(`/admin/agencies/${id}/suspend`, { method: 'POST', token, body });
export const adminReinstateAgency = (id, token) => apiRequest(`/admin/agencies/${id}/reinstate`, { method: 'POST', token });
export const adminReopenAgency = (id, token) => apiRequest(`/admin/agencies/${id}/reopen`, { method: 'POST', token });
export const adminAddAgencyNote = (id, body, token) => apiRequest(`/admin/agencies/${id}/notes`, { method: 'POST', token, body: { body } });
export const adminSetAgencyCommission = (id, bps, token) => apiRequest(`/admin/agencies/${id}/commission`, { method: 'POST', token, body: { bps } });
export const adminInviteAgency = (body, token) => apiRequest('/admin/agencies/invites', { method: 'POST', token, body });
export const adminSetAgencyDocumentVerified = (id, verified, token) => apiRequest(`/admin/agencies/documents/${id}/verification`, { method: 'POST', token, body: { verified } });
export const adminAgencyDocumentUrl = (id, token) => apiRequest(`/admin/documents/agency/${id}/download`, { token });
export const leaveAgency = (id, token) => apiRequest(`/agencies/${id}/leave`, { method: 'POST', token });
export const transferAgencyOwnership = (id, toMemberId, token) => apiRequest(`/agencies/${id}/transfer-ownership`, { method: 'POST', token, body: { toMemberId } });

export const getSiteFeatures = () => apiRequest('/settings/features');
export const adminListFeatures = (token, signal) => apiRequest('/admin/features', { token, signal });
export const adminUpdateFeature = (key, enabled, token) => apiRequest(`/admin/features/${key}`, { method: 'PUT', token, body: { enabled } });

export const getUnreadSummaryApi = (token, signal) => apiRequest('/unread', { token, signal });
export const listThreadsApi = (token, query, signal) => apiRequest('/threads', { token, query, signal });
export const openThreadApi = (body, token) => apiRequest('/threads', { method: 'POST', token, body });
export const getThreadApi = (id, token, signal) => apiRequest(`/threads/${id}`, { token, signal });
export const listThreadMessagesApi = (id, query, token, signal) => apiRequest(`/threads/${id}/messages`, { token, query, signal });
export const sendThreadMessageApi = (id, body, token) => apiRequest(`/threads/${id}/messages`, { method: 'POST', token, body });
export const markThreadReadApi = (id, lastMessageId, token) => apiRequest(`/threads/${id}/read`, { method: 'POST', token, body: { lastMessageId } });
export const reportThreadApi = (id, body, token) => apiRequest(`/threads/${id}/report`, { method: 'POST', token, body });
export const blockThreadApi = (id, on, token) => apiRequest(`/threads/${id}/block`, { method: 'POST', token, body: { on } });
export const assignThreadApi = (id, assigneeId, token) => apiRequest(`/threads/${id}/assign`, { method: 'POST', token, body: { assigneeId } });
export const bookingActionApi = (id, action, body, token) => apiRequest(`/bookings/${id}/${action}`, { method: 'POST', token, body: body || {} });
export const reviewEligibilityApi = (id, token, signal) => apiRequest(`/bookings/${id}/review-eligibility`, { token, signal });
export const listAdminEnquiriesApi = (token, query, signal) => apiRequest('/admin/enquiries', { token, query, signal });
export const getEnquiryDeskApi = (token, signal) => apiRequest('/admin/enquiry-desk', { token, signal });
export const getEnquiryCaseApi = (kind, id, token, signal) => apiRequest(`/admin/enquiry-desk/${kind}/${id}`, { token, signal });
export const revealEnquiryContactApi = (kind, id, reason, token) => apiRequest(`/admin/enquiry-desk/${kind}/${id}/reveal`, { method: 'POST', token, body: { reason } });
export const replyEnquiryDeskApi = (kind, id, body, token) => apiRequest(`/admin/enquiry-desk/${kind}/${id}/reply`, { method: 'POST', token, body });
export const escalateEnquiryDeskApi = (kind, id, token) => apiRequest(`/admin/enquiry-desk/${kind}/${id}/escalate`, { method: 'POST', token, body: {} });
export const resolveEnquiryDeskApi = (kind, id, note, token) => apiRequest(`/admin/enquiry-desk/${kind}/${id}/resolve`, { method: 'POST', token, body: { note } });
export const listAdminReportsApi = (token, signal) => apiRequest('/admin/reports', { token, signal });
export const getAdminReportApi = (id, token, signal) => apiRequest(`/admin/reports/${id}`, { token, signal });
export const loadReportThreadApi = (id, reason, token) => apiRequest(`/admin/reports/${id}/thread`, { method: 'POST', token, body: { reason } });
export const getAdminSettingApi = (key, token, signal) => apiRequest(`/admin/settings/${encodeURIComponent(key)}`, { token, signal });
export const putAdminSettingApi = (key, value, token) => apiRequest(`/admin/settings/${encodeURIComponent(key)}`, { method: 'PUT', token, body: { value } });
export const addEnquiryNoteApi = (id, body, token) => apiRequest(`/admin/enquiries/${id}/notes`, { method: 'POST', token, body: { body } });
export const markEnquirySpamApi = (id, token) => apiRequest(`/admin/enquiries/${id}/spam`, { method: 'POST', token });
export const overrideEnquiryApi = (id, status, reason, token) => apiRequest(`/admin/enquiries/${id}/override`, { method: 'POST', token, body: { status, reason } });
