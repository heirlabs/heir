import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Key, Bell, BarChart3, CreditCard, FileText, 
  HelpCircle, Menu, X, LogOut, UserCircle, ChevronDown 
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../ThemeToggle';
import '../../styles/developer-portal.css';

/**
 * DeveloperLayout - Main layout wrapper for developer portal
 * Includes sidebar navigation and header
 */
export default function DeveloperLayout() {
  const MotionDiv = motion.div;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', path: '/developers/dashboard', icon: Home },
    { name: 'API Keys', path: '/developers/keys', icon: Key },
    { name: 'Webhooks', path: '/developers/webhooks', icon: Bell },
    { name: 'Usage', path: '/developers/usage', icon: BarChart3 },
    { name: 'Billing', path: '/developers/billing', icon: CreditCard },
  ];

  const resourceItems = [
    { name: 'API Docs', path: 'https://docs.heir.es', icon: FileText, external: true },
    { name: 'Support', path: 'https://t.me/heir_es', icon: HelpCircle, external: true },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="dev-portal">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <MotionDiv
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`dev-sidebar ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Logo */}
        <div className="dev-sidebar-logo">
          <Link to="/developers/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">H</span>
            </div>
            <h1 className="text-lg">Developer Portal</h1>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="dev-sidebar-nav">
          <div className="dev-sidebar-section">
            <p className="dev-sidebar-section-title">Main</p>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `dev-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon size={20} />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>

          <div className="dev-sidebar-section">
            <p className="dev-sidebar-section-title">Resources</p>
            {resourceItems.map((item) => (
              item.external ? (
                <a
                  key={item.path}
                  href={item.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dev-nav-item"
                >
                  <item.icon size={20} />
                  <span>{item.name}</span>
                </a>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `dev-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon size={20} />
                  <span>{item.name}</span>
                </NavLink>
              )
            ))}
          </div>
        </nav>

        {/* User section at bottom */}
        <div className="p-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-medium">
                {user?.profile?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text)' }}>
                {user?.profile?.firstName || 'Developer'}
              </p>
              <p className="text-xs truncate" style={{ color: 'var(--dev-text-muted)' }}>{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="dev-main">
        {/* Header */}
        <header className="dev-header">
          {/* Mobile menu button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg dev-header-btn"
          >
            <Menu size={24} />
          </button>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Header actions */}
          <div className="flex items-center gap-4">
            {/* Quick links */}
            <a
              href="https://docs.heir.es"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 text-sm transition-colors"
              style={{ color: 'var(--dev-text-secondary)' }}
            >
              <FileText size={16} />
              API Docs
            </a>

            {/* Theme Toggle */}
            <ThemeToggle compact />

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-2 rounded-lg dev-header-btn transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.profile?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <ChevronDown size={16} style={{ color: 'var(--dev-text-muted)' }} className={`transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <MotionDiv
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 top-full mt-2 w-56 rounded-lg shadow-xl overflow-hidden z-50"
                    style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                  >
                    <div className="p-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <p className="font-medium" style={{ color: 'var(--color-text)' }}>
                        {user?.profile?.firstName} {user?.profile?.lastName}
                      </p>
                      <p className="text-sm truncate" style={{ color: 'var(--dev-text-muted)' }}>{user?.email}</p>
                    </div>

                    <div className="p-1">
                      <Link
                        to="/developers/settings"
                        className="dev-dropdown-item flex items-center gap-2 px-3 py-2 text-sm rounded-md"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <UserCircle size={16} />
                        Account Settings
                      </Link>
                      <Link
                        to="/developers/billing"
                        className="dev-dropdown-item flex items-center gap-2 px-3 py-2 text-sm rounded-md"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <CreditCard size={16} />
                        Billing
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md"
                        style={{ color: 'var(--dev-error)' }}
                      >
                        <LogOut size={16} />
                        Sign Out
                      </button>
                    </div>
                  </MotionDiv>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="dev-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

