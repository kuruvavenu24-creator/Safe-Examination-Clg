import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { api, extractApiError } from '@/services/api';

interface ConfigRow {
  id: number;
  configKey: string;
  configValue: string;
  description?: string | null;
}

export function AdminSettingsPage() {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();
  const [configs, setConfigs] = useState<ConfigRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [valInput, setValInput] = useState('');
  const [descInput, setDescInput] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ data: ConfigRow[] }>('/admin/settings');
      setConfigs(data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSave = async () => {
    if (!keyInput.trim()) return;
    try {
      await api.put('/admin/settings', {
        configKey: keyInput.trim(),
        configValue: valInput,
        description: descInput.trim() || undefined,
      });
      pushToast({ title: 'Setting saved', tone: 'success' });
      setKeyInput('');
      setValInput('');
      setDescInput('');
      await loadData();
    } catch (err) {
      pushToast({ title: 'Save failed', message: extractApiError(err).message, tone: 'danger' });
    }
  };

  return (
    <FacultyLayout mode="admin" userName={user?.fullName} onLogout={logout}>
      <PageContainer title="System Configuration" subtitle="Manage non-secret runtime platform settings stored in MySQL.">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Update or Add Setting" className="space-y-4">
            <FormField label="Configuration key" htmlFor="cfg-key" required>
              <Input id="cfg-key" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="allow_self_registration" />
            </FormField>
            <FormField label="Value" htmlFor="cfg-val" required>
              <Input id="cfg-val" value={valInput} onChange={(e) => setValInput(e.target.value)} placeholder="true" />
            </FormField>
            <FormField label="Description" htmlFor="cfg-desc">
              <Input id="cfg-desc" value={descInput} onChange={(e) => setDescInput(e.target.value)} placeholder="Toggle student self-registration" />
            </FormField>
            <Button onClick={() => void handleSave()}>Save setting</Button>
          </Card>

          <Card title="Stored Settings">
            {loading ? (
              <Spinner label="Loading settings..." />
            ) : error ? (
              <ErrorState message={error} onRetry={() => void loadData()} />
            ) : configs.length === 0 ? (
              <p className="m-0 text-sm text-ink-muted">No custom platform settings recorded yet.</p>
            ) : (
              <ul className="m-0 divide-y divide-line list-none p-0">
                {configs.map((cfg) => (
                  <li key={cfg.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">{cfg.configKey}</span>
                      <span className="rounded bg-secondary px-2 py-0.5 font-mono text-xs text-ink">{cfg.configValue}</span>
                    </div>
                    {cfg.description && <p className="mt-1 mb-0 text-xs text-ink-muted">{cfg.description}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </PageContainer>
    </FacultyLayout>
  );
}
