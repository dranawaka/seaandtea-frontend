import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Eye,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  API_CONFIG,
  buildApiUrl,
  getAdminUserById,
  listAdminUsers,
  resetGuideVerification,
} from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import AdminShell from '../components/AdminShell';

const SORTS = [
  { value: 'createdAt,desc', label: 'Sort: Newest created' },
  { value: 'createdAt,asc', label: 'Sort: Oldest created' },
  { value: 'updatedAt,desc', label: 'Sort: Recently updated' },
];

const displayName = (account) => [account?.firstName, account?.lastName].filter(Boolean).join(' ') || '—';

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toIso = (value) => {
  const date = parseDate(value);
  return date ? date.toISOString() : '';
};

const formatStamp = (value) => {
  const date = parseDate(value);
  if (!date) return '—';
  const datePart = date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const timePart = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${datePart} · ${timePart}`;
};

const formatStampLong = (value) => {
  const date = parseDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
};

const stampTooltip = (value) => {
  const date = parseDate(value);
  if (!date) return undefined;
  return `${formatStampLong(value)} · ${date.toISOString()}`;
};

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const downloadCsv = (rows) => {
  const header = ['ID', 'Name', 'Email', 'Role', 'Guide Verification', 'Status', 'CreatedAt', 'UpdatedAt'];
  const lines = rows.map((account) => [
    account.id,
    displayName(account) === '—' ? '' : displayName(account),
    account.email || '',
    account.role || 'USER',
    account.guideSummary?.verificationStatus || '',
    account.isActive === false ? 'Banned' : 'Active',
    toIso(account.createdAt),
    toIso(account.updatedAt),
  ].map(csvCell).join(','));
  const csv = `\uFEFF${header.join(',')}\r\n${lines.join('\r\n')}\r\n`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sea-and-tea-users.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const roleClass = (role) => {
  if (role === 'ADMIN') return 'bg-primary-800 text-white';
  if (role === 'GUIDE') return 'bg-primary-100 text-primary-800';
  return 'bg-gray-100 text-gray-700';
};

const verificationClass = (status) => {
  if (status === 'VERIFIED') return 'bg-green-100 text-green-800';
  if (status === 'REJECTED') return 'bg-red-100 text-red-800';
  return 'bg-amber-100 text-amber-800';
};

const StatusPill = ({ active }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-green-700' : 'bg-red-700'}`} />
    {active ? 'Active' : 'Banned'}
  </span>
);

const RoleStack = ({ account }) => {
  const role = account.role || 'USER';
  const verification = account.guideSummary?.verificationStatus;
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${roleClass(role)}`}>{role}</span>
      {account.guideSummary ? (
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${verificationClass(verification)}`}>
          {verification || 'PENDING'}
        </span>
      ) : (
        <span className="px-1 text-sm text-gray-400">—</span>
      )}
    </div>
  );
};

