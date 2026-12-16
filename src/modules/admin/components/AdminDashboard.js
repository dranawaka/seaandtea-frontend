import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, Calendar, CheckCircle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock, Inbox, MessageCircle, Plus, RefreshCw, Trash2, Upload, UserCheck, Users } from 'lucide-react';
import { deleteProductApi, listAllNewsAdminApi, deleteNewsPostApi, getHomepageSliderApi, uploadHomepageSliderImageApi, deleteHomepageSliderImageApi, validateUploadFile, getAdminStatistics } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { fetchProductsFromApi } from '../../shop/data/shopProducts';
import AdminShell from './AdminShell';
import GuideApprovalQueue from './GuideApprovalQueue';
import { useDialog } from '../../../shared/context/DialogContext';

const panelClass = 'rounded-2xl border border-gray-200 bg-white shadow-sm';
const darkButtonClass = 'inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800';

function relativeTime(value) {
  if (!value) return '';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return '';
  const delta = Date.now() - time;
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;
  const phrase = (amount, unit) => `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;
  if (delta < minute) return 'just now';
  if (delta < hour) return phrase(Math.floor(delta / minute), 'minute');
  if (delta < day) return phrase(Math.floor(delta / hour), 'hour');
  if (delta < week) return phrase(Math.floor(delta / day), 'day');
  if (delta < month) return phrase(Math.floor(delta / week), 'week');
  if (delta < year) return phrase(Math.floor(delta / month), 'month');
  return phrase(Math.floor(delta / year), 'year');
}

function StatCard({ to, icon: Icon, iconClass, label, value, hint, hintClass, badge }) {
  return (
    <Link to={to} className="relative rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-card-hover">
      {badge != null && (
        <span className="absolute right-4 top-4 inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
          {badge}
        </span>
      )}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Icon className={`h-4 w-4 ${iconClass}`} />
        <span>{label}</span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">{value}</p>
      {hint ? <p className={`mt-1 text-sm ${hintClass || 'text-gray-400'}`}>{hint}</p> : <span className="mt-1 block h-5" aria-hidden="true" />}
    </Link>
  );
}

const AdminDashboard = () => {
  const { confirm } = useDialog();
  const { user, token } = useAuth();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);
  const [statsVersion, setStatsVersion] = useState(0);
  const [allProducts, setAllProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [newsLoading, setNewsLoading] = useState(false);
  const [allNews, setAllNews] = useState([]);
  const [newsPage, setNewsPage] = useState({ page: 0, size: 4, totalPages: 0, totalElements: 0 });
  const [deletingNewsId, setDeletingNewsId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [sliderImages, setSliderImages] = useState([]);
  const [sliderLoading, setSliderLoading] = useState(false);
  const [sliderUploading, setSliderUploading] = useState(false);
  const [deletingSliderId, setDeletingSliderId] = useState(null);
  const [sliderFile, setSliderFile] = useState(null);
  const [sliderAltText, setSliderAltText] = useState('');
  const [sliderSortOrder, setSliderSortOrder] = useState('');
  const [sliderDragOver, setSliderDragOver] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const data = await getAdminStatistics(token);
        if (!cancelled) {
          setStats(data);
          setStatsError(null);
        }
      } catch (err) {
        if (!cancelled) setStatsError(err.message || 'Failed to load statistics.');
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, token, statsVersion]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAllProducts();
      loadAllNews(0, 4);
      loadSliderImages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Load products from API only (no hardcoded or local fallback)
  const loadAllProducts = async () => {
    setProductsLoading(true);
    setError(null);
    try {
      const fromApi = await fetchProductsFromApi(token);
      setAllProducts(Array.isArray(fromApi) ? fromApi : []);
    } catch (err) {
      console.warn('Products API unavailable:', err);
      setAllProducts([]);
      setError(err.message || 'Failed to load products. Check that the backend is running.');
    } finally {
      setProductsLoading(false);
    }
  };

  // Delete product (admin) via API or local
  const deleteProduct = async (productId) => {
    if (!(await confirm({
      title: 'Remove this product?',
      message: 'It will disappear from the shop. This cannot be undone.',
      confirmLabel: 'Remove product',
      danger: true
    }))) return;
    try {
      if (token) {
        await deleteProductApi(productId, token);
        setSuccess('Product removed successfully.');
      } else {
        setAllProducts(prev => prev.filter(p => p.id !== productId));
        setSuccess('Product removed successfully.');
      }
      setAllProducts(prev => prev.filter(p => p.id !== productId));
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message || 'Failed to remove product.');
    }
  };

  // Load all news posts (admin) – GET /news/admin/all
  const loadAllNews = async (page = 0, size = 4) => {
    try {
      setNewsLoading(true);
      setError(null);
      const data = await listAllNewsAdminApi({ page, size }, token);
      const list = data.content ?? [];
      setAllNews(list);
      setNewsPage(prev => ({
        ...prev,
        page: data.number ?? page,
        size: data.size ?? size,
        totalPages: data.totalPages ?? 0,
        totalElements: data.totalElements ?? list.length
      }));
    } catch (err) {
      console.error('Error loading news:', err);
      setAllNews([]);
      setError(err.message || 'Failed to load news posts.');
    } finally {
      setNewsLoading(false);
    }
  };

  // Delete news post (admin)
  const deleteNewsPost = async (postId) => {
    if (!(await confirm({
      title: 'Delete this article?',
      message: 'Its likes and comments will be deleted too. This cannot be undone.',
      confirmLabel: 'Delete article',
      danger: true
    }))) return;
    try {
      setDeletingNewsId(postId);
      setError(null);
      await deleteNewsPostApi(postId, token);
      setAllNews(prev => prev.filter(p => p.id !== postId));
      setNewsPage(prev => ({ ...prev, totalElements: Math.max(0, (prev.totalElements || 0) - 1) }));
      setSuccess('Post deleted.');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message || 'Failed to delete post.');
    } finally {
      setDeletingNewsId(null);
    }
  };

  const loadSliderImages = async () => {
    try {
      setSliderLoading(true);
      setError(null);
      const list = await getHomepageSliderApi();
      setSliderImages(Array.isArray(list) ? list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)) : []);
    } catch (err) {
      console.error('Error loading homepage slider:', err);
      setSliderImages([]);
      setError(err.message || 'Failed to load homepage slider.');
    } finally {
      setSliderLoading(false);
    }
  };

  const uploadSliderImage = async (e) => {
    e.preventDefault();
    const file = sliderFile || (e.target?.files?.[0]);
    if (!file) {
      setError('Please select an image (JPEG, PNG, WebP; max 10 MB).');
      return;
    }
    const err = validateUploadFile(file);
    if (err) {
      setError(err);
      return;
    }
    try {
      setSliderUploading(true);
      setError(null);
      const options = {};
      if (sliderAltText.trim()) options.altText = sliderAltText.trim();
      if (sliderSortOrder !== '' && !Number.isNaN(Number(sliderSortOrder))) options.sortOrder = Number(sliderSortOrder);
      await uploadHomepageSliderImageApi(file, options, token);
      setSuccess('Slider image added.');
      setTimeout(() => setSuccess(null), 3000);
      setSliderFile(null);
      setSliderAltText('');
      setSliderSortOrder('');
      const input = document.getElementById('slider-file-input');
      if (input) input.value = '';
      loadSliderImages();
    } catch (err) {
      setError(err.message || 'Failed to upload slider image.');
    } finally {
      setSliderUploading(false);
    }
  };

  const deleteSliderImage = async (id) => {
    if (!(await confirm({
      title: 'Remove this image?',
      message: 'It will disappear from the home page slider.',
      confirmLabel: 'Remove image',
      danger: true
    }))) return;
    try {
      setDeletingSliderId(id);
      setError(null);
      await deleteHomepageSliderImageApi(id, token);
      setSliderImages(prev => prev.filter((s) => s.id !== id));
      setSuccess('Slider image removed.');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message || 'Failed to remove slider image.');
    } finally {
      setDeletingSliderId(null);
    }
  };

  const statNumber = (value) => (
    statsLoading && !stats
      ? <span className="inline-block h-8 w-16 animate-pulse rounded bg-gray-100" aria-label="Loading" />
      : (stats ? Number(value || 0).toLocaleString() : '—')
  );

  const articleLine = (post) => {
    const status = post.isPublished ? 'Published' : 'Draft';
    const when = relativeTime(post.createdAt);
    const views = post.isPublished ? `${Number(post.viewCount) || 0} views` : '';
    return [status, when, views].filter(Boolean).join(' · ');
  };

  const productLine = (product) => {
    const price = Number(product.price);
    const money = Number.isFinite(price) ? `$${price.toFixed(2)}` : '';
    const stock = product.inStock === false ? 'unavailable' : 'in stock';
    return [money, stock].filter(Boolean).join(' · ');
  };

  const reports = Number(stats?.openReports) || 0;
  const showPager = newsPage.totalPages > 1;

  const takeSliderFile = (file) => {
    if (!file) return;
    const problem = validateUploadFile(file);
    if (problem) {
      setError(problem);
      setSliderFile(null);
      return;
    }
    setError(null);
    setSliderFile(file);
  };

  return (
    <AdminShell title="Admin Dashboard" description="Approve guides waiting in the queue, and manage the shop, articles, and homepage.">
      {error && (
        <div className="mb-6 flex rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-400" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 flex rounded-xl border border-green-200 bg-green-50 p-4">
          <CheckCircle className="h-5 w-5 flex-shrink-0 text-green-400" />
          <p className="ml-3 text-sm text-green-800">{success}</p>
        </div>
      )}

      {statsError && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {statsError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard to="/admin/users" icon={Users} iconClass="text-gray-400" label="Total Users" value={statNumber(stats?.totalUsers)} hint="registered" />
        <StatCard to="/admin/guides?status=VERIFIED" icon={UserCheck} iconClass="text-emerald-600" label="Verified Guides" value={statNumber(stats?.verifiedGuides)} hint="approved" hintClass="text-emerald-600" />
        <StatCard
          to="/admin/guides"
          icon={Clock}
          iconClass="text-amber-500"
          label="Pending Guides"
          value={statNumber(stats?.pendingGuides)}
          hint="awaiting review"
          badge={stats ? Number(stats.pendingGuides || 0).toLocaleString() : null}
        />
        <StatCard to="/admin/bookings" icon={Calendar} iconClass="text-gray-400" label="Bookings" value={statNumber(stats?.totalBookings)} hint="all bookings" />
        <StatCard to="/admin/enquiries" icon={Inbox} iconClass="text-gray-400" label="Waiting for a reply" value={statNumber(stats?.enquiriesPending)} hint="pending" />
        <StatCard to="/admin/enquiries" icon={MessageCircle} iconClass="text-gray-400" label="In conversation" value={statNumber(stats?.enquiriesReplied)} hint="replied" />
        <StatCard to="/admin/enquiries" icon={CheckCircle} iconClass="text-emerald-600" label="Arranged" value={statNumber(stats?.enquiriesArranged)} hint="arranged" hintClass="text-emerald-600" />
        <StatCard
          to="/admin/reports?status=OPEN"
          icon={AlertTriangle}
          iconClass={reports > 0 ? 'text-amber-500' : 'text-gray-400'}
          label="Open reports"
          value={statNumber(stats?.openReports)}
          hint={stats ? (reports === 0 ? 'none open' : reports === 1 ? 'open report' : 'open reports') : ''}
          hintClass={reports > 0 ? 'text-amber-600' : 'text-gray-400'}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <GuideApprovalQueue
            token={token}
            status="PENDING"
            variant="compact"
            onChanged={() => setStatsVersion((version) => version + 1)}
          />

          <section className={panelClass}>
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-900">
                Articles
                <span className="ml-2 inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  {newsPage.totalElements ?? allNews.length}
                </span>
              </h2>
              <Link to="/admin/news/new" className={darkButtonClass}>
                <Plus className="h-4 w-4" />
                Write article
              </Link>
            </div>

            {newsLoading ? (
              <p className="px-5 pb-6 text-sm text-gray-500">Loading articles...</p>
            ) : allNews.length === 0 ? (
              <p className="px-5 pb-6 text-sm text-gray-500">No articles yet. Write one to get started.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {allNews.map((post) => (
                  <li key={post.id} className="flex items-center gap-3 px-5 py-3">
                    <Link to={`/admin/news/${post.id}/edit`} className="h-12 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {post.coverImageUrl ? (
                        <img src={post.coverImageUrl} alt="" className="h-12 w-16 object-cover" />
                      ) : (
                        <span className="block h-12 w-16 bg-gradient-to-br from-primary-100 to-primary-200" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/news/${post.id}/edit`} className="block truncate text-sm font-semibold text-gray-900 hover:text-primary-700">
                        {post.title}
                      </Link>
                      <p className="truncate text-xs text-gray-500">{articleLine(post)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteNewsPost(post.id)}
                      disabled={deletingNewsId === post.id}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label={`Delete ${post.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {showPager && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-5 py-3">
                <p className="text-sm text-gray-500">
                  Page {newsPage.page + 1} of {Math.max(1, newsPage.totalPages)}
                </p>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => loadAllNews(0, newsPage.size)} disabled={newsLoading || newsPage.page <= 0} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="First page">
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => loadAllNews(newsPage.page - 1, newsPage.size)} disabled={newsLoading || newsPage.page <= 0} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Previous page">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => loadAllNews(newsPage.page + 1, newsPage.size)} disabled={newsLoading || newsPage.page >= Math.max(1, newsPage.totalPages) - 1} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Next page">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => loadAllNews(Math.max(0, newsPage.totalPages - 1), newsPage.size)} disabled={newsLoading || newsPage.page >= Math.max(1, newsPage.totalPages) - 1} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Last page">
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className={panelClass}>
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-900">
                Product Management
                <span className="ml-1.5 font-medium text-gray-400">({allProducts.length})</span>
              </h2>
              <Link to="/admin/product/new" className={darkButtonClass}>
                <Plus className="h-4 w-4" />
                Add product
              </Link>
            </div>

            {productsLoading ? (
              <p className="px-5 pb-6 text-sm text-gray-500">Loading products...</p>
            ) : allProducts.length === 0 ? (
              <p className="px-5 pb-6 text-sm text-gray-500">No products found.</p>
            ) : (
              <ul className="max-h-[28rem] divide-y divide-gray-100 overflow-y-auto">
                {allProducts.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 px-5 py-3">
                    <Link to={`/admin/product/${product.id}/edit`} className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {product.image ? (
                        <img src={product.image} alt="" className="h-12 w-12 object-cover" />
                      ) : (
                        <span className="block h-12 w-12 bg-gradient-to-br from-amber-50 to-amber-100" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/product/${product.id}/edit`} className="block truncate text-sm font-semibold text-gray-900 hover:text-primary-700">
                        {product.title}
                      </Link>
                      <p className="truncate text-xs text-gray-500">{productLine(product)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteProduct(product.id)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${product.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={panelClass}>
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-900">
                Homepage Slider
                <span className="ml-1.5 font-medium text-gray-400">({sliderImages.length})</span>
              </h2>
              <button
                type="button"
                onClick={loadSliderImages}
                disabled={sliderLoading}
                className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${sliderLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <form onSubmit={uploadSliderImage} className="px-5 pb-4">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setSliderDragOver(true);
                }}
                onDragLeave={() => setSliderDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setSliderDragOver(false);
                  takeSliderFile(event.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center rounded-xl border border-dashed px-4 py-8 text-center ${sliderDragOver ? 'border-primary-400 bg-primary-50' : 'border-gray-300 bg-gray-50'}`}
              >
                <Upload className="h-5 w-5 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">
                  {sliderFile ? sliderFile.name : 'Drag & drop banner image or browse files (Max 10 MB)'}
                </p>
                <button
                  type="button"
                  onClick={() => document.getElementById('slider-file-input')?.click()}
                  className="mt-3 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Choose File
                </button>
                <input
                  id="slider-file-input"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => takeSliderFile(event.target.files?.[0])}
                />
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={sliderAltText}
                  onChange={(event) => setSliderAltText(event.target.value)}
                  placeholder="Alt text (optional)"
                  className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
                <input
                  type="number"
                  min="0"
                  value={sliderSortOrder}
                  onChange={(event) => setSliderSortOrder(event.target.value)}
                  placeholder="Sort order"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:w-32"
                />
                <button type="submit" disabled={sliderUploading || !sliderFile} className={`${darkButtonClass} justify-center disabled:cursor-not-allowed disabled:opacity-50`}>
                  <Plus className="h-4 w-4" />
                  {sliderUploading ? 'Uploading…' : 'Add image'}
                </button>
              </div>
            </form>

            {sliderLoading ? (
              <p className="px-5 pb-6 text-sm text-gray-500">Loading slider images…</p>
            ) : sliderImages.length === 0 ? (
              <p className="px-5 pb-6 text-sm text-gray-500">No slider images yet. Add one to show it on the homepage.</p>
            ) : (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {sliderImages.map((img, index) => (
                  <li key={img.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="h-12 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      <img src={img.imageUrl} alt={img.altText || ''} className="h-12 w-16 object-cover" />
                    </div>
                    <p className="min-w-0 flex-1 truncate text-sm text-gray-800">{img.altText || 'Untitled banner'}</p>
                    <span className="text-sm tabular-nums text-gray-400">{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => deleteSliderImage(img.id)}
                      disabled={deletingSliderId === img.id}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label="Remove slider image"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
};

export default AdminDashboard;
