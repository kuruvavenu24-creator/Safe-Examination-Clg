import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/services/api';
import { forgotPasswordRequest } from '@/services/authService';

const schema = z.object({ email: z.string().trim().email('Enter a valid email address') });

export function ForgotPasswordPage() {
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setServerError(null);
    try {
      const result = await forgotPasswordRequest(values.email);
      setSubmittedMsg(result.message);
    } catch (error) {
      setServerError(extractApiError(error).message);
    }
  };

  return (
    <main data-theme="student" className="flex min-h-screen items-center justify-center se-bg-ambient px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="m-0 font-display text-2xl font-bold text-ink">Forgot password</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Request a secure one-time password reset token.</p>
        </div>
        <GlassPanel className="bg-surface/95">
          {submittedMsg ? (
            <div role="status" className="space-y-4 text-sm text-ink">
              <p className="m-0 rounded-control border border-status-success/30 bg-status-success/10 p-3.5 text-status-success">
                {submittedMsg}
              </p>
              <Link to="/reset-password" className="block text-center text-xs font-medium text-primary hover:underline">
                Already have a reset token? Reset password
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              {serverError && (
                <div role="alert" className="rounded-control border border-status-danger/35 bg-status-danger/10 p-3 text-xs text-status-danger">
                  {serverError}
                </div>
              )}
              <FormField label="Email address" htmlFor="forgot-email" required error={errors.email?.message}>
                <Input id="forgot-email" type="email" leftIcon={<Mail className="h-4 w-4" />} hasError={Boolean(errors.email)} {...register('email')} />
              </FormField>
              <Button type="submit" fullWidth isLoading={isSubmitting}>
                Send reset instructions
              </Button>
            </form>
          )}
          <p className="mt-4 mb-0 text-center text-xs text-ink-muted">
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </GlassPanel>
      </div>
    </main>
  );
}
