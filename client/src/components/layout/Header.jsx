import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Plus, Search, Settings, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar } from '../common/Avatar';
import { RoleBadge } from '../common/Badge';
import { BrandLogo } from '../common/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { NotificationDropdown } from './NotificationDropdown';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const NAV_TABS = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/analytics', label: 'Metrics' },
  { to: '/team', label: 'Teams' },
  { to: '/settings/workspace', label: 'Settings' },
];

export const Header = ({ onOpenMobileNav, onOpenCreateIncident }) => {
  const { user, logout } = useAuth();
  const { activeRole } = useWorkspace();
  const { connected, onlineUsers } = useSocket();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    navigate(trimmed ? `/incidents?search=${encodeURIComponent(trimmed)}` : '/incidents');
  };

  return (
    <header className="sticky top-0 z-30 cloud-header backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-8">
        {/* Left: Brand + Workspace Pill */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden cloud-icon-btn h-9 w-9"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-left shrink-0"
          >
            <BrandLogo variant="compact" />
          </button>

          <div className="hidden sm:block">
            <WorkspaceSwitcher />
          </div>
        </div>

        {/* Center: Floating Apple Pill Navigation */}
        <nav
          style={{
            backgroundColor: 'var(--apple-pill-track)',
            border: '1px solid var(--apple-border)',
          }}
          className="hidden lg:flex items-center rounded-full p-1"
        >
          {NAV_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              style={({ isActive }) =>
                isActive
                  ? {
                      backgroundColor: 'var(--apple-pill-active)',
                      color: 'var(--apple-text)',
                    }
                  : { color: 'var(--apple-text-muted)' }
              }
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  isActive ? 'shadow-sm' : 'hover:opacity-80'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Live dot, Search, Theme, New Incident, Bell, Avatar */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:flex items-center gap-1.5 rounded-full cloud-surface px-2.5 py-1 text-[11px] cloud-text-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                connected ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
              }`}
            />
            <span>{connected ? `${Math.max(1, onlineUsers.length)} live` : 'offline'}</span>
          </div>

          {searchOpen ? (
            <form onSubmit={handleGlobalSearch} className="flex items-center gap-1.5">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search INC-0001..."
                className="cloud-input w-40 sm:w-52 rounded-full py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="cloud-icon-btn h-8 w-8"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="cloud-icon-btn h-9 w-9"
              aria-label="Search incidents"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenCreateIncident}
            className="cloud-btn-primary py-1.5 px-3.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Incident</span>
          </button>

          <NotificationDropdown />

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              style={{ border: '2px solid var(--apple-border-strong)' }}
              className="flex items-center rounded-full p-0.5 hover:border-[#0A66FF] transition"
              aria-label="User menu"
            >
              <Avatar name={user?.name} src={user?.avatar} size="md" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl cloud-popover backdrop-blur-xl z-40 overflow-hidden">
                <div className="border-b cloud-border px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold cloud-text">{user?.name}</p>
                    {activeRole && <RoleBadge role={activeRole} />}
                  </div>
                  <p className="truncate text-xs cloud-text-muted mt-0.5">{user?.email}</p>
                </div>
                <div className="p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings/profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium cloud-text hover:bg-black/[0.04] transition"
                  >
                    <User className="h-4 w-4 cloud-text-muted" />
                    Profile & Security
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings/workspace');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium cloud-text hover:bg-black/[0.04] transition"
                  >
                    <Settings className="h-4 w-4 cloud-text-muted" />
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EE3170] hover:bg-[#EE3170]/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
