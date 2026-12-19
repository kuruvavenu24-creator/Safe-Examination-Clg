import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/services/api';
import { registerRequest } from '@/services/authService';

const registerFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(120),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(10, 'Minimum 10 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/\d/, 'Include a number')
      .regex(/[^A-Za-z0-9]/, 'Include a special character'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerFormSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerFormSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      await registerRequest({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      navigate('/login', { replace: true });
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
        <div className="mb-6 text-center">
          <h1 className="m-0 font-display text-2xl font-bold text-ink">Student Registration</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Self-registered accounts are created with Student permissions only.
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
            <FormField label="Full name" htmlFor="reg-name" required error={errors.fullName?.message}>
              <Input id="reg-name" leftIcon={<User className="h-4 w-4" />} hasError={Boolean(errors.fullName)} {...register('fullName')} />
            </FormField>
            <FormField label="Email address" htmlFor="reg-email" required error={errors.email?.message}>
              <Input id="reg-email" type="email" leftIcon={<Mail className="h-4 w-4" />} hasError={Boolean(errors.email)} {...register('email')} />
            </FormField>
            <FormField label="Password" htmlFor="reg-password" required hint="10+ chars with upper, lower, number, and symbol." error={errors.password?.message}>
              <Input id="reg-password" type="password" leftIcon={<Lock className="h-4 w-4" />} hasError={Boolean(errors.password)} {...register('password')} />
            </FormField>
            <FormField label="Confirm password" htmlFor="reg-confirm" required error={errors.confirmPassword?.message}>
              <Input id="reg-confirm" type="password" leftIcon={<Lock className="h-4 w-4" />} hasError={Boolean(errors.confirmPassword)} {...register('confirmPassword')} />
            </FormField>
            <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
              Create student account
            </Button>
          </form>
          <p className="mt-4 mb-0 text-center text-xs text-ink-muted">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </GlassPanel>
      </div>
    </main>
  );
}
