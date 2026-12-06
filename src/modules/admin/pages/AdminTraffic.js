import React, { useEffect, useState } from 'react';
import { AlertCircle, Globe, Radio } from 'lucide-react';
import { getAdminTrafficLive, getAdminTrafficPages } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const RANGES = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'all', label: 'All time' }
];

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

const countryLine = (countries) => (countries || [])
  .map((entry) => `${countryLabel(entry.country)} ${entry.views}`)
  .join(' · ');

const PageTable = ({ title, rows, empty }) => (
  <div className="bg-white shadow rounded-lg">
    <div className="px-6 py-4 border-b border-gray-200">
      <h2 className="text-lg font-medium text-gray-900">{title}</h2>
    </div>
    {rows.length === 0 ? (
      <div className="p-6 text-center text-gray-500">{empty}</div>
    ) : (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Page</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Views</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Where from</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rows.map((row) => (
              <tr key={row.pageId}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{row.title}</td>
                <td className="px-6 py-4 text-sm text-gray-900 text-right">{row.views}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{countryLine(row.countries)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const AdminTraffic = () => {
  const { user, token } = useAuth();
  const [range, setRange] = useState('7d');
  const [live, setLive] = useState(null);
  const [pages, setPages] = useState(null);
  const [error, setError] = useState(null);
  const [pagesLoading, setPagesLoading] = useState(true);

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

  return (
    <AdminShell title="Traffic" description="Live visitors, where they are from, and how many times tour and guide pages are opened.">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center">
              <Radio className="h-5 w-5 text-primary-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Live now</h2>
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                {live ? live.activeVisitors : '…'}
              </span>
            </div>
            <p className="text-xs text-gray-500">Last 2 minutes</p>
          </div>
          {visitors.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No visitors in the last 2 minutes.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Page</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">From</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seen</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {visitors.map((visitor, index) => (
                    <tr key={`${visitor.path}-${visitor.lastSeen}-${index}`}>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="font-medium">{visitor.title || visitor.path}</div>
                        <div className="text-gray-500">{visitor.path}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{placeLabel(visitor.country, visitor.city)}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{seenLabel(visitor.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center">
            <Globe className="h-5 w-5 text-gray-500 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Countries</h2>
          </div>
          {countries.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No live visitors.</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {countries.map((entry) => (
                <li key={entry.country} className="px-6 py-3 flex items-center justify-between text-sm">
                  <span className="text-gray-900">{countryLabel(entry.country)}</span>
                  <span className="text-gray-500">{entry.visitors}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRange(item.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              range === item.id
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white shadow rounded-lg p-5">
          <p className="text-sm font-medium text-gray-500">Home views</p>
          <p className="text-2xl font-semibold text-gray-900">{pagesLoading && !pages ? '…' : (pages?.homeViews ?? 0)}</p>
          <p className="mt-2 text-xs text-gray-500">{countryLine(pages?.homeCountries) || 'No home visits in this period.'}</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5">
          <p className="text-sm font-medium text-gray-500">Article views</p>
          <p className="text-2xl font-semibold text-gray-900">{pagesLoading && !pages ? '…' : (pages?.articleViews ?? 0)}</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5">
          <p className="text-sm font-medium text-gray-500">Tour views</p>
          <p className="text-2xl font-semibold text-gray-900">{pagesLoading && !pages ? '…' : (pages?.tourViews ?? 0)}</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5">
          <p className="text-sm font-medium text-gray-500">Guide views</p>
          <p className="text-2xl font-semibold text-gray-900">{pagesLoading && !pages ? '…' : (pages?.guideViews ?? 0)}</p>
        </div>
      </div>

      <div className="space-y-6">
        <PageTable
          title="Articles"
          rows={pages?.articles || []}
          empty={pagesLoading ? 'Loading article views...' : 'No article views in this period.'}
        />
        <PageTable
          title="Tours"
          rows={pages?.tours || []}
          empty={pagesLoading ? 'Loading tour views...' : 'No tour views in this period.'}
        />
        <PageTable
          title="Guides"
          rows={pages?.guides || []}
          empty={pagesLoading ? 'Loading guide views...' : 'No guide views in this period.'}
        />
      </div>
    </AdminShell>
  );
};

export default AdminTraffic;
