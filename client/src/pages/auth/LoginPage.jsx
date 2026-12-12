import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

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

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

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
    <div className="min-h-screen bg-[#0B1020] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">CloudOps</h1>
            <p className="text-xs text-slate-400">One platform. Every incident. Complete visibility.</p>
          </div>
        </div>

        <div className="cloud-card p-6 sm:p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-white">Sign in to your account</h2>
          <p className="mt-1 text-xs text-slate-400">
            Access your team workspaces, incidents, and live activity feed.
          </p>

          {serverError && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  placeholder="you@company.com"
                  className="cloud-input pl-9"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgotNote((prev) => !prev)}
                  className="text-[11px] text-blue-400 hover:text-blue-300"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="cloud-input pl-9 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="cloud-btn-primary w-full py-2.5">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>

            {showForgotNote && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-[11px] text-blue-200">
                Email-based password reset is disabled in local demo mode. Signed-in users can
                update passwords in <strong>Profile &amp; Security</strong>, or use the demo
                accounts below.
              </div>
            )}
          </form>

          <div className="mt-6 border-t border-[#1F2A44] pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
              Quick Demo Credentials (Seeded)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className="rounded-lg border border-[#1F2A44] bg-[#111827] px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:border-[#2563EB] hover:text-white transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" state={location.state} className="font-medium text-blue-400 hover:text-blue-300">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
