import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Filter, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { getVerifiedGuidesPaginated } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { PLACEHOLDER_IMAGES, handleImageError } from '../../../shared/utils/imageUtils';
import { coverStyle } from '../../events/utils/cover';
import { FEATURE_ENQUIRIES_ENABLED } from '../../../shared/config/features';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { PAGES } from '../../../shared/seo/publicPages';

const NEW_GUIDE_MS = 30 * 24 * 60 * 60 * 1000;
const VISIBLE_TAG_COUNT = 4;

function tagLabel(item, key) {
  if (typeof item === 'string') return item.trim();
  if (!item || typeof item !== 'object') return '';
  const value = item[key];
  return typeof value === 'string' ? value.trim() : '';
}

function guideTags(guide) {
  const names = [
    ...(guide.languages || []).map((item) => tagLabel(item, 'language')),
    ...(guide.specialties || []).map((item) => tagLabel(item, 'specialty'))
  ].filter(Boolean);
  return [...new Set(names)];
}

function formatRate(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  const amount = Math.round(number * 100) / 100;
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function priceParts(guide) {
  const daily = formatRate(guide.dailyRate);
  const hourly = formatRate(guide.hourlyRate);
  if (daily && hourly) return { amount: daily, suffix: `/ day (${hourly}/hr)` };
  if (daily) return { amount: daily, suffix: '/ day' };
  if (hourly) return { amount: hourly, suffix: '/hr' };
  return null;
}

function isNewGuide(createdAt) {
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return false;
  return created >= Date.now() - NEW_GUIDE_MS;
}

function replyMeta(guide) {
  const hours = Number(guide.responseTimeHours);
  const replyHours = Number.isFinite(hours) && hours > 0 ? Math.round(hours) : 24;
  const reply = `Replies within ${replyHours}h`;
  const tours = Number(guide.tours) || 0;
  if (tours <= 0) return reply;
  const label = tours === 1 ? 'tour' : 'tours';
  return `${tours} ${label} · ${reply}`;
}

function nameInitial(name) {
  const letter = (name || 'G').trim().charAt(0).toUpperCase();
  return letter || 'G';
}

function GuideCard({ guide, user, isAuthenticated, navigate }) {
  const hasPhoto = Boolean(guide.image) && guide.image !== PLACEHOLDER_IMAGES.GUIDE;
  const photoStyle = coverStyle({
    imageFocusX: guide.imageFocusX,
    imageFocusY: guide.imageFocusY,
    imageFocusZoom: guide.imageFocusZoom
  });
  const tags = guideTags(guide);
  const visibleTags = tags.slice(0, VISIBLE_TAG_COUNT);
  const extraCount = tags.length - visibleTags.length;
  const price = priceParts(guide);
  const initial = nameInitial(guide.name);
  const canMessage = Boolean(guide.userId) && user?.id !== guide.userId;

  const openMessage = () => {
    navigate(FEATURE_ENQUIRIES_ENABLED
      ? `/messages/new?providerType=GUIDE&providerId=${guide.id}`
      : '/messages', FEATURE_ENQUIRIES_ENABLED ? undefined : {
      state: {
        startConversation: {
          partnerId: guide.userId,
          partnerName: guide.name,
          partnerRole: 'GUIDE'
        }
      }
    });
  };

  return (
    <article className="card grid grid-cols-1 overflow-hidden sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)]">
      <div className="relative aspect-[3/2] w-full sm:aspect-auto sm:min-h-[11rem]">
        <div className="absolute inset-0 overflow-hidden">
          {hasPhoto ? (
            <img
              src={guide.image}
              alt={guide.name}
              className="h-full w-full object-cover"
              style={photoStyle}
              onError={(event) => handleImageError(event, 'GUIDE')}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-primary-800 via-primary-700 to-accent-600 text-white">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-2xl font-semibold">
                {initial}
              </div>
              <p className="mt-2 text-sm font-medium tracking-wide">Local guide</p>
            </div>
          )}
        </div>
        <span className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold shadow-sm ${guide.isAvailable ? 'text-emerald-700' : 'text-ink/60'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${guide.isAvailable ? 'bg-emerald-500' : 'bg-ink/30'}`} />
          {guide.isAvailable ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <div className="flex min-w-0 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-primary-900">{guide.name}</h3>
          {isNewGuide(guide.createdAt) && (
            <span className="shrink-0 rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
              New
            </span>
          )}
        </div>
        {guide.subtitle && (
          <p className="mt-0.5 truncate text-sm text-ink/60">{guide.subtitle}</p>
        )}
        <p className="mt-0.5 text-sm text-ink/60">{replyMeta(guide)}</p>
        {guide.bio && (
          <p className="mt-3 line-clamp-2 text-sm text-ink/70">{guide.bio}</p>
        )}
        {visibleTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {visibleTags.map((tag) => (
              <span key={tag} className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700">
                {tag}
              </span>
            ))}
            {extraCount > 0 && (
              <span className="text-xs font-medium text-ink/50">+{extraCount} more</span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-100 pt-4">
          {price ? (
            <p className="text-sm text-ink/70">
              From <span className="font-semibold text-primary-900">{price.amount}</span> {price.suffix}
            </p>
          ) : <span />}
          <div className="flex flex-wrap gap-2">
            <Link to={`/guide/${guide.id}`} className="btn-outline px-4 py-2 text-center text-sm">
              View profile
            </Link>
            {canMessage ? (
              isAuthenticated ? (
                <button type="button" onClick={openMessage} className="btn-primary px-4 py-2 text-sm">
                  Message
                </button>
              ) : (
                <Link to="/login" className="btn-primary px-4 py-2 text-center text-sm">
                  Message
                </Link>
              )
            ) : (
              <Link to={`/guide/${guide.id}`} className="btn-outline px-4 py-2 text-center text-sm">
                View profile
              </Link>
            )}
          </div>
        </div>
        </div>
      </div>
    </article>
  );
}

const Guides = () => {
  usePageMeta({
    title: PAGES.guides.title,
    description: PAGES.guides.description,
    canonical: PAGES.guides.path,
    image: PAGES.guides.image
  });
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState('');
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [locations, setLocations] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    loadGuides();
    loadFilterOptions();
  }, [currentPage, pageSize]);

  const loadGuides = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the new paginated endpoint for verified guides
      const response = await getVerifiedGuidesPaginated(currentPage, pageSize);
      const isPage = response && Array.isArray(response.content);
      const guideList = isPage ? response.content : (Array.isArray(response) ? response : null);
      if (!guideList) {
        throw new Error('Guides response was not a list');
      }

      setTotalPages(isPage ? (response.totalPages || 0) : 1);
      setTotalElements(isPage ? (response.totalElements || guideList.length) : guideList.length);

      const transformedGuides = guideList.map(guide => {
          // Extract profile picture from various possible field names
          const profilePicture = guide.profileImageUrl || 
                                guide.profilePictureUrl || 
                                guide.userProfilePictureUrl ||
                                guide.user?.profilePictureUrl || 
                                guide.user?.profileImageUrl ||
                                guide.imageUrl || 
                                guide.image ||
                                null;
          
          const personName = (guide.fullName || `${guide.userFirstName || ''} ${guide.userLastName || ''}`).replace(/\s+/g, ' ').trim();
          const companyName = (guide.companyName || '').trim();
          const location = guide.address || guide.location || 'Sri Lanka';
          const name = personName || companyName || 'Guide';
          const subtitle = [companyName && companyName !== name ? companyName : '', location].filter(Boolean).join(' · ');
          return {
            id: guide.id,
            name,
            subtitle,
            image: profilePicture || PLACEHOLDER_IMAGES.GUIDE,
            imageFocusX: guide.imageFocusX,
            imageFocusY: guide.imageFocusY,
            imageFocusZoom: guide.imageFocusZoom,
            location,
            tours: guide.totalTours || 0,
            hourlyRate: guide.hourlyRate ?? null,
            dailyRate: guide.dailyRate ?? null,
            languages: Array.isArray(guide.languages) ? guide.languages : [],
            specialties: Array.isArray(guide.specialties) ? guide.specialties : [],
            bio: (guide.bio || '').trim(),
            responseTimeHours: guide.responseTimeHours,
            createdAt: guide.createdAt || null,
            isAvailable: Boolean(guide.isAvailable),
            userId: guide.userId ?? guide.user?.id ?? null
          };
        });

      setGuides(transformedGuides);
    } catch (error) {
      console.error('Error loading guides:', error);
      setError('We could not load guides right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      // Load locations, languages, and specialties from the guides data
      // This will be populated after guides are loaded
    } catch (error) {
      console.error('Error loading filter options:', error);
    }
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setCurrentPage(0); // Reset to first page when changing page size
  };

  const handleSearch = async () => {
    // Reset pagination when searching
    setCurrentPage(0);
    // Reload guides with current filters
    await loadGuides();
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedLocation('');
    setSelectedLanguage('');
    setSelectedSpecialty('');
    setSelectedAvailability('');
    loadGuides();
  };

  // Update filter options when guides are loaded
  useEffect(() => {
    if (guides.length > 0) {
      // Extract unique locations
      const uniqueLocations = [...new Set(guides.map(guide => guide.location))].filter(Boolean);
      setLocations(uniqueLocations);
      
      // Extract unique languages
      const allLanguages = guides.flatMap(guide => guide.languages);
      const uniqueLanguages = [...new Set(allLanguages.map(lang => 
        typeof lang === 'string' ? lang : lang.language
      ))].filter(Boolean);
      setLanguages(uniqueLanguages);
      
      // Extract unique specialties
      const allSpecialties = guides.flatMap(guide => guide.specialties);
      const uniqueSpecialties = [...new Set(allSpecialties.map(spec => 
        typeof spec === 'string' ? spec : spec.specialty
      ))].filter(Boolean);
      setSpecialties(uniqueSpecialties);
    }
  }, [guides]);

  if (loading && guides.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading guides…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p className="font-bold">Error loading guides</p>
            <p>{error}</p>
          </div>
          <button 
            onClick={loadGuides}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700 mb-3">Verified locals</p>
          <h1 className="font-display text-4xl md:text-5xl font-medium text-primary-900 mb-4">
            Find your perfect Sri Lankan guide
          </h1>
          <p className="text-lg text-ink/70 max-w-2xl mx-auto">
            Connect with verified local guides from Sri Lanka. Register and message a guide to arrange a trip. Payment stays between you and the guide.
          </p>
          {user?.role !== 'GUIDE' && user?.role !== 'ADMIN' && (
            <Link
              to={isAuthenticated ? '/guide-profile' : '/register?type=guide'}
              className="btn-primary mt-6 inline-flex"
            >
              Become a guide
            </Link>
          )}
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="grid md:grid-cols-6 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search guides..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
            
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="input-field"
            >
              <option value="">All Locations</option>
              {locations.map(location => (
                <option key={location} value={location}>{location}</option>
              ))}
            </select>
            
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="input-field"
            >
              <option value="">All Languages</option>
              {languages.map(language => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>

            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="input-field"
            >
              <option value="">All Specialties</option>
              {specialties.map(specialty => (
                <option key={specialty} value={specialty}>{specialty}</option>
              ))}
            </select>

            <select
              value={selectedAvailability}
              onChange={(e) => setSelectedAvailability(e.target.value)}
              className="input-field"
            >
              <option value="">All Availability</option>
              <option value="true">Available Only</option>
              <option value="false">Unavailable Only</option>
            </select>
            
            <button 
              onClick={handleSearch}
              className="btn-primary flex items-center justify-center"
            >
              <Filter className="h-5 w-5 mr-2" />
              Apply Filters
            </button>
          </div>
        </div>

        {/* Loading Indicator for Pagination */}
        {loading && guides.length > 0 && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading more guides...</p>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {guides.map((guide) => (
            <GuideCard
              key={guide.id}
              guide={guide}
              user={user}
              isAuthenticated={isAuthenticated}
              navigate={navigate}
            />
          ))}
        </div>

        {guides.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No guides found matching your criteria.</p>
            <button 
              onClick={clearFilters}
              className="btn-outline mt-4"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-700">
                Showing {guides.length} of {totalElements} guides
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Page size:</span>
                <select
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
                  className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
                className="btn-outline px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = Math.max(0, Math.min(totalPages - 1, currentPage - 2 + i));
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`px-3 py-2 rounded-md text-sm font-medium ${
                        currentPage === pageNum
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {pageNum + 1}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => handlePageChange(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage === totalPages - 1}
                className="btn-outline px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Guides;

