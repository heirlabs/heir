import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Edit3,
  Trash2,
  Ban,
  Gift,
  Plus,
  X,
  Check,
  AlertTriangle,
  TrendingUp,
  Trophy,
  Mail,
  Crown,
  UserX,
  UserCheck,
  Filter,
  SortAsc,
  SortDesc,
  Eye,
  Copy,
  Settings,
  BarChart3,
  Clock
} from 'lucide-react';
import { API } from '../config';

const ADMIN_EMAIL_DOMAIN = import.meta.env.VITE_ADMIN_EMAIL_DOMAIN || '@heir.es';

// Utility to format dates
const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Utility to format relative time
const formatRelativeTime = (date) => {
  if (!date) return '-';
  const now = new Date();
  const then = new Date(date);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
};

export default function EarlyAdmin() {
  const navigate = useNavigate();
  
  // Auth state
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Data state
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [vipUsers, setVipUsers] = useState([]);
  const [vipStats, setVipStats] = useState(null);
  const [vipLoading, setVipLoading] = useState(false);
  const [vipError, setVipError] = useState('');

  // Pagination & filters
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filters, setFilters] = useState({
    hasUsername: '',
    isPremium: '',
    hasEmail: '',
    hasPendingName: '',
    premiumClaim: ''
  });
  const [vipPage, setVipPage] = useState(1);
  const [vipTotalPages, setVipTotalPages] = useState(1);
  const [vipSearch, setVipSearch] = useState('');
  const [vipSearchInput, setVipSearchInput] = useState('');
  const [vipSortBy, setVipSortBy] = useState('createdAt');
  const [vipSortOrder, setVipSortOrder] = useState('desc');
  const [vipFilters, setVipFilters] = useState({
    hasUsername: '',
    isPremium: '',
    hasEmail: '',
    hasPendingName: '',
    premiumClaim: ''
  });

  // UI state
  const [selectedUsers, setSelectedUsers] = useState(new Set());
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, right: 0 });
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState('users'); // 'users', 'stats', 'vip'
  const [vipSelectedUsers, setVipSelectedUsers] = useState(new Set());

  // Username Requests state
  const [usernameRequests, setUsernameRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState('');

  // Modals
  const [editModal, setEditModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [pointsModal, setPointsModal] = useState(null);
  const [usernameModal, setUsernameModal] = useState(null);
  const [bulkActionModal, setBulkActionModal] = useState(null);
  const [userDetailModal, setUserDetailModal] = useState(null);
  const [nameApprovalModal, setNameApprovalModal] = useState(null);

  const isVipTab = activeTab === 'vip';
  const activeScope = isVipTab ? 'vip' : 'regular';
  const activeUsers = isVipTab ? vipUsers : users;
  const activeStats = isVipTab ? vipStats : stats;
  const activeLoading = isVipTab ? vipLoading : loading;
  const activeError = isVipTab ? vipError : error;
  const activePage = isVipTab ? vipPage : page;
  const activeTotalPages = isVipTab ? vipTotalPages : totalPages;
  const activeSearchInput = isVipTab ? vipSearchInput : searchInput;
  const activeSortBy = isVipTab ? vipSortBy : sortBy;
  const activeSortOrder = isVipTab ? vipSortOrder : sortOrder;
  const activeFilters = isVipTab ? vipFilters : filters;
  const activeSelectedUsers = isVipTab ? vipSelectedUsers : selectedUsers;

  // Check admin authorization
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(`${API.URL}/api/auth/me`, {
          credentials: 'include'
        });

        if (!res.ok) {
          setAuthError(`Please log in with your ${ADMIN_EMAIL_DOMAIN} email`);
          setAuthLoading(false);
          return;
        }

        const data = await res.json();
        const email = data.user?.email?.toLowerCase();

        if (!email?.endsWith(ADMIN_EMAIL_DOMAIN)) {
          setAuthError(`Admin access restricted to ${ADMIN_EMAIL_DOMAIN} emails only`);
          setAuthLoading(false);
          return;
        }

        setAdminUser(data.user);
        setIsAuthorized(true);
        setAuthLoading(false);
      } catch (err) {
        setAuthError('Failed to verify admin access');
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  const adminUsersPath = (scope = 'regular') =>
    scope === 'vip' ? '/api/early-admin/vip-users' : '/api/early-admin/users';
  const adminStatsPath = (scope = 'regular') =>
    scope === 'vip' ? '/api/early-admin/vip-stats' : '/api/early-admin/stats';
  const adminExportPath = (scope = 'regular') =>
    scope === 'vip' ? '/api/early-admin/export/vip-csv' : '/api/early-admin/export/csv';
  const adminBulkPath = (scope = 'regular') =>
    scope === 'vip' ? '/api/early-admin/vip-users/bulk-action' : '/api/early-admin/bulk-action';

  // Fetch users
  const fetchUsers = useCallback(async () => {
    if (!isAuthorized) return;

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sortBy,
        sortOrder,
        ...(search && { search }),
        ...(filters.hasUsername && { hasUsername: filters.hasUsername }),
        ...(filters.isPremium && { isPremium: filters.isPremium }),
        ...(filters.hasEmail && { hasEmail: filters.hasEmail }),
        ...(filters.hasPendingName && { hasPendingName: filters.hasPendingName }),
        ...(filters.premiumClaim && { premiumClaim: filters.premiumClaim })
      });

      const res = await fetch(`${API.URL}${adminUsersPath('regular')}?${params}`, {
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch users');
      }

      const data = await res.json();
      setUsers(data.users);
      setTotalPages(data.pagination.pages);
      setStats(data.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, page, limit, search, sortBy, sortOrder, filters]);

  const fetchVipUsers = useCallback(async () => {
    if (!isAuthorized) return;

    setVipLoading(true);
    setVipError('');

    try {
      const params = new URLSearchParams({
        page: vipPage.toString(),
        limit: limit.toString(),
        sortBy: vipSortBy,
        sortOrder: vipSortOrder,
        ...(vipSearch && { search: vipSearch }),
        ...(vipFilters.hasUsername && { hasUsername: vipFilters.hasUsername }),
        ...(vipFilters.isPremium && { isPremium: vipFilters.isPremium }),
        ...(vipFilters.hasEmail && { hasEmail: vipFilters.hasEmail }),
        ...(vipFilters.hasPendingName && { hasPendingName: vipFilters.hasPendingName }),
        ...(vipFilters.premiumClaim && { premiumClaim: vipFilters.premiumClaim })
      });

      const res = await fetch(`${API.URL}${adminUsersPath('vip')}?${params}`, {
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch VIP users');
      }

      const data = await res.json();
      setVipUsers(data.users);
      setVipTotalPages(data.pagination.pages);
      setVipStats(data.stats);
    } catch (err) {
      setVipError(err.message);
    } finally {
      setVipLoading(false);
    }
  }, [isAuthorized, vipPage, limit, vipSearch, vipSortBy, vipSortOrder, vipFilters]);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    if (!isAuthorized) return;

    try {
      const res = await fetch(`${API.URL}${adminStatsPath('regular')}`, {
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, [isAuthorized]);

  const fetchVipStats = useCallback(async () => {
    if (!isAuthorized) return;

    try {
      const res = await fetch(`${API.URL}${adminStatsPath('vip')}`, {
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setVipStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch VIP stats:', err);
    }
  }, [isAuthorized]);

  // Fetch username requests
  const fetchUsernameRequests = useCallback(async () => {
    if (!isAuthorized) return;

    setRequestsLoading(true);
    setRequestsError('');

    try {
      const res = await fetch(`${API.URL}/api/early-admin/username-requests?status=pending`, {
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch requests');
      }

      const data = await res.json();
      setUsernameRequests(data.requests || []);
    } catch (err) {
      setRequestsError(err.message);
    } finally {
      setRequestsLoading(false);
    }
  }, [isAuthorized]);

  // Approve username request
  const approveUsernameRequest = async (requestId) => {
    try {
      const res = await fetch(`${API.URL}/api/early-admin/username-requests/${requestId}/approve`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to approve');
      }

      // Refresh the list
      fetchUsernameRequests();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  // Deny username request
  const denyUsernameRequest = async (requestId, reason = '') => {
    try {
      const res = await fetch(`${API.URL}/api/early-admin/username-requests/${requestId}/deny`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ reason })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to deny');
      }

      // Refresh the list
      fetchUsernameRequests();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      fetchUsers();
    }
  }, [fetchUsers, isAuthorized]);

  useEffect(() => {
    if (isAuthorized && activeTab === 'vip') {
      fetchVipUsers();
    }
  }, [fetchVipUsers, isAuthorized, activeTab]);

  useEffect(() => {
    if (isAuthorized && activeTab === 'stats') {
      fetchStats();
    }
  }, [fetchStats, isAuthorized, activeTab]);

  useEffect(() => {
    if (isAuthorized && activeTab === 'requests') {
      fetchUsernameRequests();
    }
  }, [fetchUsernameRequests, isAuthorized, activeTab]);

  useEffect(() => {
    if (isAuthorized && activeTab === 'vip') {
      fetchVipStats();
    }
  }, [fetchVipStats, isAuthorized, activeTab]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVipSearch(vipSearchInput);
      setVipPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [vipSearchInput]);

  const setScopedError = (scope, message) => {
    if (scope === 'vip') {
      setVipError(message);
    } else {
      setError(message);
    }
  };

  const clearActiveError = () => {
    if (isVipTab) {
      setVipError('');
    } else {
      setError('');
    }
  };

  const handleSearchInputChange = (value) => {
    if (isVipTab) {
      setVipSearchInput(value);
    } else {
      setSearchInput(value);
    }
  };

  const clearSearchInput = () => {
    if (isVipTab) {
      setVipSearchInput('');
    } else {
      setSearchInput('');
    }
  };

  const setActivePageValue = (value) => {
    if (isVipTab) {
      setVipPage(value);
    } else {
      setPage(value);
    }
  };

  const setActiveFiltersValue = (next) => {
    if (isVipTab) {
      setVipFilters(next);
    } else {
      setFilters(next);
    }
  };

  const resetActiveFilters = () => {
    const reset = { hasUsername: '', isPremium: '', hasEmail: '', hasPendingName: '', premiumClaim: '' };
    setActiveFiltersValue(reset);
    setActivePageValue(1);
  };

  const clearActiveSelection = () => {
    if (isVipTab) {
      setVipSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set());
    }
  };

  const refreshActiveUsers = () => {
    if (isVipTab) {
      fetchVipUsers();
    } else {
      fetchUsers();
    }
  };

  const refreshUsers = async (scope) => {
    if (scope === 'vip') {
      await fetchVipUsers();
    } else {
      await fetchUsers();
    }
  };

  // API actions
  const updateUser = async (userId, updates, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates)
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update user');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const addPoints = async (userId, amount, reason, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}/add-points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ amount, reason })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to add points');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const assignUsername = async (userId, username, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}/assign-username`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to assign username');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const deleteUser = async (userId, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete user');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const banUser = async (userId, banned, reason, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}/ban`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ banned, reason })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update ban status');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const approveName = async (userId, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}/approve-name`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to approve name');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const rejectName = async (userId, reason, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}/reject-name`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reason })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to reject name');
      }

      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const bulkAction = async (action, data = {}, scope = 'regular') => {
    try {
      const selected = scope === 'vip' ? vipSelectedUsers : selectedUsers;
      const res = await fetch(`${API.URL}${adminBulkPath(scope)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action,
          userIds: Array.from(selected),
          data
        })
      });

      if (!res.ok) {
        const responseData = await res.json();
        throw new Error(responseData.error || 'Bulk action failed');
      }

      if (scope === 'vip') {
        setVipSelectedUsers(new Set());
      } else {
        setSelectedUsers(new Set());
      }
      await refreshUsers(scope);
      return true;
    } catch (err) {
      setScopedError(scope, err.message);
      return false;
    }
  };

  const downloadCSV = async (format = 'full', scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminExportPath(scope)}?format=${format}`, {
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const fileLabel = scope === 'vip' ? 'vip' : 'waitlist';
      a.download = format === 'testflight' 
        ? `heir-${fileLabel}-testflight-${Date.now()}.csv`
        : `heir-${fileLabel}-waitlist-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      setScopedError(scope, 'Failed to download CSV');
    }
  };

  const viewUserDetail = async (userId, scope = 'regular') => {
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${userId}`, {
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to fetch user details');

      const data = await res.json();
      setUserDetailModal({ user: data.user, scope });
    } catch (err) {
      setScopedError(scope, err.message);
    }
  };

  const toggleSort = (field, scope = 'regular') => {
    if (scope === 'vip') {
      if (vipSortBy === field) {
        setVipSortOrder(vipSortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setVipSortBy(field);
        setVipSortOrder('desc');
      }
      setVipPage(1);
      return;
    }

    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const toggleUserSelection = (userId, scope = 'regular') => {
    const setter = scope === 'vip' ? setVipSelectedUsers : setSelectedUsers;
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const toggleAllUsers = (scope = 'regular') => {
    if (scope === 'vip') {
      setVipSelectedUsers((prev) => {
        if (prev.size === vipUsers.length) {
          return new Set();
        }
        return new Set(vipUsers.map(u => u._id));
      });
      return;
    }

    if (selectedUsers.size === users.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(users.map(u => u._id)));
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // Could add a toast notification here
  };

  // Styles
  const styles = useMemo(() => ({
    container: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, -apple-system, sans-serif'
    },
    header: {
      background: 'var(--color-bg-secondary)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--color-border)',
      padding: '1rem 2rem',
      position: 'sticky',
      top: 0,
      zIndex: 100
    },
    headerInner: {
      maxWidth: '1600px',
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem'
    },
    logo: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: 700,
      letterSpacing: '-0.02em'
    },
    adminBadge: {
      background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
      color: '#000',
      padding: '0.25rem 0.75rem',
      borderRadius: '999px',
      fontSize: '0.75rem',
      fontWeight: 600
    },
    main: {
      maxWidth: '1600px',
      margin: '0 auto',
      padding: '2rem'
    },
    tabs: {
      display: 'flex',
      gap: '0.5rem',
      marginBottom: '1.5rem'
    },
    tab: {
      padding: '0.75rem 1.5rem',
      borderRadius: '12px',
      border: 'none',
      background: 'var(--color-surface)',
      color: 'var(--color-text-muted)',
      cursor: 'pointer',
      transition: 'all 0.2s',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontWeight: 500
    },
    tabActive: {
      background: 'rgba(207,181,59,0.2)',
      color: '#cfb53b'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '1rem',
      marginBottom: '2rem'
    },
    statCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      padding: '1.25rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    statIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    statValue: {
      fontSize: '1.75rem',
      fontWeight: 700,
      lineHeight: 1
    },
    statLabel: {
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)',
      marginTop: '0.25rem'
    },
    toolbar: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '1rem',
      alignItems: 'center',
      marginBottom: '1.5rem'
    },
    searchBox: {
      flex: '1 1 300px',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.75rem 1rem'
    },
    searchInput: {
      flex: 1,
      background: 'transparent',
      border: 'none',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none'
    },
    button: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.75rem 1rem',
      borderRadius: '12px',
      border: 'none',
      cursor: 'pointer',
      fontWeight: 500,
      fontSize: '0.9rem',
      transition: 'all 0.2s'
    },
    buttonPrimary: {
      background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
      color: '#000'
    },
    buttonSecondary: {
      background: 'var(--color-surface)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)'
    },
    buttonDanger: {
      background: 'rgba(239,68,68,0.2)',
      color: '#ef4444',
      border: '1px solid rgba(239,68,68,0.3)'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      background: 'var(--color-surface)',
      borderRadius: '16px',
      overflow: 'visible',
      border: '1px solid var(--color-border)'
    },
    th: {
      textAlign: 'left',
      padding: '1rem',
      background: 'var(--color-bg-secondary)',
      borderBottom: '1px solid var(--color-border)',
      fontSize: '0.85rem',
      fontWeight: 600,
      color: 'var(--color-text-muted)',
      cursor: 'pointer',
      userSelect: 'none',
      whiteSpace: 'nowrap'
    },
    td: {
      padding: '1rem',
      borderBottom: '1px solid var(--color-border)',
      fontSize: '0.9rem'
    },
    checkbox: {
      width: '18px',
      height: '18px',
      borderRadius: '4px',
      cursor: 'pointer',
      accentColor: '#cfb53b'
    },
    badge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.25rem',
      padding: '0.25rem 0.6rem',
      borderRadius: '999px',
      fontSize: '0.75rem',
      fontWeight: 500
    },
    badgePremium: {
      background: 'rgba(207,181,59,0.2)',
      color: '#cfb53b'
    },
    badgeBanned: {
      background: 'rgba(239,68,68,0.2)',
      color: '#ef4444'
    },
    badgePending: {
      background: 'rgba(251,191,36,0.2)',
      color: '#fbbf24'
    },
    dropdownButton: {
      background: 'transparent',
      border: 'none',
      color: 'var(--color-text-muted)',
      cursor: 'pointer',
      padding: '0.5rem',
      borderRadius: '8px',
      transition: 'all 0.2s',
      position: 'relative',
      zIndex: 10
    },
    dropdown: {
      position: 'fixed',
      background: 'var(--color-bg-secondary)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      minWidth: '180px',
      boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
      zIndex: 1000
    },
    dropdownItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      padding: '0.75rem 1rem',
      color: 'var(--color-text)',
      cursor: 'pointer',
      transition: 'background 0.2s',
      fontSize: '0.9rem',
      border: 'none',
      background: 'transparent',
      width: '100%',
      textAlign: 'left'
    },
    pagination: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: '1.5rem',
      padding: '1rem',
      background: 'var(--color-surface)',
      borderRadius: '12px',
      border: '1px solid var(--color-border)'
    },
    modal: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      zIndex: 200
    },
    modalContent: {
      background: 'var(--color-bg-secondary)',
      border: '1px solid var(--color-border)',
      borderRadius: '20px',
      width: '100%',
      maxWidth: '500px',
      maxHeight: '90vh',
      overflow: 'auto'
    },
    modalHeader: {
      padding: '1.5rem',
      borderBottom: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    modalBody: {
      padding: '1.5rem'
    },
    modalFooter: {
      padding: '1.5rem',
      borderTop: '1px solid var(--color-border)',
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '0.75rem'
    },
    input: {
      width: '100%',
      padding: '0.875rem 1rem',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      transition: 'border-color 0.2s'
    },
    label: {
      display: 'block',
      marginBottom: '0.5rem',
      fontSize: '0.9rem',
      fontWeight: 500,
      color: 'var(--color-text-muted)'
    },
    filterChip: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.5rem 0.75rem',
      background: 'rgba(207,181,59,0.15)',
      border: '1px solid rgba(207,181,59,0.3)',
      borderRadius: '999px',
      fontSize: '0.8rem',
      color: '#cfb53b'
    },
    select: {
      padding: '0.5rem 1rem',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      color: 'var(--color-text)',
      fontSize: '0.85rem',
      cursor: 'pointer'
    },
    error: {
      background: 'rgba(239,68,68,0.15)',
      border: '1px solid rgba(239,68,68,0.3)',
      color: '#fca5a5',
      padding: '1rem',
      borderRadius: '12px',
      marginBottom: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    }
  }), []);

  // Loading state
  if (authLoading) {
    return (
      <div style={{ ...styles.container, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Verifying admin access...</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
        </div>
      </div>
    );
  }

  // Unauthorized state
  if (!isAuthorized) {
    return (
      <div style={{ ...styles.container, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ 
          textAlign: 'center', 
          background: 'var(--color-surface)', 
          padding: '3rem', 
          borderRadius: '24px',
          border: '1px solid var(--color-border)',
          maxWidth: '450px'
        }}>
          <AlertTriangle size={48} color="#ef4444" style={{ marginBottom: '1.5rem' }} />
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Access Denied</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', lineHeight: 1.6 }}>
            {authError || 'You do not have permission to access the admin panel.'}
          </p>
          <button 
            onClick={() => navigate('/')} 
            style={{ ...styles.button, ...styles.buttonSecondary }}
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <img src="/assets/logo-geometric.png" alt="HEIR" style={{ height: '36px', width: '36px' }} />
            <div>
              <div style={styles.title}>Early Access Admin</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{adminUser?.email}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={styles.adminBadge}>Admin</span>
            <button onClick={() => navigate('/early')} style={{ ...styles.button, ...styles.buttonSecondary }}>
              View Public Page
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Error display */}
        {activeError && (
          <div style={styles.error}>
            <AlertTriangle size={20} />
            <span>{activeError}</span>
            <button onClick={clearActiveError} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('users')}
            style={{ ...styles.tab, ...(activeTab === 'users' ? styles.tabActive : {}) }}
          >
            <Users size={18} />
            Users
          </button>
          <button
            onClick={() => setActiveTab('vip')}
            style={{ ...styles.tab, ...(activeTab === 'vip' ? styles.tabActive : {}) }}
          >
            <Crown size={18} />
            VIP Users
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            style={{ ...styles.tab, ...(activeTab === 'stats' ? styles.tabActive : {}) }}
          >
            <BarChart3 size={18} />
            Statistics
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            style={{ ...styles.tab, ...(activeTab === 'requests' ? styles.tabActive : {}), position: 'relative' }}
          >
            <Edit3 size={18} />
            Requests
            {usernameRequests.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '4px',
                right: '8px',
                background: '#ef4444',
                color: 'white',
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: '10px',
                minWidth: '18px',
                textAlign: 'center'
              }}>
                {usernameRequests.length}
              </span>
            )}
          </button>
        </div>

        {/* Stats Overview */}
        {activeStats && (
          <div style={styles.statsGrid}>
            <div style={styles.statCard}>
              <div style={{ ...styles.statIcon, background: 'rgba(59,130,246,0.2)' }}>
                <Users size={24} color="#3b82f6" />
              </div>
              <div>
                <div style={styles.statValue}>{activeStats.totalUsers?.toLocaleString()}</div>
                <div style={styles.statLabel}>Total Users</div>
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={{ ...styles.statIcon, background: 'rgba(34,197,94,0.2)' }}>
                <UserCheck size={24} color="#22c55e" />
              </div>
              <div>
                <div style={styles.statValue}>{activeStats.usersWithUsername?.toLocaleString()}</div>
                <div style={styles.statLabel}>With Username</div>
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={{ ...styles.statIcon, background: 'rgba(251,191,36,0.2)' }}>
                <Clock size={24} color="#fbbf24" />
              </div>
              <div>
                <div style={styles.statValue}>{activeStats.pendingNames?.toLocaleString()}</div>
                <div style={styles.statLabel}>Users Without Username</div>
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={{ ...styles.statIcon, background: 'rgba(207,181,59,0.2)' }}>
                <Crown size={24} color="#cfb53b" />
              </div>
              <div>
                <div style={styles.statValue}>{activeStats.premiumUsers?.toLocaleString()}</div>
                <div style={styles.statLabel}>Premium Users</div>
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={{ ...styles.statIcon, background: 'rgba(139,92,246,0.2)' }}>
                <TrendingUp size={24} color="#8b5cf6" />
              </div>
              <div>
                <div style={styles.statValue}>{(activeStats.points?.total ?? activeStats.totalPoints)?.toLocaleString()}</div>
                <div style={styles.statLabel}>Total Points</div>
              </div>
            </div>
          </div>
        )}

        {(activeTab === 'users' || activeTab === 'vip') && (
          <>
            {/* Toolbar */}
            <div style={styles.toolbar}>
              <div style={styles.searchBox}>
                <Search size={18} color="rgba(255,255,255,0.5)" />
                <input
                  type="text"
                  placeholder="Search by username, email, or ID..."
                value={activeSearchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                  style={styles.searchInput}
                />
              {activeSearchInput && (
                <button onClick={clearSearchInput} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                    <X size={16} />
                  </button>
                )}
              </div>

              <button onClick={() => setShowFilters(!showFilters)} style={{ ...styles.button, ...styles.buttonSecondary }}>
                <Filter size={18} />
                Filters
              </button>

              <button onClick={refreshActiveUsers} style={{ ...styles.button, ...styles.buttonSecondary }}>
                <RefreshCw size={18} className={activeLoading ? 'animate-spin' : ''} />
                Refresh
              </button>

              <div style={{ position: 'relative' }}>
                <button onClick={() => setActiveDropdown(activeDropdown === 'export' ? null : 'export')} style={{ ...styles.button, ...styles.buttonPrimary }}>
                  <Download size={18} />
                  Export
                </button>
                {activeDropdown === 'export' && (
                  <div style={{ ...styles.dropdown, position: 'absolute', right: 0, top: 'calc(100% + 4px)' }}>
                    <button onClick={() => { downloadCSV('full', activeScope); setActiveDropdown(null); }} style={styles.dropdownItem}>
                      <Download size={16} />
                      Full Export (CSV)
                    </button>
                    <button onClick={() => { downloadCSV('testflight', activeScope); setActiveDropdown(null); }} style={styles.dropdownItem}>
                      <Download size={16} />
                      TestFlight Format
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Filters panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: 'hidden', marginBottom: '1.5rem' }}
                >
                  <div style={{ 
                    background: 'var(--color-surface)', 
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    padding: '1rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    alignItems: 'center'
                  }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginRight: '0.5rem' }}>Username:</label>
                      <select 
                        value={activeFilters.hasUsername}
                        onChange={(e) => { setActiveFiltersValue({ ...activeFilters, hasUsername: e.target.value }); setActivePageValue(1); }}
                        style={styles.select}
                      >
                        <option value="">All</option>
                        <option value="true">Has Username</option>
                        <option value="false">No Username</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginRight: '0.5rem' }}>Premium:</label>
                      <select 
                        value={activeFilters.isPremium}
                        onChange={(e) => { setActiveFiltersValue({ ...activeFilters, isPremium: e.target.value }); setActivePageValue(1); }}
                        style={styles.select}
                      >
                        <option value="">All</option>
                        <option value="true">Premium</option>
                        <option value="false">Regular</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginRight: '0.5rem' }}>Email:</label>
                      <select 
                        value={activeFilters.hasEmail}
                        onChange={(e) => { setActiveFiltersValue({ ...activeFilters, hasEmail: e.target.value }); setActivePageValue(1); }}
                        style={styles.select}
                      >
                        <option value="">All</option>
                        <option value="true">Has Email</option>
                        <option value="false">No Email</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginRight: '0.5rem' }}>Name Request:</label>
                      <select 
                        value={activeFilters.hasPendingName}
                        onChange={(e) => { setActiveFiltersValue({ ...activeFilters, hasPendingName: e.target.value }); setActivePageValue(1); }}
                        style={styles.select}
                      >
                        <option value="">All</option>
                        <option value="true">Pending Approval</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginRight: '0.5rem' }}>Premium Claim:</label>
                      <select 
                        value={activeFilters.premiumClaim}
                        onChange={(e) => { setActiveFiltersValue({ ...activeFilters, premiumClaim: e.target.value }); setActivePageValue(1); }}
                        style={styles.select}
                      >
                        <option value="">All</option>
                        <option value="claimed">Claimed</option>
                        <option value="eligible">Eligible (500+ pts)</option>
                      </select>
                    </div>
                    <button
                      onClick={resetActiveFilters}
                      style={{ ...styles.button, ...styles.buttonSecondary, padding: '0.5rem 0.75rem' }}
                    >
                      Clear Filters
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bulk actions */}
            {activeSelectedUsers.size > 0 && (
              <div style={{ 
                background: 'rgba(207,181,59,0.1)', 
                border: '1px solid rgba(207,181,59,0.3)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <span style={{ color: '#cfb53b', fontWeight: 500 }}>
                  {activeSelectedUsers.size} user{activeSelectedUsers.size !== 1 ? 's' : ''} selected
                </span>
                <button onClick={() => setBulkActionModal({ type: 'add_points', scope: activeScope })} style={{ ...styles.button, ...styles.buttonSecondary, padding: '0.5rem 0.75rem' }}>
                  <Gift size={16} />
                  Add Points
                </button>
                <button onClick={() => setBulkActionModal({ type: 'ban', scope: activeScope })} style={{ ...styles.button, ...styles.buttonSecondary, padding: '0.5rem 0.75rem' }}>
                  <Ban size={16} />
                  Ban
                </button>
                <button onClick={() => setBulkActionModal({ type: 'delete', scope: activeScope })} style={{ ...styles.button, ...styles.buttonDanger, padding: '0.5rem 0.75rem' }}>
                  <Trash2 size={16} />
                  Delete
                </button>
                <button onClick={clearActiveSelection} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Users Table */}
            <div style={{ overflowX: 'auto', overflowY: 'visible', position: 'relative' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>
                      <input
                        type="checkbox"
                        checked={activeSelectedUsers.size === activeUsers.length && activeUsers.length > 0}
                        onChange={() => toggleAllUsers(activeScope)}
                        style={styles.checkbox}
                      />
                    </th>
                    <th style={styles.th} onClick={() => toggleSort('username', activeScope)}>
                      Username {activeSortBy === 'username' && (activeSortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />)}
                    </th>
                    <th style={styles.th} onClick={() => toggleSort('email', activeScope)}>
                      Email {activeSortBy === 'email' && (activeSortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />)}
                    </th>
                    <th style={styles.th} onClick={() => toggleSort('points', activeScope)}>
                      Points {activeSortBy === 'points' && (activeSortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />)}
                    </th>
                    <th style={styles.th} onClick={() => toggleSort('referralCount', activeScope)}>
                      Referrals {activeSortBy === 'referralCount' && (activeSortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />)}
                    </th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th} onClick={() => toggleSort('createdAt', activeScope)}>
                      Joined {activeSortBy === 'createdAt' && (activeSortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />)}
                    </th>
                    <th style={styles.th}></th>
                  </tr>
                </thead>
                <tbody>
                  {activeLoading ? (
                    <tr>
                      <td colSpan={8} style={{ ...styles.td, textAlign: 'center', padding: '3rem' }}>
                        <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', opacity: 0.5 }} />
                        <p style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>Loading users...</p>
                      </td>
                    </tr>
                  ) : activeUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ ...styles.td, textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                        No users found
                      </td>
                    </tr>
                  ) : (
                    activeUsers.map((user) => (
                      <tr key={user._id} style={{ background: activeSelectedUsers.has(user._id) ? 'rgba(207,181,59,0.05)' : 'transparent' }}>
                        <td style={styles.td}>
                          <input
                            type="checkbox"
                            checked={activeSelectedUsers.has(user._id)}
                            onChange={() => toggleUserSelection(user._id, activeScope)}
                            style={styles.checkbox}
                          />
                        </td>
                        <td style={styles.td}>
                          {user.username ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontWeight: 500 }}>@{user.username}</span>
                              <button 
                                onClick={() => copyToClipboard(user.username)}
                                style={{ background: 'transparent', border: 'none', color: 'var(--color-text-subtle)', cursor: 'pointer', padding: '2px' }}
                              >
                                <Copy size={14} />
                              </button>
                            </div>
                          ) : user.requestedUsername ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ ...styles.badge, background: 'rgba(251,146,60,0.2)', color: '#fb923c' }}>
                                <Clock size={12} />
                                Pending: @{user.requestedUsername}
                              </span>
                            </div>
                          ) : (
                            <span style={{ ...styles.badge, ...styles.badgePending }}>
                              <Clock size={12} />
                              No Username
                            </span>
                          )}
                        </td>
                        <td style={styles.td}>
                          {user.email ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Mail size={14} color="rgba(255,255,255,0.4)" />
                              <span style={{ color: 'var(--color-text)' }}>{user.email}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--color-text-subtle)' }}>-</span>
                          )}
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 600, color: '#cfb53b' }}>{user.points || 0}</span>
                        </td>
                        <td style={styles.td}>
                          {user.referralCount || 0}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                            {user.isPremium && (
                              <span style={{ ...styles.badge, ...styles.badgePremium }}>
                                <Crown size={12} />
                                Premium
                              </span>
                            )}
                            {user.claimedRewards?.some(r => r.rewardType === 'premium_month') && (
                              <span style={{ ...styles.badge, background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>
                                <Check size={12} />
                                Claimed
                              </span>
                            )}
                            {!user.claimedRewards?.some(r => r.rewardType === 'premium_month') && (user.points || 0) >= 500 && (
                              <span style={{ ...styles.badge, background: 'rgba(59,130,246,0.15)', color: '#3b82f6' }}>
                                <Gift size={12} />
                                Eligible
                              </span>
                            )}
                            {user.isBanned && (
                              <span style={{ ...styles.badge, ...styles.badgeBanned }}>
                                <Ban size={12} />
                                Banned
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={{ color: 'var(--color-text-muted)' }}>{formatRelativeTime(user.createdAt)}</span>
                        </td>
                        <td style={{ ...styles.td, position: 'relative' }}>
                          <button
                            type="button"
                            onClick={(e) => { 
                              e.preventDefault();
                              e.stopPropagation();
                              if (activeDropdown === user._id) {
                                setActiveDropdown(null);
                              } else {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setDropdownPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
                                setActiveDropdown(user._id);
                              }
                            }}
                            style={styles.dropdownButton}
                          >
                            <MoreVertical size={18} />
                          </button>
                          {activeDropdown === user._id && (
                            <div style={{ ...styles.dropdown, position: 'fixed', top: dropdownPos.top, right: dropdownPos.right }} onClick={(e) => e.stopPropagation()}>
                              <button onClick={() => { viewUserDetail(user._id, activeScope); setActiveDropdown(null); }} style={styles.dropdownItem}>
                                <Eye size={16} />
                                View Details
                              </button>
                              <button onClick={() => { setEditModal({ user, scope: activeScope }); setActiveDropdown(null); }} style={styles.dropdownItem}>
                                <Edit3 size={16} />
                                Edit User
                              </button>
                              <button onClick={() => { setPointsModal({ user, scope: activeScope }); setActiveDropdown(null); }} style={styles.dropdownItem}>
                                <Gift size={16} />
                                Adjust Points
                              </button>
                              {/* Name management options */}
                              {user.requestedUsername && (
                                <>
                                  <button 
                                    onClick={() => { setNameApprovalModal({ user, action: 'approve', scope: activeScope }); setActiveDropdown(null); }} 
                                    style={{ ...styles.dropdownItem, color: '#22c55e' }}
                                  >
                                    <Check size={16} />
                                    Approve "{user.requestedUsername}"
                                  </button>
                                  <button 
                                    onClick={() => { setNameApprovalModal({ user, action: 'reject', scope: activeScope }); setActiveDropdown(null); }} 
                                    style={{ ...styles.dropdownItem, color: '#ef4444' }}
                                  >
                                    <X size={16} />
                                    Reject Name Request
                                  </button>
                                </>
                              )}
                              {!user.username && !user.requestedUsername && (
                                <button onClick={() => { setUsernameModal({ user, scope: activeScope }); setActiveDropdown(null); }} style={styles.dropdownItem}>
                                  <Plus size={16} />
                                  Assign Username
                                </button>
                              )}
                              {user.username && (
                                <button onClick={() => { setUsernameModal({ user, scope: activeScope }); setActiveDropdown(null); }} style={styles.dropdownItem}>
                                  <Edit3 size={16} />
                                  Change Username
                                </button>
                              )}
                              <button 
                                onClick={() => { setConfirmModal({ type: 'ban', user, banned: !user.isBanned, scope: activeScope }); setActiveDropdown(null); }}
                                style={{ ...styles.dropdownItem, color: user.isBanned ? '#22c55e' : '#fbbf24' }}
                              >
                                {user.isBanned ? <UserCheck size={16} /> : <Ban size={16} />}
                                {user.isBanned ? 'Unban User' : 'Ban User'}
                              </button>
                              <button 
                                onClick={() => { setConfirmModal({ type: 'delete', user, scope: activeScope }); setActiveDropdown(null); }}
                                style={{ ...styles.dropdownItem, color: '#ef4444' }}
                              >
                                <Trash2 size={16} />
                                Delete User
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={styles.pagination}>
              <span style={{ color: 'var(--color-text-muted)' }}>
                Page {activePage} of {activeTotalPages}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => setActivePageValue(Math.max(1, activePage - 1))}
                  disabled={activePage === 1}
                  style={{ ...styles.button, ...styles.buttonSecondary, padding: '0.5rem 0.75rem', opacity: activePage === 1 ? 0.5 : 1 }}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => setActivePageValue(Math.min(activeTotalPages, activePage + 1))}
                  disabled={activePage === activeTotalPages}
                  style={{ ...styles.button, ...styles.buttonSecondary, padding: '0.5rem 0.75rem', opacity: activePage === activeTotalPages ? 0.5 : 1 }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'stats' && stats && (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {/* Signup trends */}
            <div style={{ 
              background: 'var(--color-surface)', 
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '1.5rem'
            }}>
              <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Signup Trends</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(59,130,246,0.1)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: '#3b82f6' }}>{stats.signups?.today || 0}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Today</div>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(34,197,94,0.1)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: '#22c55e' }}>{stats.signups?.thisWeek || 0}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>This Week</div>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(139,92,246,0.1)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: '#8b5cf6' }}>{stats.signups?.thisMonth || 0}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>This Month</div>
                </div>
              </div>
            </div>

            {/* Top referrers */}
            <div style={{ 
              background: 'var(--color-surface)', 
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '1.5rem'
            }}>
              <h3 style={{ marginBottom: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trophy size={20} color="#cfb53b" />
                Top Referrers
              </h3>
              {stats.topReferrers?.length > 0 ? (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {stats.topReferrers.map((user, idx) => (
                    <div key={user._id} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '1rem',
                      padding: '0.75rem',
                      background: idx < 3 ? 'rgba(207,181,59,0.05)' : 'transparent',
                      borderRadius: '8px'
                    }}>
                      <span style={{ 
                        width: '28px', 
                        height: '28px', 
                        borderRadius: '50%',
                        background: idx === 0 ? '#cfb53b' : idx === 1 ? '#94a3b8' : idx === 2 ? '#cd7f32' : 'rgba(255,255,255,0.1)',
                        color: idx < 3 ? '#000' : '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.8rem'
                      }}>
                        {idx + 1}
                      </span>
                      <span style={{ flex: 1, fontWeight: 500 }}>@{user.username || 'anonymous'}</span>
                      <span style={{ color: '#cfb53b', fontWeight: 600 }}>{user.referralCount} referrals</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>{user.points} pts</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--color-text-muted)' }}>No referrals yet</p>
              )}
            </div>

            {/* Recent activity */}
            <div style={{ 
              background: 'var(--color-surface)', 
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '1.5rem'
            }}>
              <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Recent Signups</h3>
              {stats.recentActivity?.length > 0 ? (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {stats.recentActivity.map((user) => (
                    <div key={user._id} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '1rem',
                      padding: '0.5rem 0',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      <span style={{ fontWeight: 500 }}>{user.username ? `@${user.username}` : user.email || 'Anonymous'}</span>
                      <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                        {formatRelativeTime(user.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--color-text-muted)' }}>No recent activity</p>
              )}
            </div>
          </div>
        )}

        {/* Username Requests Tab */}
        {activeTab === 'requests' && (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <div style={{ 
              background: 'var(--color-surface)', 
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.5rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem' }}>Pending Username Change Requests</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
                    Requests from users who want to change their existing username
                  </p>
                </div>
                <button
                  onClick={fetchUsernameRequests}
                  disabled={requestsLoading}
                  style={{
                    background: 'var(--color-surface-strong)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.5rem 1rem',
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <RefreshCw size={16} className={requestsLoading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              {requestsError && (
                <div style={{ 
                  background: 'rgba(239,68,68,0.1)', 
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1rem',
                  color: '#f87171'
                }}>
                  {requestsError}
                </div>
              )}

              {requestsLoading ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                  Loading requests...
                </div>
              ) : usernameRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                  No pending username requests
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {usernameRequests.map((request) => (
                    <div
                      key={request._id}
                      style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '10px',
                        padding: '1rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                            <span style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--color-accent)' }}>
                              @{request.requestedUsername}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                            Requested by: {request.email || request.waitlistEntryId?.email || 'Unknown'}
                          </div>
                          {request.waitlistEntryId?.username && (
                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                              Current username: @{request.waitlistEntryId.username}
                            </div>
                          )}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
                          {formatRelativeTime(request.createdAt)}
                        </div>
                      </div>

                      {request.reason && (
                        <div style={{ 
                          background: 'var(--color-surface)', 
                          borderRadius: '6px', 
                          padding: '0.75rem',
                          marginBottom: '0.75rem',
                          fontSize: '0.9rem',
                          color: 'var(--color-text-muted)',
                          fontStyle: 'italic'
                        }}>
                          "{request.reason}"
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={async () => {
                            const result = await approveUsernameRequest(request._id);
                            if (!result.success) {
                              alert(result.error || 'Failed to approve');
                            }
                          }}
                          style={{
                            background: 'rgba(34,197,94,0.2)',
                            border: '1px solid rgba(34,197,94,0.4)',
                            borderRadius: '6px',
                            padding: '0.5rem 1rem',
                            color: '#22c55e',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.85rem',
                            fontWeight: 500
                          }}
                        >
                          <Check size={16} />
                          Approve
                        </button>
                        <button
                          onClick={async () => {
                            const reason = prompt('Reason for denial (optional):');
                            const result = await denyUsernameRequest(request._id, reason || '');
                            if (!result.success) {
                              alert(result.error || 'Failed to deny');
                            }
                          }}
                          style={{
                            background: 'rgba(239,68,68,0.2)',
                            border: '1px solid rgba(239,68,68,0.4)',
                            borderRadius: '6px',
                            padding: '0.5rem 1rem',
                            color: '#ef4444',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.85rem',
                            fontWeight: 500
                          }}
                        >
                          <X size={16} />
                          Deny
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Click outside handler - lower z-index than dropdown */}
      {activeDropdown && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 45 }} 
          onClick={() => setActiveDropdown(null)}
        />
      )}

      {/* Edit User Modal */}
      {editModal && (
        <EditUserModal
          user={editModal.user}
          styles={styles}
          onClose={() => setEditModal(null)}
          onSave={async (updates) => {
            const success = await updateUser(editModal.user._id, updates, editModal.scope);
            if (success) setEditModal(null);
          }}
        />
      )}

      {/* Points Modal */}
      {pointsModal && (
        <PointsModal
          user={pointsModal.user}
          styles={styles}
          onClose={() => setPointsModal(null)}
          onSave={async (amount, reason) => {
            const success = await addPoints(pointsModal.user._id, amount, reason, pointsModal.scope);
            if (success) setPointsModal(null);
          }}
        />
      )}

      {/* Username Modal */}
      {usernameModal && (
        <UsernameModal
          user={usernameModal.user}
          styles={styles}
          onClose={() => setUsernameModal(null)}
          onSave={async (username) => {
            const success = await assignUsername(usernameModal.user._id, username, usernameModal.scope);
            if (success) setUsernameModal(null);
          }}
        />
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <ConfirmModal
          type={confirmModal.type}
          user={confirmModal.user}
          banned={confirmModal.banned}
          styles={styles}
          onClose={() => setConfirmModal(null)}
          onConfirm={async (data) => {
            if (confirmModal.type === 'delete') {
              const success = await deleteUser(confirmModal.user._id, confirmModal.scope);
              if (success) setConfirmModal(null);
            } else if (confirmModal.type === 'ban') {
              const success = await banUser(confirmModal.user._id, confirmModal.banned, data?.reason, confirmModal.scope);
              if (success) setConfirmModal(null);
            }
          }}
        />
      )}

      {/* Bulk Action Modal */}
      {bulkActionModal && (
        <BulkActionModal
          type={bulkActionModal.type}
          count={bulkActionModal.scope === 'vip' ? vipSelectedUsers.size : selectedUsers.size}
          styles={styles}
          onClose={() => setBulkActionModal(null)}
          onConfirm={async (data) => {
            const success = await bulkAction(bulkActionModal.type, data, bulkActionModal.scope);
            if (success) setBulkActionModal(null);
          }}
        />
      )}

      {/* User Detail Modal */}
      {userDetailModal && (
        <UserDetailModal
          user={userDetailModal.user}
          scope={userDetailModal.scope}
          styles={styles}
          formatDate={formatDate}
          formatRelativeTime={formatRelativeTime}
          adminUsersPath={adminUsersPath}
          onClose={() => setUserDetailModal(null)}
          onRefresh={() => viewUserDetail(userDetailModal.user._id, userDetailModal.scope)}
        />
      )}

      {/* Name Approval Modal */}
      {nameApprovalModal && (
        <NameApprovalModal
          user={nameApprovalModal.user}
          action={nameApprovalModal.action}
          styles={styles}
          onClose={() => setNameApprovalModal(null)}
          onConfirm={async (reason) => {
            if (nameApprovalModal.action === 'approve') {
              const success = await approveName(nameApprovalModal.user._id, nameApprovalModal.scope);
              if (success) setNameApprovalModal(null);
            } else {
              const success = await rejectName(nameApprovalModal.user._id, reason, nameApprovalModal.scope);
              if (success) setNameApprovalModal(null);
            }
          }}
        />
      )}
    </div>
  );
}

// Sub-components for modals
function EditUserModal({ user, styles, onClose, onSave }) {
  const [form, setForm] = useState({
    username: user.username || '',
    email: user.email || '',
    points: user.points || 0,
    isPremium: user.isPremium || false,
    adminNotes: user.adminNotes || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>Edit User</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={styles.modalBody}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={styles.label}>Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                placeholder="username"
                style={styles.input}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={styles.label}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@example.com"
                style={styles.input}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={styles.label}>Points</label>
              <input
                type="number"
                value={form.points}
                onChange={(e) => setForm({ ...form, points: parseInt(e.target.value) || 0 })}
                min="0"
                style={styles.input}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isPremium}
                  onChange={(e) => setForm({ ...form, isPremium: e.target.checked })}
                  style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
                />
                Premium User
              </label>
            </div>
            <div>
              <label style={styles.label}>Admin Notes</label>
              <textarea
                value={form.adminNotes}
                onChange={(e) => setForm({ ...form, adminNotes: e.target.value })}
                placeholder="Internal notes..."
                rows={3}
                style={{ ...styles.input, resize: 'vertical' }}
              />
            </div>
          </div>
          <div style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={{ ...styles.button, ...styles.buttonPrimary }}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function PointsModal({ user, styles, onClose, onSave }) {
  const [amount, setAmount] = useState(100);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(amount, reason);
    setSaving(false);
  };

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>Adjust Points</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={styles.modalBody}>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Current points: <strong style={{ color: '#cfb53b' }}>{user.points || 0}</strong>
            </p>
            <div style={{ marginBottom: '1rem' }}>
              <label style={styles.label}>Points to Add/Remove</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                placeholder="100"
                style={styles.input}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                Use negative numbers to remove points
              </p>
            </div>
            <div>
              <label style={styles.label}>Reason (optional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Bonus, adjustment, etc."
                style={styles.input}
              />
            </div>
          </div>
          <div style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={{ ...styles.button, ...styles.buttonPrimary }}>
              {saving ? 'Saving...' : amount >= 0 ? `Add ${amount} Points` : `Remove ${Math.abs(amount)} Points`}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function UsernameModal({ user, styles, onClose, onSave }) {
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    setSaving(true);
    await onSave(username);
    setSaving(false);
  };

  const isValid = /^[a-z0-9_]{3,20}$/.test(username);

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>Assign Username</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={styles.modalBody}>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Assigning username to user with email: <strong>{user.email || 'No email'}</strong>
            </p>
            <div>
              <label style={styles.label}>Username</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>@</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="username"
                  maxLength={20}
                  style={{ ...styles.input, flex: 1 }}
                  autoFocus
                />
              </div>
              <p style={{ fontSize: '0.8rem', color: isValid ? '#22c55e' : 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                {username ? (isValid ? 'Valid username' : '3-20 chars: lowercase letters, numbers, underscores') : '3-20 chars: lowercase letters, numbers, underscores'}
              </p>
            </div>
          </div>
          <div style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
              Cancel
            </button>
            <button type="submit" disabled={saving || !isValid} style={{ ...styles.button, ...styles.buttonPrimary, opacity: isValid ? 1 : 0.5 }}>
              {saving ? 'Assigning...' : 'Assign Username'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ConfirmModal({ type, user, banned, styles, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    setConfirming(true);
    await onConfirm(type === 'ban' ? { reason } : undefined);
    setConfirming(false);
  };

  const config = {
    delete: {
      title: 'Delete User',
      message: `Are you sure you want to delete ${user.username ? `@${user.username}` : user.email || 'this user'}? This action cannot be undone.`,
      buttonText: 'Delete User',
      buttonStyle: styles.buttonDanger
    },
    ban: {
      title: banned ? 'Ban User' : 'Unban User',
      message: banned 
        ? `Are you sure you want to ban ${user.username ? `@${user.username}` : user.email || 'this user'}?`
        : `Are you sure you want to unban ${user.username ? `@${user.username}` : user.email || 'this user'}?`,
      buttonText: banned ? 'Ban User' : 'Unban User',
      buttonStyle: banned ? styles.buttonDanger : styles.buttonPrimary
    }
  };

  const { title, message, buttonText, buttonStyle } = config[type];

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <div style={styles.modalBody}>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{message}</p>
          {type === 'ban' && banned && (
            <div>
              <label style={styles.label}>Reason (optional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for ban..."
                style={styles.input}
              />
            </div>
          )}
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={confirming} style={{ ...styles.button, ...buttonStyle }}>
            {confirming ? 'Processing...' : buttonText}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function BulkActionModal({ type, count, styles, onClose, onConfirm }) {
  const [points, setPoints] = useState(100);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    setConfirming(true);
    await onConfirm(type === 'add_points' ? { points } : { reason });
    setConfirming(false);
  };

  const config = {
    add_points: {
      title: 'Add Points to Selected Users',
      buttonText: 'Add Points',
      buttonStyle: styles.buttonPrimary
    },
    ban: {
      title: `Ban ${count} Users`,
      buttonText: 'Ban Users',
      buttonStyle: styles.buttonDanger
    },
    delete: {
      title: `Delete ${count} Users`,
      buttonText: 'Delete Users',
      buttonStyle: styles.buttonDanger
    }
  };

  const { title, buttonText, buttonStyle } = config[type];

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <div style={styles.modalBody}>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            This action will affect <strong>{count}</strong> user{count !== 1 ? 's' : ''}.
          </p>
          {type === 'add_points' && (
            <div>
              <label style={styles.label}>Points to Add</label>
              <input
                type="number"
                value={points}
                onChange={(e) => setPoints(parseInt(e.target.value) || 0)}
                style={styles.input}
              />
            </div>
          )}
          {type === 'ban' && (
            <div>
              <label style={styles.label}>Reason (optional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for ban..."
                style={styles.input}
              />
            </div>
          )}
          {type === 'delete' && (
            <p style={{ color: '#ef4444' }}>
              <AlertTriangle size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
              This action cannot be undone.
            </p>
          )}
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={confirming} style={{ ...styles.button, ...buttonStyle }}>
            {confirming ? 'Processing...' : buttonText}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function UserDetailModal({ user, scope, styles, formatDate, formatRelativeTime, adminUsersPath, onClose, onRefresh }) {
  const [actionLoading, setActionLoading] = useState(null);
  const [actionResult, setActionResult] = useState(null);
  const diag = user.premiumDiagnostics;

  const handleGrantPremium = async () => {
    if (!window.confirm('Grant 30 days of premium to this user?')) return;
    setActionLoading('grant');
    setActionResult(null);
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${user._id}/grant-premium`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setActionResult({ type: 'success', message: data.message });
      onRefresh();
    } catch (err) {
      setActionResult({ type: 'error', message: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetClaim = async () => {
    if (!window.confirm('Reset this user\'s premium claim? Their subscription will be reverted to basic.')) return;
    setActionLoading('reset');
    setActionResult(null);
    try {
      const res = await fetch(`${API.URL}${adminUsersPath(scope)}/${user._id}/reset-premium-claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setActionResult({ type: 'success', message: data.message });
      onRefresh();
    } catch (err) {
      setActionResult({ type: 'error', message: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const diagField = (label, value, color) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{label}</span>
      <span style={{ fontSize: '0.8rem', fontWeight: 500, color: color || 'var(--color-text)' }}>{value}</span>
    </div>
  );

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{ ...styles.modalContent, maxWidth: '650px', maxHeight: '85vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>User Details</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <div style={styles.modalBody}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Username</div>
              <div style={{ fontWeight: 500 }}>{user.username ? `@${user.username}` : '-'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Email</div>
              <div style={{ fontWeight: 500 }}>{user.email || '-'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Points</div>
              <div style={{ fontWeight: 500, color: '#cfb53b' }}>{user.points || 0}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Referral Count</div>
              <div style={{ fontWeight: 500 }}>{user.referralCount || 0}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Joined</div>
              <div style={{ fontWeight: 500 }}>{formatDate(user.createdAt)}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Referred By</div>
              <div style={{ fontWeight: 500 }}>{user.referredBy?.username ? `@${user.referredBy.username}` : '-'}</div>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>Status</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {user.isPremium && <span style={{ ...styles.badge, background: 'rgba(207,181,59,0.2)', color: '#cfb53b' }}>Premium</span>}
              {user.isBanned && <span style={{ ...styles.badge, background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}>Banned</span>}
              {user.appleUserId && <span style={{ ...styles.badge, background: 'var(--color-surface-strong)', color: 'var(--color-text)' }}>Apple ID</span>}
              {user.googleUserId && <span style={{ ...styles.badge, background: 'var(--color-surface-strong)', color: 'var(--color-text)' }}>Google ID</span>}
              {user.logtoId && <span style={{ ...styles.badge, background: 'var(--color-surface-strong)', color: 'var(--color-text)' }}>Logto</span>}
            </div>
          </div>

          {/* Premium & Subscription Diagnostics */}
          {diag && (
            <div style={{ marginBottom: '1rem', border: '1px solid var(--color-border)', borderRadius: '10px', overflow: 'hidden' }}>
              <div style={{ padding: '0.6rem 0.75rem', background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Crown size={14} color="#cfb53b" />
                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Premium & Subscription</span>
              </div>
              <div style={{ padding: '0.5rem 0.75rem' }}>
                {diagField('User ID Linked', diag.hasUserId ? 'Yes' : 'No', diag.hasUserId ? '#22c55e' : '#ef4444')}
                {diag.hasUserId && diagField('User Record Exists', diag.userExists ? 'Yes' : 'Missing', diag.userExists ? '#22c55e' : '#ef4444')}
                {diag.emailMismatch && diagField('Email Mismatch', `Entry: ${diag.entryEmail} / User: ${diag.userEmail}`, '#ef4444')}
                {diagField('Premium Claimed', diag.hasPremiumClaim ? 'Yes' : 'No', diag.hasPremiumClaim ? '#cfb53b' : 'var(--color-text-muted)')}
                {diag.hasPremiumClaim && (
                  <>
                    {diagField('Claim Status', diag.premiumClaimStatus, diag.premiumClaimStatus === 'active' ? '#22c55e' : '#ef4444')}
                    {diagField('Claimed At', formatDate(diag.premiumClaimDate))}
                    {diagField('Claim Expires', formatDate(diag.premiumClaimExpiry))}
                  </>
                )}
                {diag.subscriptionTier && (
                  <>
                    {diagField('Subscription Tier', diag.subscriptionTier, diag.subscriptionTier === 'premium' ? '#cfb53b' : 'var(--color-text-muted)')}
                    {diagField('Subscription Status', diag.subscriptionStatus, diag.subscriptionStatus === 'active' ? '#22c55e' : '#ef4444')}
                    {diagField('Source', diag.subscriptionSource)}
                    {diag.subscriptionExpiresAt && diagField('Expires', `${formatDate(diag.subscriptionExpiresAt)} (${diag.subscriptionDaysRemaining}d left)`,
                      diag.subscriptionDaysRemaining > 0 ? '#22c55e' : '#ef4444')}
                  </>
                )}
                {diagField('Can Claim Premium', diag.canClaimPremium ? 'Yes' : 'No', diag.canClaimPremium ? '#22c55e' : 'var(--color-text-muted)')}

                {/* Issues */}
                {diag.issues?.length > 0 && (
                  <div style={{ marginTop: '0.5rem' }}>
                    {diag.issues.map((issue, i) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: '0.4rem',
                        padding: '0.3rem 0.5rem', marginBottom: '0.25rem',
                        background: issue.includes('mismatch') || issue.includes('not exist') || issue.includes('not linked')
                          ? 'rgba(239,68,68,0.1)' : 'rgba(251,191,36,0.1)',
                        borderRadius: '6px', fontSize: '0.78rem',
                        color: issue.includes('mismatch') || issue.includes('not exist') || issue.includes('not linked')
                          ? '#ef4444' : '#fbbf24'
                      }}>
                        <AlertTriangle size={12} />
                        {issue}
                      </div>
                    ))}
                  </div>
                )}

                {/* Admin Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}>
                  <button
                    onClick={handleGrantPremium}
                    disabled={!!actionLoading}
                    style={{
                      ...styles.button,
                      background: '#cfb53b', color: '#000',
                      flex: 1, fontSize: '0.8rem', padding: '0.5rem',
                      opacity: actionLoading ? 0.6 : 1
                    }}
                  >
                    {actionLoading === 'grant' ? 'Granting...' : 'Grant Premium (30d)'}
                  </button>
                  {diag.hasPremiumClaim && (
                    <button
                      onClick={handleResetClaim}
                      disabled={!!actionLoading}
                      style={{
                        ...styles.button,
                        background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)',
                        flex: 1, fontSize: '0.8rem', padding: '0.5rem',
                        opacity: actionLoading ? 0.6 : 1
                      }}
                    >
                      {actionLoading === 'reset' ? 'Resetting...' : 'Reset Claim'}
                    </button>
                  )}
                </div>

                {actionResult && (
                  <div style={{
                    marginTop: '0.5rem', padding: '0.4rem 0.6rem', borderRadius: '6px',
                    fontSize: '0.78rem', fontWeight: 500,
                    background: actionResult.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                    color: actionResult.type === 'success' ? '#22c55e' : '#ef4444'
                  }}>
                    {actionResult.message}
                  </div>
                )}
              </div>
            </div>
          )}

          {user.adminNotes && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>Admin Notes</div>
              <div style={{ padding: '0.75rem', background: 'var(--color-surface)', borderRadius: '8px', fontSize: '0.9rem' }}>
                {user.adminNotes}
              </div>
            </div>
          )}

          {user.referrals?.length > 0 && (
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>Referrals ({user.referrals.length})</div>
              <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                {user.referrals.map((ref) => (
                  <div key={ref._id} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--color-border)'
                  }}>
                    <span>{ref.username ? `@${ref.username}` : ref.email || 'Anonymous'}</span>
                    <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>{formatRelativeTime(ref.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function NameApprovalModal({ user, action, styles, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleConfirm = async () => {
    setProcessing(true);
    await onConfirm(reason);
    setProcessing(false);
  };

  const isApprove = action === 'approve';

  return (
    <div style={styles.modal} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={{ fontWeight: 600, fontSize: '1.2rem' }}>
            {isApprove ? 'Approve Username' : 'Reject Username Request'}
          </h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>
        <div style={styles.modalBody}>
          {isApprove ? (
            <>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                Approve the username request for:
              </p>
              <div style={{ 
                background: 'rgba(34,197,94,0.1)', 
                border: '1px solid rgba(34,197,94,0.3)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                  User: {user.email || 'No email'}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#22c55e' }}>
                  @{user.requestedUsername}
                </div>
              </div>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                This will set their username and allow them to start using their referral link.
              </p>
            </>
          ) : (
            <>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                Reject the username request:
              </p>
              <div style={{ 
                background: 'rgba(239,68,68,0.1)', 
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                  User: {user.email || 'No email'}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#ef4444', textDecoration: 'line-through' }}>
                  @{user.requestedUsername}
                </div>
              </div>
              <div>
                <label style={styles.label}>Rejection Reason (optional)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Inappropriate content, trademark issue..."
                  style={styles.input}
                />
              </div>
            </>
          )}
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={{ ...styles.button, ...styles.buttonSecondary }}>
            Cancel
          </button>
          <button 
            onClick={handleConfirm} 
            disabled={processing} 
            style={{ 
              ...styles.button, 
              ...(isApprove ? styles.buttonPrimary : styles.buttonDanger)
            }}
          >
            {processing ? 'Processing...' : (isApprove ? 'Approve Username' : 'Reject Request')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
