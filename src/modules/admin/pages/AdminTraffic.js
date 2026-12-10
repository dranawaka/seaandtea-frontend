import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, ExternalLink, Filter, Search } from 'lucide-react';
import { getAdminTrafficLive, getAdminTrafficPages } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const RANGES = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'all', label: 'All time' }
];

const CONTENT_TABS = [
  { id: 'tours', label: 'Tours', empty: 'No tour views in this period.' },
  { id: 'articles', label: 'Articles', empty: 'No article views in this period.' },
  { id: 'guides', label: 'Guides', empty: 'No guide views in this period.' }
];

const BAR_COLORS = ['bg-emerald-600', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-teal-500', 'bg-violet-500'];
const LIVE_PAGE_SIZE = 8;
const CONTENT_PAGE_SIZE = 5;
const TOP_COUNTRY_LIMIT = 6;

const regionNames = typeof Intl !== 'undefined' && Intl.DisplayNames
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null;

const countryLabel = (code) => {
  if (!code || code === 'Unknown' || code === 'Other') return code || 'Unknown';
  try {
    return regionNames ? regionNames.of(code) : code;
  } catch (error) {
    return code;
  }
};

const flagEmoji = (code) => {
  if (!code || code === 'Unknown' || code === 'Other' || !/^[A-Za-z]{2}$/.test(code)) return '🌐';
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
  return ((Number(current) - previous) / previous) * 100;
};

const formatChange = (value) => `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;

const safePath = (path) => (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null);

const compactCountries = (countries) => {
  const sorted = [...(countries || [])].filter((entry) => entry.views > 0)
    .sort((a, b) => b.views - a.views || String(a.country).localeCompare(String(b.country)));
  if (sorted.length === 0) return '';
  const other = sorted.slice(2).reduce((sum, entry) => sum + Number(entry.views), 0);
  const parts = sorted.slice(0, 2).map((entry) => `${entry.views} ${entry.country}`);
  if (other > 0) parts.push(`${other} Other`);
  return parts.join(' · ');
};

const topDetail = (rows) => {
  const leader = [...(rows || [])].sort((a, b) => b.views - a.views)[0];
  return leader?.title ? `Top: ${leader.title}` : '';
};

const collectCountries = (pages) => {
  const totals = new Map();
  const add = (list) => {
    (list || []).forEach((entry) => {
      const code = entry?.country || 'Unknown';
      totals.set(code, (totals.get(code) || 0) + Number(entry.views || 0));
    });
  };
  if (!pages) return [];
  add(pages.homeCountries);
  ['articles', 'tours', 'guides'].forEach((key) => {
    (pages[key] || []).forEach((row) => add(row.countries));
  });
  return [...totals.entries()]
    .map(([country, views]) => ({ country, views }))
    .filter((entry) => entry.views > 0)
    .sort((a, b) => b.views - a.views || a.country.localeCompare(b.country));
};

const visibleCountries = (countries) => {
  if (countries.length <= TOP_COUNTRY_LIMIT) return countries;
  const head = countries.slice(0, TOP_COUNTRY_LIMIT);
  const views = countries.slice(TOP_COUNTRY_LIMIT).reduce((sum, entry) => sum + entry.views, 0);
  return [...head, { country: 'Other', views }];
};

const Sparkline = ({ values, label }) => {
  if (!Array.isArray(values) || values.length < 2) return null;
  const max = Math.max(...values, 1);
  const width = 112;
  const height = 36;
  const coords = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - 4 - (value / max) * (height - 10);
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-9 w-24 text-emerald-500" role="img" aria-label={label}>
      <polygon points={`0,${height} ${coords} ${width},${height}`} fill="currentColor" opacity="0.15" />
      <polyline fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" points={coords} />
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
    start,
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

const MetricCard = ({ label, value, previous, series, detail, loading }) => {
  const change = periodChange(value, previous);
  const tone = change == null || change === 0
    ? 'bg-gray-100 text-gray-600'
    : change > 0
      ? 'bg-emerald-50 text-emerald-700'
      : 'bg-rose-50 text-rose-700';
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {loading ? '…' : value}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {change != null && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`}>
              {formatChange(change)}
            </span>
          )}
          <Sparkline values={series} label={`${label} by day`} />
        </div>
      </div>
      {detail && <p className="mt-3 truncate text-xs text-gray-500">{detail}</p>}
    </div>
  );
};

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const breakdownText = (countries) => (countries || [])
  .map((entry) => `${entry.country} ${entry.views}`)
  .join('; ');

