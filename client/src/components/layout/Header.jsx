import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Plus, Search, Settings, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar } from '../common/Avatar';
import { RoleBadge } from '../common/Badge';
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
    <header className="sticky top-0 z-30 border-b border-black/[0.07] dark:border-white/[0.06] bg-[#F5F5F7]/90 dark:bg-[#0E0F12]/90 backdrop-blur-xl transition-colors">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-8">
        {/* Left: Brand + Workspace Pill */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F7] dark:bg-[#1B1C21] text-zinc-700 dark:text-zinc-300"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-left shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-[#0E0F12] shadow-sm">
              <ShieldCheck className="h-4 w-4 stroke-[2.4]" />
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
              CloudOps
            </span>
          </button>

          <div className="hidden sm:block">
            <WorkspaceSwitcher />
          </div>
        </div>

        {/* Center: Floating Apple Pill Navigation */}
        <nav className="hidden lg:flex items-center rounded-full border border-black/[0.07] dark:border-white/[0.08] bg-[#E8E8ED] dark:bg-[#17181C] p-1 shadow-inner">
          {NAV_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-[#2C2E36] dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Live dot, Search, Theme, New Incident, Bell, Avatar */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-black/[0.07] dark:border-white/[0.07] bg-white dark:bg-[#17181C] px-2.5 py-1 text-[11px] text-zinc-500 dark:text-zinc-400">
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
                className="w-40 sm:w-52 rounded-full border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#1B1C21] px-3.5 py-1.5 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:border-[#0A66FF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5E5EA] dark:bg-[#1B1C21] text-zinc-600 dark:text-zinc-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F7] dark:bg-[#1B1C21] text-zinc-700 dark:text-zinc-300 hover:bg-[#E5E5EA] dark:hover:bg-[#25272E] transition"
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
              className="flex items-center rounded-full p-0.5 ring-1 ring-black/[0.12] dark:ring-white/[0.12] hover:ring-[#0A66FF] transition"
              aria-label="User menu"
            >
              <Avatar name={user?.name} src={user?.avatar} size="md" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#17181C]/95 backdrop-blur-xl shadow-2xl z-40 overflow-hidden">
                <div className="border-b border-black/[0.07] dark:border-white/[0.07] px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                      {user?.name}
                    </p>
                    {activeRole && <RoleBadge role={activeRole} />}
                  </div>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {user?.email}
                  </p>
                </div>
                <div className="p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings/profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                  >
                    <User className="h-4 w-4 text-zinc-400" />
                    Profile & Security
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings/workspace');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                  >
                    <Settings className="h-4 w-4 text-zinc-400" />
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#D91B5C] dark:text-[#FF5C93] hover:bg-[#EE3170]/10"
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
