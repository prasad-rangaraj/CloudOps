import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Save,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { authService } from '../../services/authService';
import { Avatar } from '../../components/common/Avatar';
import { RoleBadge } from '../../components/common/Badge';
import { SettingsNav } from '../../components/settings/SettingsNav';
import { formatDateOnly } from '../../utils/formatters';

export const ProfileSettingsPage = () => {
  const { user, updateCurrentUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { workspaces, selectWorkspace } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const profileMutation = useMutation({
    mutationFn: authService.updateProfile,
    onSuccess: (updatedUser) => {
      updateCurrentUser(updatedUser);
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const passwordMutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password changed successfully');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleProfileSave = (e) => {
    e.preventDefault();
    profileMutation.mutate({
      name: name.trim(),
      jobTitle: jobTitle.trim(),
      avatar: avatar.trim() || null,
    });
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold cloud-text tracking-tight">
            Profile &amp; Security
          </h1>
          <p className="text-xs cloud-text-muted mt-0.5">
            Manage your personal details, password, appearance, and workspace memberships
          </p>
        </div>
        <SettingsNav />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Personal Info + Password */}
        <div className="lg:col-span-7 space-y-5">
          <form onSubmit={handleProfileSave} className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-base font-medium cloud-text">
              <User className="h-4 w-4 text-[#0A66FF]" />
              Personal Information
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="cloud-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Job Title
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Senior SRE"
                  className="cloud-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="cloud-input opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Avatar Image URL <span className="cloud-text-subtle">(optional)</span>
                </label>
                <input
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="cloud-input"
                />
              </div>
            </div>

            <div className="flex justify-end border-t cloud-border pt-4">
              <button
                type="submit"
                disabled={profileMutation.isPending}
                className="cloud-btn-primary"
              >
                <Save className="h-4 w-4" />
                {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          <form onSubmit={handlePasswordChange} className="cloud-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-medium cloud-text">
                <KeyRound className="h-4 w-4 text-emerald-500" />
                Password &amp; Security
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs cloud-text-muted hover:opacity-80"
              >
                {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPasswords ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Current Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="cloud-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="cloud-input"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end border-t cloud-border pt-4">
              <button
                type="submit"
                disabled={passwordMutation.isPending}
                className="cloud-btn-secondary"
              >
                {passwordMutation.isPending ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* Right 5 Cols: Identity Card, Theme Selector & Workspaces */}
        <div className="lg:col-span-5 space-y-5">
          {/* Identity Preview */}
          <div className="cloud-card p-6 flex items-center gap-4">
            <Avatar name={name || user?.name} src={avatar || user?.avatar} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold cloud-text">{name || user?.name}</p>
              <p className="truncate text-xs cloud-text-muted">
                {jobTitle || user?.jobTitle || 'Team Member'}
              </p>
              <p className="truncate text-[11px] cloud-text-subtle mt-1">
                {user?.email} · Joined {formatDateOnly(user?.createdAt)}
              </p>
            </div>
          </div>

          {/* Appearance Selector */}
          <div className="cloud-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold cloud-text">
              <Palette className="h-4 w-4 text-[#0A66FF]" />
              Appearance
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                style={
                  theme === 'light'
                    ? { border: '2px solid #0A66FF' }
                    : { border: '1px solid var(--apple-border)' }
                }
                className="rounded-2xl cloud-surface p-3.5 text-left transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <Sun className="h-4 w-4 text-amber-500" />
                  {theme === 'light' && (
                    <span className="h-2 w-2 rounded-full bg-[#0A66FF]" />
                  )}
                </div>
                <p className="text-xs font-semibold cloud-text">Apple Light</p>
                <p className="text-[11px] cloud-text-muted">Clean alabaster</p>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                style={
                  theme === 'dark'
                    ? { border: '2px solid #0A66FF' }
                    : { border: '1px solid var(--apple-border)' }
                }
                className="rounded-2xl cloud-surface p-3.5 text-left transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <Moon className="h-4 w-4 text-[#0A66FF]" />
                  {theme === 'dark' && (
                    <span className="h-2 w-2 rounded-full bg-[#0A66FF]" />
                  )}
                </div>
                <p className="text-xs font-semibold cloud-text">Apple Dark</p>
                <p className="text-[11px] cloud-text-muted">Obsidian bento</p>
              </button>
            </div>
          </div>

          {/* My Workspaces */}
          <div className="cloud-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold cloud-text">
                <Building2 className="h-4 w-4 text-[#EE3170]" />
                Your Workspaces ({workspaces.length})
              </div>
              <button
                type="button"
                onClick={() => navigate('/onboarding')}
                className="text-xs text-[#0A66FF] hover:underline"
              >
                + Join / Create
              </button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto">
              {workspaces.map((ws) => (
                <div
                  key={ws._id}
                  onClick={() => {
                    selectWorkspace(ws._id);
                    navigate('/dashboard');
                  }}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl cloud-surface px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold cloud-text">{ws.name}</p>
                    <p className="text-[11px] cloud-text-muted">{ws.memberCount || 1} members</p>
                  </div>
                  <RoleBadge role={ws.role} />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t cloud-border">
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="cloud-btn-secondary w-full text-xs text-[#EE3170]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out of CloudOps
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
