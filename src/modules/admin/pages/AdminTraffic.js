import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock, Download, ExternalLink, Globe, MapPin, Network, Search } from 'lucide-react';
import { getAdminTrafficLive, getAdminTrafficPages } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const RANGES = [
  { id: '7d', label: '7 days', compare: 'vs last week' },
  { id: '30d', label: '30 days', compare: 'vs prior 30 days' },
  { id: 'all', label: 'All time', compare: '' }
];

const LIVE_PAGE_SIZE = 8;
const LIST_PAGE_SIZE = 6;
const TABLE_PAGE_SIZE = 10;

const regionNames = typeof Intl !== 'undefined' && Intl.DisplayNames
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null;

const countryLabel = (code) => {
  if (!code || code === 'Unknown') return 'Unknown';
  try {
    return regionNames ? regionNames.of(code) : code;
  } catch (error) {
    return code;
  }
};

const flagEmoji = (code) => {
  if (!code || code === 'Unknown' || !/^[A-Za-z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...code.toUpperCase().split('').map((char) => 127397 + char.charCodeAt(0)));
};

const placeLabel = (country, city) => {
  const name = countryLabel(country);
  return city ? `${city}, ${name}` : name;
};

const seenLabel = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes === 1) return '1 minute ago';
  return `${minutes} minutes ago`;
};

const periodChange = (current, previous) => {
  if (previous == null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

const formatChange = (value) => `${value > 0 ? '+' : ''}${value}%`;

const safePath = (path) => (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null);

const Sparkline = ({ values, label }) => {
  if (!Array.isArray(values) || values.length < 2) return null;
  const points = values;
  const max = Math.max(...points, 1);
  const width = 100;
  const height = 32;
  const coords = points.map((value, index) => {
    const x = points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
    const y = height - 3 - (value / max) * (height - 8);
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-8 w-24 text-emerald-600" role="img" aria-label={label}>
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={coords} />
    </svg>
  );
};

const usePagedRows = (items, pageSize) => {
  const [page, setPage] = useState(0);
  const list = items || [];
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const start = current * pageSize;
  return {
    page: current,
    pageCount,
    total: list.length,
    pageSize,
    rows: list.slice(start, start + pageSize),
    setPage
  };
};

const Pager = ({ page, pageCount, total, pageSize, onPage }) => {
  if (total <= pageSize) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-3">
      <p className="text-sm text-gray-500">
        Page {page + 1} of {pageCount} ({total} total)
      </p>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onPage(0)} disabled={page <= 0} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="First page">
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 0} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pageCount - 1} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onPage(Math.max(0, pageCount - 1))} disabled={page >= pageCount - 1} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Last page">
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const LivePulse = () => (
  <svg viewBox="0 0 80 24" className="h-6 w-16 text-emerald-500" aria-hidden="true">
    <polyline
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      points="0,16 14,16 20,16 26,5 32,20 38,11 44,16 80,16"
    />
  </svg>
);

const CountryChips = ({ countries }) => {
  const shown = (countries || []).slice(0, 5);
  if (shown.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600">
      {shown.map((entry) => (
        <span key={entry.country} className="inline-flex items-center gap-1">
          <span aria-hidden="true">{flagEmoji(entry.country)}</span>
          {countryLabel(entry.country)} ({entry.views})
        </span>
      ))}
    </div>
  );
};

