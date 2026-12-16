import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Copy, Edit3, Eye, MapPin, Pause, Play, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { API_CONFIG, buildApiUrl, getGuideDashboard, logApiCall, saveTourListing } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useDialog } from '../../../shared/context/DialogContext';
import { TOUR_CATEGORIES } from '../../../shared/data/destinations';
import { getTourImageUrl } from '../../../shared/utils/imageUtils';
import { STATUS_LABELS, TOUR_TEMPLATES, guideGate, routeCardLabel } from '../create/tourListing';

const FILTERS = ['', 'DRAFT', 'PRIVATE', 'PENDING_APPROVAL', 'PUBLISHED', 'PAUSED'];

function listingStatus(tour) {
  if (tour.listingStatus) return tour.listingStatus;
  return tour.isActive === false ? 'PRIVATE' : 'PUBLISHED';
}

export default function GuideTours() {
  const { confirm } = useDialog();
  const navigate = useNavigate();
  const { user, token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [tours, setTours] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [canPublish, setCanPublish] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate('/login');
  }, [authLoading, isAuthenticated, navigate]);

  const loadTours = useCallback(async () => {
    try {
      const url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.GUIDE_TOURS);
      const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      logApiCall('GET', url, null, response);
      if (response.status === 404) {
        setTours([]);
        setMessage('No guide profile is linked to this account.');
        return;
      }
      if (!response.ok) throw new Error('Failed to load tours');
      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.content || []);
      setTours(list);
    } catch (error) {
      setMessage(error.message || 'Failed to load tours');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || (user?.role !== 'GUIDE' && user?.role !== 'ADMIN')) {
      if (user) setIsLoading(false);
      return;
    }
    loadTours();
    getGuideDashboard(token).then((data) => setCanPublish(guideGate(data).canPublish)).catch(() => setCanPublish(false));
  }, [token, user, loadTours]);

  const removeTour = async (tourId) => {
    if (!(await confirm({
      title: 'Delete this tour?',
      message: 'It will leave the public site. This cannot be undone.',
      confirmLabel: 'Delete tour',
      danger: true
    }))) return;
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.TOURS.DELETE, { id: tourId });
    const response = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setMessage(data.message || 'Failed to delete tour');
      return;
    }
    setMessage('Tour deleted.');
    await loadTours();
  };

  const setStatus = async (tour, status, validateForPublish) => {
    try {
      await saveTourListing({ listingStatus: status, validateForPublish }, token, tour.id);
      setMessage(status === 'PAUSED' ? 'Tour paused.' : 'Tour updated.');
      await loadTours();
    } catch (error) {
      setMessage(error.message || 'Could not update this tour');
    }
  };

  if (authLoading || !user) return <p className="p-8 text-ink/70">Loading…</p>;
  if (user.role !== 'GUIDE' && user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">My Tours</h1>
        <p className="mt-3 text-ink/70">Tour management is available on guide accounts.</p>
      </div>
    );
  }

  const filtered = tours.filter((tour) => {
    const status = listingStatus(tour);
    const haystack = `${tour.title || ''} ${tour.destination || ''} ${tour.startStopName || ''}`.toLowerCase();
    if (searchTerm && !haystack.includes(searchTerm.toLowerCase())) return false;
    if (filterCategory && tour.category !== filterCategory) return false;
    if (filterStatus && status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-ink">My Tours</h1>
          <p className="text-ink/60">Drafts, private listings, and published experiences.</p>
        </div>
        <button type="button" onClick={() => navigate('/create-tour')} className="inline-flex items-center rounded-lg bg-primary-800 px-4 py-2 text-sm font-semibold text-white">
          <Plus className="mr-2 h-4 w-4" /> Create New Tour
        </button>
      </div>
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
        <p className="text-sm font-semibold text-ink">Start from a Sri Lanka route</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TOUR_TEMPLATES.map((template) => (
            <button type="button" key={template.id} onClick={() => navigate(`/create-tour?template=${template.id}`)} className="rounded-full border border-primary-100 px-3 py-1 text-sm font-semibold text-primary-800">
              {template.name}
            </button>
          ))}
        </div>
      </div>
      {message && <p className="mb-4 rounded-lg border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-900">{message}</p>}
      <div className="mb-6 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input className="input-field pl-9" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search tours" />
        </div>
        <select className="input-field" value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)}>
          <option value="">All categories</option>
          {TOUR_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <select className="input-field" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}>
          {FILTERS.map((status) => <option key={status || 'all'} value={status}>{status ? STATUS_LABELS[status] : 'All statuses'}</option>)}
        </select>
        <button type="button" className="rounded-lg border px-3 text-sm font-semibold" onClick={() => { setSearchTerm(''); setFilterCategory(''); setFilterStatus(''); }}>
          <X className="mr-1 inline h-4 w-4" /> Clear
        </button>
      </div>
      {isLoading ? <p className="text-ink/60">Loading tours…</p> : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-semibold text-ink">No tours found</p>
          <button type="button" className="mt-4 rounded-lg bg-primary-800 px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate('/create-tour')}>Create your first tour</button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tour) => {
            const status = listingStatus(tour);
            const place = tour.startStopName
              ? (tour.stopCount > 1 ? `${tour.startStopName} · ${tour.stopCount} stops` : tour.startStopName)
              : (routeCardLabel(tour.listingDetails?.routeStops) || tour.destination || 'Sri Lanka');
            return (
              <article key={tour.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="relative h-40 bg-sand">
                  {getTourImageUrl(tour) && <img src={getTourImageUrl(tour)} alt="" className="h-full w-full object-cover" />}
                  <span className="absolute left-3 top-3 rounded-full bg-white px-2 py-1 text-xs font-bold text-ink">{STATUS_LABELS[status] || status}</span>
                </div>
                <div className="space-y-2 p-4">
                  <h2 className="font-bold text-ink">{tour.title}</h2>
                  <p className="line-clamp-2 text-sm text-ink/70">{tour.listingDetails?.shortSummary || tour.description}</p>
                  <p className="flex items-center text-sm text-ink/70"><MapPin className="mr-1 h-4 w-4" />{place}</p>
                  <p className="flex items-center gap-3 text-sm text-ink/70">
                    <span className="inline-flex items-center"><Clock className="mr-1 h-4 w-4" />{tour.durationHours ? `${tour.durationHours} hours` : 'Duration not set'}</span>
                    <span className="inline-flex items-center"><Users className="mr-1 h-4 w-4" />{tour.maxGroupSize || '—'}</span>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Link to={`/tour/${tour.id}`} className="inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold"><Eye className="mr-1 h-4 w-4" />View</Link>
                    <button type="button" onClick={() => navigate(`/edit-tour/${tour.id}`)} className="inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold"><Edit3 className="mr-1 h-4 w-4" />Edit</button>
                    <button type="button" onClick={() => navigate(`/create-tour?from=${tour.id}`)} className="inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold"><Copy className="mr-1 h-4 w-4" />Duplicate</button>
                    {status === 'PUBLISHED' && (
                      <button type="button" onClick={() => setStatus(tour, 'PAUSED', false)} className="inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold"><Pause className="mr-1 h-4 w-4" />Pause</button>
                    )}
                    {status === 'PAUSED' && (
                      <button type="button" onClick={() => setStatus(tour, canPublish ? 'PUBLISHED' : 'PENDING_APPROVAL', true)} className="inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold"><Play className="mr-1 h-4 w-4" />Resume</button>
                    )}
                    <button type="button" onClick={() => removeTour(tour.id)} className="inline-flex items-center rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
