import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { getHomePathForRoles } from '@/types/auth';
import { extractApiError } from '@/services/api';

const schema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code'),
});

export function MfaVerifyPage() {
  const { user, completeMfa } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setServerError(null);
    try {
      await completeMfa(values.code);
      navigate(user ? getHomePathForRoles(user.roles) : '/login', { replace: true });
    } catch (error) {
      setServerError(extractApiError(error).message);
    }
  };

  return (
    <main data-theme="student" className="flex min-h-screen items-center justify-center se-bg-ambient px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-card bg-primary text-white">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="m-0 font-display text-2xl font-bold text-ink">Two-factor verification</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Enter the 6-digit code from your authenticator app.</p>
        </div>
        <GlassPanel className="bg-surface/95">
          {serverError && (
            <div role="alert" className="mb-4 rounded-control border border-status-danger/35 bg-status-danger/10 p-3 text-xs text-status-danger">
              {serverError}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField label="Verification code" htmlFor="mfa-code" required error={errors.code?.message}>
              <Input
                id="mfa-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                className="text-center font-mono text-lg tracking-[0.35em]"
                hasError={Boolean(errors.code)}
                {...register('code')}
              />
            </FormField>
            <Button type="submit" fullWidth isLoading={isSubmitting}>
              Verify and continue
            </Button>
          </form>
        </GlassPanel>
      </div>
    </main>
  );
}