const MetricCard = ({ label, value, previous, series, countries, compare, loading }) => {
  const change = periodChange(value, previous);
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {loading ? '…' : value}
          </p>
        </div>
        <Sparkline values={series} label={`${label} by day`} />
      </div>
      {change != null && compare && (
        <p className={`mt-2 text-xs font-medium ${change > 0 ? 'text-emerald-600' : change < 0 ? 'text-rose-600' : 'text-gray-500'}`}>
          {formatChange(change)} {compare}
        </p>
      )}
      <CountryChips countries={countries} />
    </div>
  );
};

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const downloadCsv = (filename, rows) => {
  const lines = [
    ['Page', 'Views', 'Where from'],
    ...rows.map((row) => [
      row.title,
      row.views,
      (row.countries || []).map((entry) => `${countryLabel(entry.country)} ${entry.views}`).join('; ')
    ])
  ];
  const blob = new Blob([lines.map((line) => line.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const PerformanceTable = ({ title, rows, empty, filename }) => {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => (row.title || '').toLowerCase().includes(needle));
  }, [query, rows]);
  const paged = usePagedRows(filtered, TABLE_PAGE_SIZE);
  const { setPage } = paged;
  const maxViews = Math.max(...filtered.map((row) => row.views), 1);

  useEffect(() => {
    setPage(0);
  }, [rows, setPage]);

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <div className="flex items-center gap-2">
          <label className="relative block">
            <span className="sr-only">Search {title}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder="Search..."
              className="w-44 rounded-lg border border-gray-200 py-1.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </label>
          <button
            type="button"
            onClick={() => downloadCsv(filename, filtered)}
            disabled={filtered.length === 0}
            className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
            aria-label={`Download ${title}`}
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">{empty}</div>
      ) : filtered.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">No pages match that search.</div>
      ) : (
        <div className="overflow-x-auto border-t border-gray-100">
          <table className="min-w-full">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                <th className="px-6 py-3 font-medium">Page</th>
                <th className="px-6 py-3 font-medium">Views</th>
                <th className="px-6 py-3 font-medium">Where from</th>
                <th className="px-6 py-3 font-medium">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.rows.map((row) => (
                <tr key={row.pageId}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{row.title}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="w-10 text-sm tabular-nums text-gray-900">{row.views}</span>
                      <div className="h-1.5 w-28 rounded-full bg-gray-100">
                        <div
                          className="h-1.5 rounded-full bg-emerald-600"
                          style={{ width: `${(row.views / maxViews) * 100}%`, minWidth: row.views > 0 ? '4px' : 0 }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-600">
                      {(row.countries || []).slice(0, 4).map((entry) => (
                        <span key={entry.country} className="inline-flex items-center gap-1">
                          <span aria-hidden="true">{flagEmoji(entry.country)}</span>
                          {countryLabel(entry.country)} {entry.views}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Sparkline values={row.series} label={`${row.title} trend`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={paged.page}
        pageCount={paged.pageCount}
        total={paged.total}
        pageSize={paged.pageSize}
        onPage={paged.setPage}
      />
    </div>
  );
};

const SideCard = ({ icon: Icon, title, meta, loading, loadingText, emptyText, items, renderItem }) => {
  const paged = usePagedRows(items, LIST_PAGE_SIZE);
  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 px-6 py-4">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-gray-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        </div>
        <p className="text-xs text-gray-400">{meta}</p>
      </div>
      {loading ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">{loadingText}</div>
      ) : items.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">{emptyText}</div>
      ) : (
        <>
          <ul className="space-y-4 border-t border-gray-100 px-6 py-4">
            {paged.rows.map((entry) => renderItem(entry))}
          </ul>
          <Pager
            page={paged.page}
            pageCount={paged.pageCount}
            total={paged.total}
            pageSize={paged.pageSize}
            onPage={paged.setPage}
          />
        </>
      )}
    </div>
  );
};

const AdminTraffic = () => {
  const { user, token } = useAuth();
  const [range, setRange] = useState('7d');
  const [live, setLive] = useState(null);
  const [pages, setPages] = useState(null);
  const [error, setError] = useState(null);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [liveSettled, setLiveSettled] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !token) return undefined;
    let cancelled = false;
    const loadLive = async () => {
      try {
        const data = await getAdminTrafficLive(token);
        if (!cancelled) {
          setLive(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load live traffic.');
      } finally {
        if (!cancelled) setLiveSettled(true);
      }
    };
    loadLive();
    const timer = window.setInterval(loadLive, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [user, token]);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        setPagesLoading(true);
        const data = await getAdminTrafficPages(token, range);
        if (!cancelled) {
          setPages(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load page views.');
      } finally {
        if (!cancelled) setPagesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, token, range]);

  const visitors = live?.visitors || [];
  const countries = live?.countries || [];
  const ips = live?.ips || [];
  const visitorPage = usePagedRows(visitors, LIVE_PAGE_SIZE);
  const activeVisitors = live ? live.activeVisitors : null;
  const selectedRange = RANGES.find((item) => item.id === range) || RANGES[0];
  const loadingNumbers = pagesLoading && !pages;

  return (
    <AdminShell title="Traffic" description="Live visitors, the IP addresses they connect from, and how many times pages are opened.">
      {error && (
        <div className="mb-6 flex rounded-md border border-red-200 bg-red-50 p-4">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-3 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-gray-900">Live now</h2>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                {!liveSettled
                  ? '…'
                  : `${activeVisitors || 0} active ${(activeVisitors || 0) === 1 ? 'visitor' : 'visitors'}`}
              </span>
            </div>
            <p className="text-xs text-gray-400">Last 2 minutes</p>
          </div>
          {!liveSettled ? (
            <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">Loading live visitors...</div>
          ) : visitors.length === 0 ? (
            <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">No visitors in the last 2 minutes.</div>
          ) : (
            <div className="overflow-x-auto border-t border-gray-100">
              <table className="min-w-full">
                <thead>
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                    <th className="px-6 py-3 font-medium">Page</th>
                    <th className="px-6 py-3 font-medium">From</th>
                    <th className="px-6 py-3 font-medium">IP</th>
                    <th className="px-6 py-3 font-medium">Seen</th>
                    <th className="px-6 py-3 font-medium"><span className="sr-only">Activity</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visitorPage.rows.map((visitor, index) => {
                    const href = safePath(visitor.path);
                    const title = visitor.title || visitor.path;
                    return (
                      <tr key={`${visitor.path}-${visitor.lastSeen}-${index}`}>
                        <td className="px-6 py-4 text-sm">
                          {href ? (
                            <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800">
                              {title}
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          ) : (
                            <div className="font-medium text-gray-900">{title}</div>
                          )}
                          <div className="text-gray-400">{visitor.path}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                            {placeLabel(visitor.country, visitor.city)}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-sm text-gray-700">{visitor.ip || '—'}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                            {seenLabel(visitor.lastSeen)}
                          </span>
                        </td>
                        <td className="px-6 py-4"><LivePulse /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {liveSettled && visitors.length > 0 && (
            <Pager
              page={visitorPage.page}
              pageCount={visitorPage.pageCount}
              total={visitorPage.total}
              pageSize={visitorPage.pageSize}
              onPage={visitorPage.setPage}
            />
          )}
        </div>

        <div className="flex flex-col gap-6">
          <SideCard
            icon={Globe}
            title="Countries"
            meta={!liveSettled
              ? '…'
              : countries.length === 0
                ? 'No live visitors'
                : `${countries.length} Active ${countries.length === 1 ? 'Country' : 'Countries'}`}
            loading={!liveSettled}
            loadingText="Loading countries..."
            emptyText="No live visitors."
            items={countries}
            renderItem={(entry) => {
              const share = activeVisitors ? Math.round((entry.visitors / activeVisitors) * 100) : 0;
              return (
                <li key={entry.country}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-gray-900">
                      <span aria-hidden="true">{flagEmoji(entry.country)}</span>
                      {countryLabel(entry.country)}
                    </span>
                    <span className="shrink-0 text-gray-500">
                      {entry.visitors} {entry.visitors === 1 ? 'visitor' : 'visitors'} ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100">
                    <div className="h-1.5 rounded-full bg-emerald-600" style={{ width: `${Math.max(share, 4)}%` }} />
                  </div>
                </li>
              );
            }}
          />
          <SideCard
            icon={Network}
            title="IP addresses"
            meta={!liveSettled
              ? '…'
              : ips.length === 0
                ? 'No addresses'
                : `${ips.length} ${ips.length === 1 ? 'address' : 'addresses'}`}
            loading={!liveSettled}
            loadingText="Loading IP addresses..."
            emptyText="No IP addresses in the last 2 minutes."
            items={ips}
            renderItem={(entry) => {
              const share = activeVisitors ? Math.round((entry.visitors / activeVisitors) * 100) : 0;
              const where = entry.city || (entry.country && entry.country !== 'Unknown')
                ? placeLabel(entry.country, entry.city)
                : '';
              return (
                <li key={entry.ip}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-mono font-medium text-gray-900">{entry.ip}</span>
                      {where && (
                        <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                          <span aria-hidden="true">{flagEmoji(entry.country)}</span>
                          {where}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-gray-500">
                      {entry.visitors} {entry.visitors === 1 ? 'visitor' : 'visitors'} ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100">
                    <div className="h-1.5 rounded-full bg-emerald-600" style={{ width: `${Math.max(share, 4)}%` }} />
                  </div>
                </li>
              );
            }}
          />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Date range">
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRange(item.id)}
            aria-pressed={range === item.id}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              range === item.id
                ? 'bg-primary-700 text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Home views"
          value={pages?.homeViews ?? 0}
          previous={pages?.previousHomeViews}
          series={pages?.homeSeries}
          countries={pages?.homeCountries}
          compare={selectedRange.compare}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Article views"
          value={pages?.articleViews ?? 0}
          previous={pages?.previousArticleViews}
          series={pages?.articleSeries}
          compare={selectedRange.compare}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Tour views"
          value={pages?.tourViews ?? 0}
          previous={pages?.previousTourViews}
          series={pages?.tourSeries}
          compare={selectedRange.compare}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Guide views"
          value={pages?.guideViews ?? 0}
          previous={pages?.previousGuideViews}
          series={pages?.guideSeries}
          compare={selectedRange.compare}
          loading={loadingNumbers}
        />
      </div>

      <div className="space-y-6">
        <PerformanceTable
          key={`articles-${range}`}
          title="Articles Performance"
          rows={pages?.articles || []}
          empty={pagesLoading ? 'Loading article views...' : 'No article views in this period.'}
          filename="article-views.csv"
        />
        <PerformanceTable
          key={`tours-${range}`}
          title="Tours Performance"
          rows={pages?.tours || []}
          empty={pagesLoading ? 'Loading tour views...' : 'No tour views in this period.'}
          filename="tour-views.csv"
        />
        <PerformanceTable
          key={`guides-${range}`}
          title="Guides Performance"
          rows={pages?.guides || []}
          empty={pagesLoading ? 'Loading guide views...' : 'No guide views in this period.'}
          filename="guide-views.csv"
        />
      </div>
    </AdminShell>
  );
};

export default AdminTraffic;
