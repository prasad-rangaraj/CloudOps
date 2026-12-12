import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Save, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';

export const ProfileSettingsPage = () => {
  const { user, updateCurrentUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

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
    profileMutation.mutate({ name: name.trim(), jobTitle: jobTitle.trim() });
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
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Profile & Security</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Manage your personal account details</p>
      </div>

      <form onSubmit={handleProfileSave} className="cloud-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
          <User className="h-4 w-4 text-[#0A66FF]" />
          Personal Information
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Email</label>
          <input type="email" value={user?.email || ''} disabled className="cloud-input opacity-60" />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="cloud-input"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Job Title</label>
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Senior SRE"
            className="cloud-input"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={profileMutation.isPending} className="cloud-btn-primary">
            <Save className="h-4 w-4" />
            {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="cloud-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
          <KeyRound className="h-4 w-4 text-emerald-400" />
          Change Password
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Current Password
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="cloud-input"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="cloud-input"
            required
          />
        </div>

        <div className="flex justify-end pt-2">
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
  );
};
