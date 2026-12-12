import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Check, ChevronDown, Plus } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { RoleBadge } from '../common/Badge';

export const WorkspaceSwitcher = () => {
  const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!activeWorkspace) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-lg border border-[#1F2A44] bg-[#111827] px-3 py-1.5 text-sm text-slate-200 hover:bg-[#1E293B] transition max-w-[240px]"
      >
        <Building2 className="h-4 w-4 text-[#2563EB] shrink-0" />
        <span className="truncate font-medium">{activeWorkspace.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-72 rounded-xl border border-[#1F2A44] bg-[#151D30] shadow-2xl z-40 overflow-hidden">
          <div className="border-b border-[#1F2A44] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Your Workspaces ({workspaces.length})
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {workspaces.map((ws) => {
              const isActive = ws._id === activeWorkspace._id;
              return (
                <button
                  key={ws._id}
                  type="button"
                  onClick={() => {
                    selectWorkspace(ws._id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-[#1E293B] transition ${
                    isActive ? 'bg-[#2563EB]/10' : ''
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-medium text-slate-100">{ws.name}</p>
                    <p className="text-[11px] text-slate-400">{ws.memberCount || 1} members</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <RoleBadge role={ws.role} />
                    {isActive && <Check className="h-4 w-4 text-[#2563EB]" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="border-t border-[#1F2A44] p-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/onboarding');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-blue-400 hover:bg-[#1E293B] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Create or Join Workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
