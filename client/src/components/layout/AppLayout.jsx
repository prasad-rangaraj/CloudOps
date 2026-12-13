import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { X } from 'lucide-react';
import { CreateIncidentModal } from '../incidents/CreateIncidentModal';
import { BrandLogo } from '../common/BrandLogo';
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
    <div className="min-h-screen cloud-page flex flex-col">
      <Header
        onOpenMobileNav={() => setMobileOpen(true)}
        onOpenCreateIncident={() => setCreateOpen(true)}
      />

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div
            style={{ backgroundColor: 'var(--apple-card)', borderRight: '1px solid var(--apple-border)' }}
            className="relative z-10 w-72 p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <BrandLogo variant="compact" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="cloud-icon-btn h-8 w-8"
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
                  style={({ isActive }) =>
                    isActive
                      ? { backgroundColor: '#0A66FF', color: '#ffffff' }
                      : { color: 'var(--apple-text)' }
                  }
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-medium transition"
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
