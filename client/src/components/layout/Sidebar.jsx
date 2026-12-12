import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useSocket } from '../../context/SocketContext';
import { RoleBadge } from '../common/Badge';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/team', label: 'Team & Invites', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings/workspace', label: 'Workspace Settings', icon: Settings },
];

export const Sidebar = ({ mobileOpen, onClose }) => {
  const { activeWorkspace, activeRole } = useWorkspace();
  const { connected, onlineUsers } = useSocket();

  const content = (
    <div className="flex h-full flex-col bg-[#151D30] border-r border-[#1F2A44] w-64">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#1F2A44]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/25">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">CloudOps</span>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Incident Platform
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-[#1E293B] hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-md shadow-[#2563EB]/20'
                    : 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#1F2A44] p-4 space-y-3">
        {activeWorkspace && (
          <div className="rounded-lg bg-[#111827] border border-[#1F2A44] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-slate-200">
                {activeWorkspace.name}
              </span>
              {activeRole && <RoleBadge role={activeRole} />}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              <span>
                {connected
                  ? `${Math.max(1, onlineUsers.length)} online now`
                  : 'Connecting live feed...'}
              </span>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 px-1 text-[11px] text-slate-500">
          <Activity className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>Multi-Tenant RBAC Active</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={onClose} />
          <div className="relative z-10">{content}</div>
        </div>
      )}
    </>
  );
};
