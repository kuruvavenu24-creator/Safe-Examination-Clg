import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { api, extractApiError } from '@/services/api';

export function StudentProfilePage() {
  const { user, logout, refreshSession } = useAuth();
  const { pushToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; otpAuthUri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const handlePasswordChange = async () => {
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      pushToast({ title: 'Password updated', message: 'Please sign in again.', tone: 'success' });
      await logout();
    } catch (err) {
      pushToast({ title: 'Password change failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const handleStartMfa = async () => {
    try {
      const { data } = await api.post<{ data: { secret: string; otpAuthUri: string } }>('/auth/mfa/setup');
      setMfaSetup(data.data);
    } catch (err) {
      pushToast({ title: 'MFA setup failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  const handleVerifyMfa = async () => {
    try {
      await api.post('/auth/mfa/verify', { code: mfaCode });
      pushToast({ title: 'MFA enabled', tone: 'success' });
      setMfaSetup(null);
      setMfaCode('');
      await refreshSession();
    } catch (err) {
      pushToast({ title: 'Invalid code', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Profile & Account Security" subtitle="Manage your password and optional TOTP two-factor authentication." maxWidthClass="max-w-4xl">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card title="Account Identity">
            <dl className="m-0 space-y-2 text-sm">
              <div><dt className="text-xs text-ink-muted">Full name</dt><dd className="m-0 font-semibold text-ink">{user?.fullName}</dd></div>
              <div><dt className="text-xs text-ink-muted">Email</dt><dd className="m-0 text-ink">{user?.email}</dd></div>
              <div><dt className="text-xs text-ink-muted">Roles</dt><dd className="m-0 flex gap-1.5 pt-1">{user?.roles.map((r) => <Badge key={r} tone="primary">{r}</Badge>)}</dd></div>
              <div><dt className="text-xs text-ink-muted">MFA</dt><dd className="m-0 pt-1"><Badge tone={user?.mfaEnabled ? 'success' : 'neutral'}>{user?.mfaEnabled ? 'Enabled' : 'Disabled'}</Badge></dd></div>
            </dl>
          </Card>

          <Card title="Change Password" className="space-y-3">
            <FormField label="Current password" htmlFor="cp-curr"><Input id="cp-curr" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></FormField>
            <FormField label="New password (10+ chars)" htmlFor="cp-new"><Input id="cp-new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></FormField>
            <Button onClick={() => void handlePasswordChange()}>Update Password</Button>
          </Card>

          <Card title="Two-Factor Authentication (TOTP)" subtitle="Works with standard authenticator apps." className="md:col-span-2">
            {user?.mfaEnabled ? (
              <p className="m-0 flex items-center gap-2 text-sm text-status-success">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Authenticator MFA is active on this account.
              </p>
            ) : mfaSetup ? (
              <div className="space-y-3">
                <p className="m-0 text-xs text-ink-muted">
                  Enter this setup secret into your authenticator app: <code className="rounded bg-secondary px-2 py-1 font-mono text-ink">{mfaSetup.secret}</code>
                </p>
                <div className="flex flex-wrap items-end gap-2.5">
                  <FormField label="6-digit code" htmlFor="mfa-verify-input">
                    <Input id="mfa-verify-input" maxLength={6} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="000000" />
                  </FormField>
                  <Button onClick={() => void handleVerifyMfa()}>Confirm & Enable MFA</Button>
                </div>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => void handleStartMfa()}>Begin MFA Setup</Button>
            )}
          </Card>
        </div>
      </PageContainer>
    </StudentLayout>
  );
}
