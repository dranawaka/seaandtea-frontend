import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Building2,
  Compass,
  Contact,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  ShieldCheck,
  Users,
  UserCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import { getAdminGuides } from '../../../shared/config/api';
import { FEATURE_THINGS_TO_DO_ENABLED } from '../../../shared/config/features';

const GROUPS = [
  {
    label: 'Operations',
    links: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/bookings', label: 'Bookings', icon: BookOpen },
      { to: '/admin/enquiries', label: 'Enquiries', icon: Contact },
      ...(FEATURE_THINGS_TO_DO_ENABLED
        ? [{ to: '/admin/things-to-do', label: 'Things to do', icon: Compass }]
        : [])
    ]
  },
  {
    label: 'Directory',
    links: [
      { to: '/admin/guides', label: 'Guides', icon: UserCheck, badge: 'pending' },
      { to: '/admin/agencies', label: 'Agencies', icon: Building2 },
      { to: '/admin/users', label: 'Users', icon: Users }
    ]
  },
  {
    label: 'Platform & compliance',
    links: [
      { to: '/admin/verification', label: 'Verification', icon: ShieldCheck },
      { to: '/admin/traffic', label: 'Traffic', icon: BarChart3 },
      { to: '/admin/contact', label: 'Contact', icon: Contact }
    ]
  }
];

const CRUMBS = [
  { test: (path) => path === '/admin', label: 'Overview' },
  { test: (path) => path.startsWith('/admin/guides') || path.startsWith('/admin/guide/'), label: 'Guides' },
  { test: (path) => path.startsWith('/admin/users'), label: 'Users' },
  { test: (path) => path.startsWith('/admin/bookings'), label: 'Bookings' },
  { test: (path) => path.startsWith('/admin/enquiries'), label: 'Enquiries' },
  { test: (path) => path.startsWith('/admin/things-to-do'), label: 'Things to do' },
  { test: (path) => path.startsWith('/admin/agencies'), label: 'Agencies' },
  { test: (path) => path.startsWith('/admin/verification'), label: 'Verification' },
  { test: (path) => path.startsWith('/admin/traffic'), label: 'Traffic' },
  { test: (path) => path.startsWith('/admin/contact'), label: 'Contact' },
  { test: (path) => path.startsWith('/admin/news'), label: 'Articles' },
  { test: (path) => path.startsWith('/admin/product'), label: 'Shop' }
];

const displayName = (user) => [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Admin';

const initials = (name) => name
  .split(' ')
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0].toUpperCase())
  .join('') || 'A';

const AdminShell = ({ title, description, actions, wide, compact, children }) => {
  const { user, token, isLoading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(null);
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get('q') || '');

  const crumb = useMemo(
    () => CRUMBS.find((item) => item.test(location.pathname))?.label || 'Admin',
    [location.pathname]
  );

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !token || typeof getAdminGuides !== 'function') return undefined;
    let cancelled = false;
    getAdminGuides(token, 'PENDING')
      .then((list) => {
        if (!cancelled) setPendingCount(Array.isArray(list) ? list.length : 0);
      })
      .catch(() => {
        if (!cancelled) setPendingCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [token, user?.role, location.pathname]);

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams(location.pathname.startsWith('/admin/guides') ? location.search : '');
    const trimmed = query.trim();
    if (trimmed) params.set('q', trimmed);
    else params.delete('q');
    const search = params.toString();
    navigate({ pathname: '/admin/guides', search: search ? `?${search}` : '' });
  };

  const signOut = () => {
    logout();
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary-700" />
      </div>
    );
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand">
        <div className="px-4 text-center">
          <Shield className="mx-auto mb-4 h-16 w-16 text-primary-300" />
          <h3 className="mb-2 text-lg font-medium text-ink">Access Denied</h3>
          <p className="text-gray-500">
            This page is only accessible to administrators. Your current role is: <strong>{user?.role || 'none'}</strong>
          </p>
        </div>
      </div>
    );
  }

  const name = displayName(user);

  return (
    <div className="min-h-screen bg-sand">
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={`fixed bottom-0 left-0 top-[4.25rem] z-40 flex w-64 flex-col bg-primary-900 text-white transition-transform sm:top-[4.75rem] lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 pb-2 pt-4">
          <div className="rounded-xl bg-white px-3 py-2">
            <img src="/images/logo.png" alt="Sea & Tea" className="h-11 w-full object-contain object-left" />
          </div>
          <p className="px-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-200">Admin portal</p>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4" aria-label="Admin">
          {GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-300">{group.label}</p>
              <ul className="space-y-1">
                {group.links.map((link) => {
                  const Icon = link.icon;
                  return (
                    <li key={link.to}>
                      <NavLink
                        to={link.to}
                        end={link.end}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                            isActive ? 'bg-white/10 text-white' : 'text-primary-100 hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                        <span className="flex-1">{link.label}</span>
                        {link.badge === 'pending' && pendingCount != null && (
                          <span className={`rounded-full px-1.5 text-xs ${pendingCount > 0 ? 'bg-accent-400 text-ink' : 'bg-white/10 text-primary-100'}`}>
                            {pendingCount}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/5"
          >
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-700 text-xs font-semibold">
              {user?.profilePictureUrl ? (
                <img src={user.profilePictureUrl} alt="" className="h-9 w-9 object-cover" />
              ) : initials(name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{name} (Admin)</span>
              {user?.email && <span className="block truncate text-xs text-primary-200">{user.email}</span>}
            </span>
            <LogOut className="h-4 w-4 flex-shrink-0 text-primary-200" aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-[4.25rem] z-20 flex items-center gap-3 border-b border-primary-100 bg-white/95 px-4 py-3 backdrop-blur sm:top-[4.75rem] sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-ink hover:bg-primary-50 lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <p className="hidden text-sm text-gray-500 sm:block">
            <NavLink to="/admin" className="hover:text-ink">Admin</NavLink>
            <span className="px-1.5 text-gray-300">/</span>
            <span className="font-medium text-ink">{crumb}</span>
          </p>
          <form onSubmit={submitSearch} className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 sm:max-w-md">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search guides</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search guides, licenses, regions..."
                className="w-full rounded-lg border border-primary-100 bg-sand/60 py-2 pl-9 pr-3 text-sm text-ink placeholder:text-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </label>
          </form>
        </header>

        <div className={`${wide ? 'max-w-none' : 'max-w-7xl'} px-4 py-6 sm:px-6 lg:px-8`}>
          {!compact && (title || description || actions) && (
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                {title && <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>}
                {description && <p className="mt-1 max-w-2xl text-sm text-gray-500">{description}</p>}
              </div>
              {actions}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
};

export default AdminShell;