const AdminUsers = () => {
  const { user, token } = useAuth();
  const [allUsers, setAllUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [usersPage, setUsersPage] = useState({ page: 0, size: 20, totalPages: 0, totalElements: 0 });
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [actingOnUserId, setActingOnUserId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [viewUserId, setViewUserId] = useState(null);
  const [userDetail, setUserDetail] = useState(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [menu, setMenu] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const requestRef = useRef(0);
  const filtersRef = useRef({ q: '', role: '', status: '', sort: 'createdAt,desc', size: 20 });
  const menuRef = useRef(null);

  const currentFilters = useCallback(() => ({
    q: debouncedQuery,
    role: roleFilter,
    status: statusFilter,
    sort,
    size,
  }), [debouncedQuery, roleFilter, statusFilter, sort, size]);

  const loadUsers = useCallback(async (pageToLoad, filters) => {
    const requestId = ++requestRef.current;
    setUsersLoading(true);
    setUsersError(null);
    try {
      const data = await listAdminUsers(token, { ...filters, page: pageToLoad });
      if (requestId !== requestRef.current) return;
      const content = data.content ?? [];
      const total = data.totalElements ?? content.length;
      if (content.length === 0 && pageToLoad > 0 && total > 0) {
        setPage(pageToLoad - 1);
        return;
      }
      setAllUsers(content);
      setUsersPage({
        page: data.number ?? pageToLoad,
        size: data.size ?? filters.size,
        totalPages: data.totalPages ?? 0,
        totalElements: total,
      });
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setAllUsers([]);
      setUsersPage((current) => ({ ...current, totalPages: 0, totalElements: 0 }));
      setUsersError(err.message || 'Failed to load users.');
    } finally {
      if (requestId === requestRef.current) setUsersLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !token) return undefined;
    const filters = { q: debouncedQuery, role: roleFilter, status: statusFilter, sort, size };
    const previous = filtersRef.current;
    const changed = previous.q !== filters.q
      || previous.role !== filters.role
      || previous.status !== filters.status
      || previous.sort !== filters.sort
      || previous.size !== filters.size;
    filtersRef.current = filters;
    if (changed && page !== 0) {
      setPage(0);
      return undefined;
    }
    loadUsers(changed ? 0 : page, filters);
    return undefined;
  }, [user, token, debouncedQuery, roleFilter, statusFilter, sort, size, page, loadUsers]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (event) => {
      const target = event?.target;
      if (target?.closest?.('[data-user-menu]')) return;
      if (target && menuRef.current?.contains(target)) return;
      setMenu(null);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      if (confirm) setConfirm(null);
      else if (menu) setMenu(null);
      else if (viewUserId) {
        setViewUserId(null);
        setUserDetail(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirm, menu, viewUserId]);

  const flash = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 3000);
  };

  const openMenu = (event, account) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 224;
    const isAdminAccount = (account.role || 'USER') === 'ADMIN';
    const itemCount = (account.guideSummary ? 1 : 0) + (isAdminAccount ? 1 : 3);
    const height = itemCount * 40 + 12;
    const top = rect.bottom + height > window.innerHeight ? Math.max(8, rect.top - height - 6) : rect.bottom + 6;
    setMenu({
      account,
      top,
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
    });
  };

  const openViewUser = async (userId) => {
    setMenu(null);
    setViewUserId(userId);
    setUserDetail(null);
    setUserDetailLoading(true);
    setError(null);
    try {
      setUserDetail(await getAdminUserById(userId, token));
    } catch (err) {
      setError(err.message || 'Failed to load user details.');
    } finally {
      setUserDetailLoading(false);
    }
  };

  const closeDrawer = () => {
    setViewUserId(null);
    setUserDetail(null);
  };

  const setAdminAccess = async (userId, admin) => {
    if (userId === user?.id) return;
    try {
      setActingOnUserId(userId);
      setError(null);
      const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.USER_ADMIN, { id: userId }), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || (admin ? 'Failed to give admin access' : 'Failed to remove admin access'));
      setUserDetail((current) => (current?.id === userId ? data : current));
      flash(admin
        ? 'Admin access granted.'
        : data.role === 'GUIDE'
          ? 'Admin access removed. This account is a guide again.'
          : 'Admin access removed. This account is a regular user again.');
      await loadUsers(page, currentFilters());
    } catch (err) {
      setError(err.message || 'Failed to update admin access.');
    } finally {
      setActingOnUserId(null);
    }
  };

  const banUser = async (userId, active) => {
    if (userId === user?.id) return;
    setMenu(null);
    try {
      setActingOnUserId(userId);
      setError(null);
      const endpoint = active ? API_CONFIG.ENDPOINTS.ADMIN.USER_BAN : API_CONFIG.ENDPOINTS.ADMIN.USER_UNBAN;
      const response = await fetch(buildApiUrl(endpoint, { id: userId }), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || (active ? 'Failed to ban user' : 'Failed to restore user'));
      setUserDetail((current) => (current?.id === userId ? data : current));
      flash(active ? 'User banned. Existing sessions can no longer be used.' : 'User restored.');
      await loadUsers(page, currentFilters());
    } catch (err) {
      setError(err.message || 'Failed to update the account.');
    } finally {
      setActingOnUserId(null);
    }
  };

  const handleResetReview = async (userId) => {
    try {
      setActingOnUserId(userId);
      setError(null);
      const updated = await resetGuideVerification(userId, token);
      setUserDetail((current) => (current?.id === userId ? updated : current));
      flash('Guide verification reset to pending.');
      await loadUsers(page, currentFilters());
    } catch (err) {
      setError(err.message || 'Failed to reset guide verification.');
    } finally {
      setActingOnUserId(null);
    }
  };

  const removeUser = async (userId) => {
    if (userId === user?.id) return;
    try {
      setActingOnUserId(userId);
      setError(null);
      const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN.USER_REMOVE, { id: userId }), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok && response.status !== 204) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to remove user');
      }
      if (viewUserId === userId) closeDrawer();
      flash('User removed.');
      await loadUsers(page, currentFilters());
    } catch (err) {
      setError(err.message || 'Failed to remove user.');
    } finally {
      setActingOnUserId(null);
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const pending = confirm;
    setConfirm(null);
    if (pending.type === 'reset') await handleResetReview(pending.account.id);
    if (pending.type === 'remove') await removeUser(pending.account.id);
    if (pending.type === 'grant-admin') await setAdminAccess(pending.account.id, true);
    if (pending.type === 'revoke-admin') await setAdminAccess(pending.account.id, false);
  };

  const exportCsv = async () => {
    try {
      setExporting(true);
      setError(null);
      const filters = currentFilters();
      const pageSize = 100;
      let pageIndex = 0;
      let totalPages = 1;
      const rows = [];
      while (pageIndex < totalPages && pageIndex < 500) {
        const data = await listAdminUsers(token, { ...filters, page: pageIndex, size: pageSize });
        rows.push(...(data.content ?? []));
        totalPages = data.totalPages ?? 0;
        pageIndex += 1;
      }
      downloadCsv(rows);
    } catch (err) {
      setError(err.message || 'Failed to export users.');
    } finally {
      setExporting(false);
    }
  };

  const total = usersPage.totalElements ?? 0;
  const countLabel = `${total} ${total === 1 ? 'user' : 'users'}`;
  const initialLoading = usersLoading && allUsers.length === 0 && !usersError;
  const menuAccount = menu?.account;
  const menuIsGuide = Boolean(menuAccount?.guideSummary);
  const menuCanModerate = menuAccount && menuAccount.role !== 'ADMIN' && menuAccount.id !== user?.id;
  const menuCanGrantAdmin = menuCanModerate;
  const menuCanRevokeAdmin = menuAccount && menuAccount.role === 'ADMIN' && menuAccount.id !== user?.id;
  const menuActive = menuAccount?.isActive !== false;

  return (
    <AdminShell title="Users" description="Search accounts, grant or remove admin access, and see which guides are still pending.">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <p className="ml-3 text-sm text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md flex">
          <CheckCircle className="h-5 w-5 text-green-400" />
          <p className="ml-3 text-sm text-green-800">{success}</p>
        </div>
      )}

      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center">
              <Users className="h-5 w-5 text-gray-500 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">User Management</h2>
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800" aria-live="polite">
                {countLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={exporting || usersLoading}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                <Download className="h-4 w-4 mr-2" />
                {exporting ? 'Exporting…' : 'Export CSV'}
              </button>
              <button
                type="button"
                onClick={() => loadUsers(page, currentFilters())}
                disabled={usersLoading}
                className="inline-flex items-center px-3 py-2 shadow-sm text-sm font-medium rounded-md text-white bg-primary-800 hover:bg-primary-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${usersLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="search"
              placeholder="Search by name, email, or ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="block w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter by role"
            className="block py-2 pl-3 pr-8 border border-gray-300 rounded-md text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All roles</option>
            <option value="USER">USER</option>
            <option value="GUIDE">GUIDE</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
            className="block py-2 pl-3 pr-8 border border-gray-300 rounded-md text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="banned">Banned</option>
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort users"
            className="block py-2 pl-3 pr-8 border border-gray-300 rounded-md text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          {usersError && (
            <div className="p-4 mx-6 mt-4 bg-amber-50 border border-amber-200 rounded-md flex">
              <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5 mr-2" />
              <div>
                <p className="text-sm text-amber-800">{usersError}</p>
                <button type="button" onClick={() => loadUsers(page, currentFilters())} className="mt-2 text-sm font-medium text-primary-800 underline">
                  Try again
                </button>
              </div>
            </div>
          )}
          {initialLoading ? (
            <div className="p-6 text-center text-sm text-gray-500">Loading users...</div>
          ) : allUsers.length === 0 && !usersError ? (
            <div className="p-6 text-center text-sm text-gray-500">No users match your search or filters.</div>
          ) : allUsers.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role & Guide</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamps</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {allUsers.map((account) => {
                  const isCurrentUser = account.id === user?.id;
                  const acting = actingOnUserId === account.id;
                  const hasMenu = !isCurrentUser;
                  return (
                    <tr key={account.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">{displayName(account)}</div>
                        <div className="text-sm text-gray-500">{account.email || '—'}</div>
                        <div className="mt-1 inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 font-mono text-[11px] text-primary-700">
                          ID: {account.id}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <RoleStack account={account} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusPill active={account.isActive !== false} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm tabular-nums text-gray-900" title={stampTooltip(account.createdAt)}>
                          Created: {formatStamp(account.createdAt)}
                        </div>
                        <div className="text-sm tabular-nums text-gray-500" title={stampTooltip(account.updatedAt)}>
                          Updated: {formatStamp(account.updatedAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        {isCurrentUser ? (
                          <span className="text-sm text-gray-400">(you)</span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openViewUser(account.id)}
                              disabled={acting}
                              className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 text-gray-700 text-xs font-medium rounded-md bg-white hover:bg-gray-50 disabled:opacity-50"
                            >
                              <Eye className="h-4 w-4 mr-1" /> View
                            </button>
                            {hasMenu && (
                              <button
                                type="button"
                                aria-label={`Actions for ${displayName(account)}`}
                                aria-haspopup="menu"
                                data-user-menu=""
                                aria-expanded={menu?.account?.id === account.id}
                                onClick={(event) => {
                                  if (menu?.account?.id === account.id) setMenu(null);
                                  else openMenu(event, account);
                                }}
                                disabled={acting}
                                className="inline-flex items-center justify-center h-8 w-8 border border-gray-300 text-gray-600 rounded-md bg-white hover:bg-gray-50 disabled:opacity-50"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : null}

          {!initialLoading && !usersError && (
            <div className="px-6 py-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <p className="text-sm text-gray-500">
                  Page {usersPage.page + 1} of {Math.max(1, usersPage.totalPages)} ({total} total)
                </p>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  Rows per page
                  <select
                    value={size}
                    onChange={(event) => setSize(Number(event.target.value))}
                    disabled={usersLoading}
                    className="py-1 pl-2 pr-6 border border-gray-300 rounded text-sm bg-white"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setPage(0)} disabled={usersLoading || page <= 0} className="inline-flex items-center p-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50" title="First page"><ChevronsLeft className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPage(page - 1)} disabled={usersLoading || page <= 0} className="inline-flex items-center p-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50" title="Previous page"><ChevronLeft className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPage(page + 1)} disabled={usersLoading || page >= Math.max(1, usersPage.totalPages) - 1} className="inline-flex items-center p-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50" title="Next page"><ChevronRight className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPage(Math.max(0, usersPage.totalPages - 1))} disabled={usersLoading || page >= Math.max(1, usersPage.totalPages) - 1} className="inline-flex items-center p-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50" title="Last page"><ChevronsRight className="h-4 w-4" /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {menu && menuAccount && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 w-56 rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          style={{ top: menu.top, left: menu.left }}
        >
          {menuCanGrantAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenu(null); setConfirm({ type: 'grant-admin', account: menuAccount }); }}
              className="flex w-full items-center px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
            >
              <Shield className="h-4 w-4 mr-2 text-primary-800" />
              Make admin
            </button>
          )}
          {menuCanRevokeAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenu(null); setConfirm({ type: 'revoke-admin', account: menuAccount }); }}
              className="flex w-full items-center px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
            >
              <ShieldOff className="h-4 w-4 mr-2" />
              Remove admin access
            </button>
          )}
          {menuIsGuide && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenu(null); setConfirm({ type: 'reset', account: menuAccount }); }}
              className="flex w-full items-center px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4 mr-2 text-primary-700" />
              Reset review
            </button>
          )}
          {menuCanModerate && (
            menuActive ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => banUser(menuAccount.id, true)}
                className="flex w-full items-center px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <UserX className="h-4 w-4 mr-2 text-amber-700" />
                Ban user
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => banUser(menuAccount.id, false)}
                className="flex w-full items-center px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <UserCheck className="h-4 w-4 mr-2 text-green-700" />
                Unban user
              </button>
            )
          )}
          {menuCanModerate && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenu(null); setConfirm({ type: 'remove', account: menuAccount }); }}
              className="flex w-full items-center px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Remove user
            </button>
          )}
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-primary-900/40" onClick={() => setConfirm(null)} />
          <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              {confirm.type === 'remove' && 'Remove user'}
              {confirm.type === 'reset' && 'Reset guide review'}
              {confirm.type === 'grant-admin' && 'Give admin access'}
              {confirm.type === 'revoke-admin' && 'Remove admin access'}
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              {confirm.type === 'remove' && `Remove ${displayName(confirm.account)}? This permanently deletes the account and related guide, tour, booking, and review data.`}
              {confirm.type === 'reset' && `Reset ${displayName(confirm.account)}'s guide verification to pending? The account's updated time will be stamped now.`}
              {confirm.type === 'grant-admin' && `Give ${displayName(confirm.account)} admin access? They can open the admin portal and manage accounts on their next visit.`}
              {confirm.type === 'revoke-admin' && `Remove admin access from ${displayName(confirm.account)}? ${confirm.account.guideSummary ? 'They keep their guide account.' : 'Their account stays active as a regular user.'}`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirm(null)} className="px-3 py-2 text-sm font-medium rounded-md border border-gray-300 text-gray-700 bg-white hover:bg-gray-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={runConfirm}
                className={`px-3 py-2 text-sm font-medium rounded-md text-white ${confirm.type === 'remove' || confirm.type === 'revoke-admin' ? 'bg-red-700 hover:bg-red-800' : 'bg-primary-800 hover:bg-primary-700'}`}
              >
                {confirm.type === 'remove' && 'Remove user'}
                {confirm.type === 'reset' && 'Reset review'}
                {confirm.type === 'grant-admin' && 'Make admin'}
                {confirm.type === 'revoke-admin' && 'Remove admin access'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewUserId && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="user-audit-title">
          <div className="absolute inset-0 bg-primary-900/40" onClick={closeDrawer} />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h3 id="user-audit-title" className="text-lg font-semibold text-gray-900">User details</h3>
              <button type="button" onClick={closeDrawer} className="p-1.5 text-gray-400 hover:text-gray-600 rounded" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            {userDetailLoading ? (
              <div className="flex-1 px-6 py-8 text-sm text-gray-500">Loading...</div>
            ) : userDetail ? (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                  <section>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Account identity</h4>
                    <div className="mt-3">
                      <div className="text-base font-semibold text-gray-900">{displayName(userDetail)}</div>
                      <div className="text-sm text-gray-500">{userDetail.email || '—'}</div>
                    </div>
                    <dl className="mt-4 grid grid-cols-1 gap-3 text-sm">
                      <div>
                        <dt className="text-gray-500">User ID</dt>
                        <dd className="font-mono text-gray-900">{userDetail.id}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Phone</dt>
                        <dd className="text-gray-900">{userDetail.phone || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Nationality</dt>
                        <dd className="text-gray-900">{userDetail.nationality || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Date of birth</dt>
                        <dd className="text-gray-900">{userDetail.dateOfBirth || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Role</dt>
                        <dd className="mt-1"><RoleStack account={userDetail} /></dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Email verified</dt>
                        <dd className="text-gray-900">{userDetail.isVerified ? 'Yes' : 'No'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Status</dt>
                        <dd className="mt-1"><StatusPill active={userDetail.isActive !== false} /></dd>
                      </div>
                      {userDetail.guideSummary && (
                        <div>
                          <dt className="text-gray-500">Guide profile</dt>
                          <dd className="text-gray-900">
                            {userDetail.guideSummary.verificationStatus || 'PENDING'} · Tours {userDetail.guideSummary.totalTours ?? 0}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>
                  <section>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Audit timestamps</h4>
                    <dl className="mt-3 space-y-3 text-sm">
                      <div>
                        <dt className="text-gray-500">Created</dt>
                        <dd className="text-gray-900 tabular-nums">{formatStampLong(userDetail.createdAt)}</dd>
                        <dd className="font-mono text-xs text-gray-500 break-all">{toIso(userDetail.createdAt) || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Updated</dt>
                        <dd className="text-gray-900 tabular-nums">{formatStampLong(userDetail.updatedAt)}</dd>
                        <dd className="font-mono text-xs text-gray-500 break-all">{toIso(userDetail.updatedAt) || '—'}</dd>
                      </div>
                    </dl>
                  </section>
                </div>
                {userDetail.id !== user?.id && (
                  <div className="space-y-2 border-t border-gray-200 px-6 py-4">
                    {userDetail.role === 'ADMIN' ? (
                      <button
                        type="button"
                        onClick={() => setConfirm({ type: 'revoke-admin', account: userDetail })}
                        disabled={actingOnUserId === userDetail.id}
                        className="inline-flex w-full items-center justify-center rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        Remove admin access
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirm({ type: 'grant-admin', account: userDetail })}
                          disabled={actingOnUserId === userDetail.id}
                          className="inline-flex w-full items-center justify-center rounded-md bg-primary-800 px-3 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                        >
                          Make admin
                        </button>
                        <button
                          type="button"
                          onClick={() => banUser(userDetail.id, userDetail.isActive !== false)}
                          disabled={actingOnUserId === userDetail.id}
                          className={`inline-flex w-full items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-white disabled:opacity-50 ${userDetail.isActive !== false ? 'bg-red-700 hover:bg-red-800' : 'bg-primary-800 hover:bg-primary-700'}`}
                        >
                          {userDetail.isActive !== false ? 'Ban account' : 'Restore account'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="px-6 py-8 text-sm text-gray-500">Could not load user details.</p>
            )}
          </aside>
        </div>
      )}
    </AdminShell>
  );
};

export default AdminUsers;
