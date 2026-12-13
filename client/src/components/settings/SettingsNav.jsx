import { NavLink } from 'react-router-dom';
import { Building2, User } from 'lucide-react';

export const SettingsNav = () => (
  <div
    style={{
      backgroundColor: 'var(--apple-pill-track)',
      border: '1px solid var(--apple-border)',
    }}
    className="inline-flex items-center rounded-full p-1"
  >
    <NavLink
      to="/settings/workspace"
      style={({ isActive }) =>
        isActive
          ? { backgroundColor: 'var(--apple-pill-active)', color: 'var(--apple-text)' }
          : { color: 'var(--apple-text-muted)' }
      }
      className={({ isActive }) =>
        `inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
          isActive ? 'shadow-sm' : 'hover:opacity-80'
        }`
      }
    >
      <Building2 className="h-3.5 w-3.5" />
      Workspace
    </NavLink>

    <NavLink
      to="/settings/profile"
      style={({ isActive }) =>
        isActive
          ? { backgroundColor: 'var(--apple-pill-active)', color: 'var(--apple-text)' }
          : { color: 'var(--apple-text-muted)' }
      }
      className={({ isActive }) =>
        `inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
          isActive ? 'shadow-sm' : 'hover:opacity-80'
        }`
      }
    >
      <User className="h-3.5 w-3.5" />
      Profile &amp; Security
    </NavLink>
  </div>
);

export const AppleSwitch = ({ checked, disabled, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 rounded-2xl cloud-surface px-4 py-3.5">
    <div className="min-w-0">
      <p className="text-xs font-semibold cloud-text">{label}</p>
      <p className="mt-0.5 text-[11px] cloud-text-muted leading-snug">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
        checked ? 'bg-[#0A66FF]' : 'bg-zinc-400/50'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);
