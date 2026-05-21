import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, BarChart3, CreditCard,
  Menu, X, LogOut, ChevronDown, UserCircle, ExternalLink
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../ThemeToggle';
import '../../styles/developer-portal.css';

export default function MorbiLayout({ children }) {
  const MotionDiv = motion.div;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Chat', path: '/morbi', icon: MessageSquare, end: true },
    { name: 'Usage', path: '/morbi/usage', icon: BarChart3 },
    { name: 'Billing', path: '/morbi/billing', icon: CreditCard },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="dev-portal">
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

      <aside className={`dev-sidebar ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="dev-sidebar-logo">
          <Link to="/morbi" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <h1 className="text-lg">Morbi</h1>
          </Link>
        </div>

        <nav className="dev-sidebar-nav">
          <div className="dev-sidebar-section">
            <p className="dev-sidebar-section-title">Morbi H200</p>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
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
            <a
              href="/status-h200"
              className="dev-nav-item"
            >
              <ExternalLink size={20} />
              <span>H200 Status</span>
            </a>
          </div>
        </nav>

        <div className="p-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <span className="text-white font-medium">
                {user?.profile?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text)' }}>
                {user?.profile?.firstName || 'User'}
              </p>
              <p className="text-xs truncate" style={{ color: 'var(--dev-text-muted)' }}>{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="dev-main">
        <header className="dev-header">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg dev-header-btn"
          >
            <Menu size={24} />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <ThemeToggle compact />

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-2 rounded-lg dev-header-btn transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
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
                        to="/morbi/billing"
                        className="dev-dropdown-item flex items-center gap-2 px-3 py-2 text-sm rounded-md"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <CreditCard size={16} />
                        Billing
                      </Link>
                      <Link
                        to="/morbi/usage"
                        className="dev-dropdown-item flex items-center gap-2 px-3 py-2 text-sm rounded-md"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <BarChart3 size={16} />
                        Usage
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

        <div className="dev-content">
          {children}
        </div>
      </main>
    </div>
  );
}
