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
        className="flex items-center gap-2 rounded-full border border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F7] dark:bg-[#1B1C21] px-3.5 py-1.5 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 hover:bg-[#E5E5EA] dark:hover:bg-[#25272E] transition max-w-[210px]"
      >
        <Building2 className="h-3.5 w-3.5 text-[#0A66FF] shrink-0" />
        <span className="truncate font-medium">{activeWorkspace.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#17181C]/95 backdrop-blur-xl shadow-2xl z-40 overflow-hidden">
          <div className="border-b border-black/[0.07] dark:border-white/[0.07] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition ${
                    isActive ? 'bg-[#0A66FF]/10' : ''
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                      {ws.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {ws.memberCount || 1} members
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <RoleBadge role={ws.role} />
                    {isActive && <Check className="h-4 w-4 text-[#0A66FF]" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="border-t border-black/[0.07] dark:border-white/[0.07] p-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/onboarding');
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#0A66FF] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition"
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
