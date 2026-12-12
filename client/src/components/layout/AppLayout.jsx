import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { X } from 'lucide-react';
import { CreateIncidentModal } from '../incidents/CreateIncidentModal';
import { Header } from './Header';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/analytics', label: 'Metrics' },
  { to: '/team', label: 'Teams' },
  { to: '/settings/workspace', label: 'Workspace Settings' },
  { to: '/settings/profile', label: 'Profile & Security' },
];

export const AppLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#0E0F12] text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors">
      <Header
        onOpenMobileNav={() => setMobileOpen(true)}
        onOpenCreateIncident={() => setCreateOpen(true)}
      />

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 bg-white dark:bg-[#17181C] border-r border-black/[0.08] dark:border-white/[0.08] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-zinc-900 dark:text-white">CloudOps</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-full bg-[#F2F2F7] dark:bg-[#22242A] p-1.5 text-zinc-500 dark:text-zinc-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <WorkspaceSwitcher />
            <nav className="space-y-1">
              {MOBILE_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#0A66FF] text-white'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
        <Outlet context={{ openCreateIncident: () => setCreateOpen(true) }} />
      </main>

      <CreateIncidentModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
