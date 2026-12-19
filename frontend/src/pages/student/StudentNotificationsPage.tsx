import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { StudentLayout } from '@/layouts/StudentLayout';
import { extractApiError } from '@/services/api';
import { fetchMyNotifications } from '@/services/sessionService';

export function StudentNotificationsPage() {
  const { user, logout } = useAuth();
  const [items, setItems] = useState<
    Array<{ id: number; title: string; message: string; category: string; isRead: boolean; createdAt: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMyNotifications()
      .then(setItems)
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <StudentLayout userName={user?.fullName} onLogout={logout}>
      <PageContainer title="Notifications" subtitle="Examination reminders, results, and account notices.">
        {loading ? (
          <div className="py-12 text-center"><Spinner label="Loading notifications..." /></div>
        ) : error ? (
          <ErrorState message={error} />
        ) : items.length === 0 ? (
          <EmptyState icon={<Bell className="h-6 w-6" />} title="All caught up" description="You have no notifications at this time." />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id} title={item.title} subtitle={new Date(item.createdAt).toLocaleString()} headerAction={<Badge tone={item.isRead ? 'neutral' : 'primary'}>{item.isRead ? 'Read' : item.category}</Badge>}>
                <p className="m-0 text-sm text-ink-muted">{item.message}</p>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </StudentLayout>
  );
}
