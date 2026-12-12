import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { CreateIncidentModal } from '../incidents/CreateIncidentModal';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export const AppLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1020] text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          onOpenMobileNav={() => setMobileOpen(true)}
          onOpenCreateIncident={() => setCreateOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet context={{ openCreateIncident: () => setCreateOpen(true) }} />
        </main>
      </div>

      <CreateIncidentModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
