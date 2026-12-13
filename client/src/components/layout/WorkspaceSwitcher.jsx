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
        className="flex items-center gap-2 rounded-full cloud-surface px-3.5 py-1.5 text-xs sm:text-sm max-w-[210px]"
      >
        {activeWorkspace.logo ? (
          <img
            src={activeWorkspace.logo}
            alt={activeWorkspace.name}
            className="h-4 w-4 rounded object-cover shrink-0"
          />
        ) : (
          <Building2 className="h-3.5 w-3.5 text-[#0A66FF] shrink-0" />
        )}
        <span className="truncate font-medium">{activeWorkspace.name}</span>
        <ChevronDown className="h-3.5 w-3.5 cloud-text-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-72 rounded-2xl cloud-popover backdrop-blur-xl z-40 overflow-hidden">
          <div className="border-b cloud-border px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider cloud-text-muted">
            Workspaces ({workspaces.length})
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
                  style={isActive ? { backgroundColor: 'rgba(10, 102, 255, 0.1)' } : undefined}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:opacity-85 transition"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-medium cloud-text">{ws.name}</p>
                    <p className="text-[11px] cloud-text-muted">{ws.memberCount || 1} members</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <RoleBadge role={ws.role} />
                    {isActive && <Check className="h-4 w-4 text-[#0A66FF]" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="border-t cloud-border p-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/onboarding');
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#0A66FF] hover:opacity-80 transition"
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
