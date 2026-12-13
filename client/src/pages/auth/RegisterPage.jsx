import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address is required'),
  jobTitle: z.string().trim().max(80).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const RegisterPage = () => {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const from = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/onboarding';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerUser(values);
      toast.success('Account created! Now create or join a workspace.');
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed');
    }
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
          <h2 className="text-xl font-semibold cloud-text">Create your account</h2>
          <p className="mt-1 text-xs cloud-text-muted">
            Register once, then create a workspace or accept a team invitation.
          </p>

          {serverError && (
            <div className="mt-4 rounded-xl border border-[#EE3170]/40 bg-[#EE3170]/10 px-3.5 py-2.5 text-xs text-[#EE3170]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">Full Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type="text"
                  placeholder="Prasad Rangaraj"
                  className="cloud-input pl-10"
                  {...register('name')}
                />
              </div>
              {errors.name && <p className="mt-1 text-xs text-[#EE3170]">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">Work Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type="email"
                  placeholder="prasad@company.com"
                  className="cloud-input pl-10"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-[#EE3170]">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                Job Title <span className="cloud-text-subtle">(optional)</span>
              </label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type="text"
                  placeholder="Cloud Operations Engineer"
                  className="cloud-input pl-10"
                  {...register('jobTitle')}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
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
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs cloud-text-muted">
            Already have an account?{' '}
            <Link to="/login" state={location.state} className="font-medium text-[#0A66FF] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