const downloadReport = ({ range, rangeLabel, pages, visitors }) => {
  const countries = collectCountries(pages);
  const countryTotal = countries.reduce((sum, entry) => sum + entry.views, 0) || 1;
  const summary = (metric, views, previous, detail) => {
    const change = periodChange(views, previous);
    return [metric, views ?? 0, previous ?? '', change == null ? '' : formatChange(change), detail || ''];
  };
  const content = [
    ...(pages?.tours || []).map((row) => ['Tour', row.title, row.views, breakdownText(row.countries)]),
    ...(pages?.articles || []).map((row) => ['Article', row.title, row.views, breakdownText(row.countries)]),
    ...(pages?.guides || []).map((row) => ['Guide', row.title, row.views, breakdownText(row.countries)])
  ];
  const lines = [
    ['Sea & Tea traffic report'],
    ['Range', rangeLabel],
    ['Generated', new Date().toISOString()],
    [],
    ['Summary'],
    ['Metric', 'Views', 'Previous', 'Change', 'Detail'],
    summary('Home views', pages?.homeViews, pages?.previousHomeViews, compactCountries(pages?.homeCountries)),
    summary('Article views', pages?.articleViews, pages?.previousArticleViews, topDetail(pages?.articles)),
    summary('Tour views', pages?.tourViews, pages?.previousTourViews, topDetail(pages?.tours)),
    summary('Guide views', pages?.guideViews, pages?.previousGuideViews, topDetail(pages?.guides)),
    [],
    ['Top countries'],
    ['Country', 'Code', 'Views', 'Share'],
    ...countries.map((entry) => [
      countryLabel(entry.country),
      entry.country,
      entry.views,
      `${Math.round((entry.views / countryTotal) * 100)}%`
    ]),
    [],
    ['Content'],
    ['Type', 'Name', 'Views', 'Breakdown'],
    ...content,
    [],
    ['Live visitors'],
    ['Page', 'Path', 'From', 'IP', 'Seen'],
    ...(visitors || []).map((visitor) => [
      visitor.title || visitor.path,
      visitor.path,
      placeLabel(visitor.country, visitor.city),
      visitor.ip || '',
      seenLabel(visitor.lastSeen)
    ])
  ];
  const blob = new Blob([lines.map((line) => line.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `traffic-report-${range}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const TopCountries = ({ countries, loading }) => {
  const shown = visibleCountries(countries);
  const total = countries.reduce((sum, entry) => sum + entry.views, 0);
  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="px-6 py-4">
        <h2 className="text-base font-semibold text-gray-900">Top Countries</h2>
      </div>
      {loading ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">Loading countries...</div>
      ) : shown.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">No country data for this period.</div>
      ) : (
        <ul className="space-y-4 border-t border-gray-100 px-6 py-4">
          {shown.map((entry, index) => {
            const share = total ? Math.round((entry.views / total) * 100) : 0;
            const color = entry.country === 'Other' ? 'bg-gray-300' : BAR_COLORS[index % BAR_COLORS.length];
            const name = countryLabel(entry.country);
            return (
              <li key={entry.country}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex min-w-0 items-center gap-2 font-medium text-gray-900">
                    <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${color}`} aria-hidden="true" />
                    <span className="truncate">{name}</span>
                  </span>
                  <span className="shrink-0 text-gray-500">
                    {entry.views} {entry.views === 1 ? 'view' : 'views'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-gray-100" role="img" aria-label={`${name} ${share}% of views`}>
                    <div className={`h-2 rounded-full ${color}`} style={{ width: `${share}%`, minWidth: entry.views > 0 ? '4px' : 0 }} />
                  </div>
                  <span className="w-10 text-right text-xs tabular-nums text-gray-500">{share}%</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const ContentPerformance = ({ pages, loading, range }) => {
  const [tab, setTab] = useState('tours');
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const selected = CONTENT_TABS.find((item) => item.id === tab) || CONTENT_TABS[0];
  const rows = pages?.[selected.id] || [];
  const countryOptions = useMemo(() => {
    const codes = new Set();
    rows.forEach((row) => (row.countries || []).forEach((entry) => {
      if (entry.country) codes.add(entry.country);
    }));
    return [...codes].sort();
  }, [rows]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !(row.title || '').toLowerCase().includes(needle)) return false;
      if (countryFilter && !(row.countries || []).some((entry) => entry.country === countryFilter)) return false;
      return true;
    });
  }, [rows, query, countryFilter]);
  const paged = usePagedRows(filtered, CONTENT_PAGE_SIZE);
  const { setPage } = paged;

  useEffect(() => {
    setQuery('');
    setCountryFilter('');
  }, [range]);

  useEffect(() => {
    if (countryFilter && !countryOptions.includes(countryFilter)) setCountryFilter('');
  }, [countryFilter, countryOptions]);

  useEffect(() => {
    setPage(0);
  }, [query, countryFilter, tab, rows, setPage]);

  const from = paged.total === 0 ? 0 : paged.start + 1;
  const to = Math.min(paged.start + paged.pageSize, paged.total);

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Content Performance</h2>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Content type">
          {CONTENT_TABS.map((item) => {
            const count = pages?.[item.id]?.length || 0;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`rounded-full px-3 py-1 text-sm font-medium ${
                  active ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {item.label} ({count})
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <label className="relative block">
            <span className="sr-only">Search content performance</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search content performance..."
              className="w-56 rounded-lg border border-gray-200 py-1.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </label>
          <label className="relative block">
            <span className="sr-only">Filter by country</span>
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <select
              value={countryFilter}
              onChange={(event) => setCountryFilter(event.target.value)}
              aria-label="Filter by country"
              className="appearance-none rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-8 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="">All countries</option>
              {countryOptions.map((code) => (
                <option key={code} value={code}>{countryLabel(code)}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">
          {loading ? 'Loading page views...' : selected.empty}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">No pages match.</div>
      ) : (
        <div className="overflow-x-auto border-t border-gray-100">
          <table className="min-w-full">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Views</th>
                <th className="px-6 py-3 font-medium">Breakdown</th>
                <th className="px-6 py-3 font-medium">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.rows.map((row) => (
                <tr key={`${selected.id}-${row.pageId}`}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{row.title}</td>
                  <td className="px-6 py-4 text-sm tabular-nums text-gray-700">{row.views} {row.views === 1 ? 'View' : 'Views'}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {(row.countries || []).slice(0, 4).map((entry) => (
                        <span
                          key={entry.country}
                          title={countryLabel(entry.country)}
                          className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-0.5 text-xs text-gray-600"
                        >
                          <span aria-hidden="true">{flagEmoji(entry.country)}</span>
                          {entry.country} ({entry.views})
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
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-3">
          <p className="text-sm text-gray-500">
            Showing {from}-{to} of {filtered.length} items · Page {paged.page + 1} of {paged.pageCount}
          </p>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setPage(paged.page - 1)} disabled={paged.page <= 0} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Previous page">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setPage(paged.page + 1)} disabled={paged.page >= paged.pageCount - 1} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40" aria-label="Next page">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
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
  const visitorPage = usePagedRows(visitors, LIVE_PAGE_SIZE);
  const activeVisitors = live ? live.activeVisitors : null;
  const selectedRange = RANGES.find((item) => item.id === range) || RANGES[0];
  const loadingNumbers = pagesLoading && !pages;
  const countries = useMemo(() => collectCountries(pages), [pages]);

  const exportReport = () => {
    try {
      downloadReport({
        range,
        rangeLabel: selectedRange.label,
        pages,
        visitors
      });
    } catch (err) {
      setError('Could not generate the traffic report.');
    }
  };

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
        Live
      </span>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Date range">
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRange(item.id)}
            aria-pressed={range === item.id}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              range === item.id ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={exportReport}
        disabled={pagesLoading || !pages}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Export CSV
      </button>
    </div>
  );

  return (
    <AdminShell
      title="Traffic"
      description="Live visitors, connected IP addresses, and page view performance."
      actions={toolbar}
    >
      {error && (
        <div className="mb-6 flex rounded-md border border-red-200 bg-red-50 p-4">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className={`mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${pagesLoading && pages ? 'opacity-60' : ''}`}>
        <MetricCard
          label="Home Views"
          value={pages?.homeViews ?? 0}
          previous={pages?.previousHomeViews}
          series={pages?.homeSeries}
          detail={compactCountries(pages?.homeCountries)}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Article Views"
          value={pages?.articleViews ?? 0}
          previous={pages?.previousArticleViews}
          series={pages?.articleSeries}
          detail={topDetail(pages?.articles)}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Tour Views"
          value={pages?.tourViews ?? 0}
          previous={pages?.previousTourViews}
          series={pages?.tourSeries}
          detail={topDetail(pages?.tours)}
          loading={loadingNumbers}
        />
        <MetricCard
          label="Guide Views"
          value={pages?.guideViews ?? 0}
          previous={pages?.previousGuideViews}
          series={pages?.guideSeries}
          detail={topDetail(pages?.guides)}
          loading={loadingNumbers}
        />
      </div>

      <div className="mb-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <h2 className="text-base font-semibold text-gray-900">Live now</h2>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {!liveSettled
                ? '…'
                : `${activeVisitors || 0} active ${(activeVisitors || 0) === 1 ? 'visitor' : 'visitors'} (last 2 minutes)`}
            </p>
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
                    <th className="px-6 py-3 font-medium">Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visitorPage.rows.map((visitor, index) => {
                    const href = safePath(visitor.path);
                    const title = visitor.title || visitor.path;
                    const showPath = visitor.path && visitor.path !== title;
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
                          {showPath && <div className="text-gray-400">{visitor.path}</div>}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true">{flagEmoji(visitor.country)}</span>
                            {placeLabel(visitor.country, visitor.city)}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-sm text-gray-700">{visitor.ip || '—'}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{seenLabel(visitor.lastSeen)}</td>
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

        <div className={pagesLoading && pages ? 'opacity-60' : ''}>
          <TopCountries countries={countries} loading={loadingNumbers} />
        </div>
      </div>

      <div className={pagesLoading && pages ? 'opacity-60' : ''}>
        <ContentPerformance pages={pages} loading={pagesLoading} range={range} />
      </div>
    </AdminShell>
  );
};

export default AdminTraffic;
