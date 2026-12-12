import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, Plus, Search, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common/Avatar';
import { NotificationDropdown } from './NotificationDropdown';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

export const Header = ({ onOpenMobileNav, onOpenCreateIncident }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate('/incidents');
      return;
    }
    navigate(`/incidents?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#1F2A44] bg-[#0B1020]/95 backdrop-blur px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden rounded-lg border border-[#1F2A44] bg-[#111827] p-2 text-slate-300 hover:bg-[#1E293B]"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <WorkspaceSwitcher />
      </div>

      <form
        onSubmit={handleGlobalSearch}
        className="hidden md:flex flex-1 max-w-md items-center relative"
      >
        <Search className="absolute left-3 h-4 w-4 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search incidents by ID, title, or keyword..."
          className="w-full rounded-lg border border-[#1F2A44] bg-[#111827] pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#2563EB] focus:outline-none"
        />
      </form>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenCreateIncident}
          className="cloud-btn-primary py-1.5 px-3 text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Incident</span>
        </button>

        <NotificationDropdown />

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-[#1F2A44] bg-[#111827] p-1 pr-2.5 hover:bg-[#1E293B] transition"
          >
            <Avatar name={user?.name} src={user?.avatar} size="sm" />
            <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[110px] truncate">
              {user?.name}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#1F2A44] bg-[#151D30] shadow-2xl z-40 overflow-hidden">
              <div className="border-b border-[#1F2A44] px-4 py-3">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="truncate text-xs text-slate-400">{user?.email}</p>
              </div>
              <div className="p-1.5 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings/profile');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#1E293B]"
                >
                  <User className="h-4 w-4 text-slate-400" />
                  Profile & Security
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
