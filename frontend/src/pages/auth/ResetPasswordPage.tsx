import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/services/api';
import { resetPasswordRequest } from '@/services/authService';

const schema = z.object({
  token: z.string().trim().min(20, 'Enter a valid reset token'),
  newPassword: z
    .string()
    .min(10, 'Minimum 10 characters')
    .regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[a-z]/, 'Include a lowercase letter')
    .regex(/\d/, 'Include a number')
    .regex(/[^A-Za-z0-9]/, 'Include a special character'),
});

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { token: params.get('token') ?? '', newPassword: '' },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setServerError(null);
    try {
      await resetPasswordRequest(values.token, values.newPassword);
      navigate('/login', { replace: true });
    } catch (error) {
      setServerError(extractApiError(error).message);
    }
  };

  return (
    <main data-theme="student" className="flex min-h-screen items-center justify-center se-bg-ambient px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="m-0 font-display text-2xl font-bold text-ink">Reset password</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Choose a strong new password. Active sessions will be revoked.</p>
        </div>
        <GlassPanel className="bg-surface/95">
          {serverError && (
            <div role="alert" className="mb-4 rounded-control border border-status-danger/35 bg-status-danger/10 p-3 text-xs text-status-danger">
              {serverError}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField label="Reset token" htmlFor="reset-token" required error={errors.token?.message}>
              <Input id="reset-token" leftIcon={<KeyRound className="h-4 w-4" />} hasError={Boolean(errors.token)} {...register('token')} />
            </FormField>
            <FormField label="New password" htmlFor="reset-password" required error={errors.newPassword?.message}>
              <Input id="reset-password" type="password" leftIcon={<Lock className="h-4 w-4" />} hasError={Boolean(errors.newPassword)} {...register('newPassword')} />
            </FormField>
            <Button type="submit" fullWidth isLoading={isSubmitting}>
              Update password
            </Button>
          </form>
          <p className="mt-4 mb-0 text-center text-xs">
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </GlassPanel>
      </div>
    </main>
  );
}
