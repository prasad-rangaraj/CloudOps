import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

const DEMO_ACCOUNTS = [
  { label: 'Sanjay (Owner)', email: 'sanjay@cloudops.dev', password: 'Password123!' },
  { label: 'Arun (Admin)', email: 'arun@cloudops.dev', password: 'Password123!' },
  { label: 'Prasad (Engineer)', email: 'prasad@cloudops.dev', password: 'Password123!' },
  { label: 'Meera (Viewer)', email: 'meera@cloudops.dev', password: 'Password123!' },
];

export const LoginPage = () => {
  const { login, isAuthenticated, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [showForgotNote, setShowForgotNote] = useState(false);

  const from = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/dashboard';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values);
      toast.success('Welcome back to CloudOps');
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Login failed');
    }
  };

  const fillDemo = (account) => {
    setValue('email', account.email);
    setValue('password', account.password);
  };

  return (
    <div className="min-h-screen cloud-page flex flex-col justify-center px-4 py-12 relative">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center mb-6">
          <BrandLogo variant="full" />
        </div>

        <div className="cloud-card p-6 sm:p-8">
          <h2 className="text-xl font-semibold cloud-text">Sign in to your account</h2>
          <p className="mt-1 text-xs cloud-text-muted">
            Access your team workspaces, incidents, and live activity feed.
          </p>

          {serverError && (
            <div className="mt-4 rounded-xl border border-[#EE3170]/40 bg-[#EE3170]/10 px-3.5 py-2.5 text-xs text-[#EE3170]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type="email"
                  placeholder="you@company.com"
                  className="cloud-input pl-10"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-[#EE3170]">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium cloud-text-muted">Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgotNote((prev) => !prev)}
                  className="text-[11px] text-[#0A66FF] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="cloud-input pl-10 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 cloud-text-subtle hover:opacity-80"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#EE3170]">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="cloud-btn-primary w-full py-2.5">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>

            {showForgotNote && (
              <div className="rounded-xl border border-[#0A66FF]/30 bg-[#0A66FF]/10 p-3 text-[11px] text-[#0A66FF]">
                Email-based password reset is disabled in local demo mode. Signed-in users can
                update passwords in <strong>Profile &amp; Security</strong>, or use the demo
                accounts below.
              </div>
            )}
          </form>

          <div className="mt-6 border-t cloud-border pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider cloud-text-muted mb-2">
              Quick Demo Credentials (Seeded)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className="rounded-xl cloud-surface px-2.5 py-2 text-left text-[11px] hover:border-[#0A66FF] transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs cloud-text-muted">
            Don&apos;t have an account?{' '}
            <Link to="/register" state={location.state} className="font-medium text-[#0A66FF] hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
