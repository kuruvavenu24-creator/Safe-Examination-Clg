import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { getHomePathForRoles } from '@/types/auth';
import { extractApiError } from '@/services/api';

const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function CommonLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const result = await login(values.email, values.password);
      if (result.mfaRequired) {
        navigate('/mfa-verify', { replace: true });
        return;
      }
      navigate(getHomePathForRoles(result.user.roles), { replace: true });
    } catch (error) {
      setServerError(extractApiError(error).message);
    }
  };

  return (
    <main
      data-theme="student"
      className="flex min-h-screen items-center justify-center se-bg-ambient px-4 py-10"
    >
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" className="mb-3 flex h-12 w-12 items-center justify-center rounded-card bg-primary text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </Link>
          <h1 className="m-0 font-display text-2xl font-bold text-ink">Sign in to SafeExam</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            One unified portal for students, faculty, administrators, and security personnel.
          </p>
        </div>

        <GlassPanel className="bg-surface/95">
          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-control border border-status-danger/35 bg-status-danger/10 px-3.5 py-2.5 text-xs font-medium text-status-danger"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField
              label="Institutional email"
              htmlFor="login-email"
              required
              error={errors.email?.message}
            >
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@institution.edu"
                leftIcon={<Mail className="h-4 w-4" />}
                hasError={Boolean(errors.email)}
                {...register('email')}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="login-password"
              required
              error={errors.password?.message}
            >
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                leftIcon={<Lock className="h-4 w-4" />}
                hasError={Boolean(errors.password)}
                rightAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="se-focus-ring rounded p-1 text-ink-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('password')}
              />
            </FormField>

            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="font-medium text-primary hover:underline">
                Forgot password?
              </Link>
              <Link to="/register" className="text-ink-muted hover:text-ink">
                Student registration
              </Link>
            </div>

            <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
              Sign in
            </Button>
          </form>
        </GlassPanel>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Role and permission access is verified independently by the SafeExam server.
        </p>
      </div>
    </main>
  );
}
