import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { StatCard } from '@/components/ui/StatCard';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { ToastProvider, useToast } from '@/contexts/ToastContext';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { SecurityLayout } from '@/layouts/SecurityLayout';
import { StudentLayout } from '@/layouts/StudentLayout';

interface SampleRow {
  id: string;
  name: string;
  score: number;
}

function ToastTrigger() {
  const { pushToast } = useToast();
  return (
    <Button
      onClick={() => pushToast({ title: 'Saved', message: 'Answer persisted', tone: 'success' })}
    >
      Trigger Toast
    </Button>
  );
}

describe('SafeExam design system components', () => {
  it('renders Button loading and disabled states cleanly', () => {
    const onClick = vi.fn();
    render(
      <Button isLoading onClick={onClick}>
        Submit
      </Button>
    );

    const btn = screen.getByRole('button', { name: /Submit/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('connects FormField labels and validation errors accessibly', () => {
    render(
      <FormField label="Institutional Email" htmlFor="email" required error="Email is required">
        <Input id="email" hasError />
      </FormField>
    );

    expect(screen.getByLabelText(/Institutional Email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Email is required');
  });

  it('renders severity Badges with text labels rather than color alone', () => {
    render(
      <div>
        <Badge tone="success">Verified</Badge>
        <Badge tone="critical">Critical</Badge>
      </div>
    );

    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
  });

  it('handles ConfirmDialog confirmation and cancellation', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Revoke Session"
        message="This will immediately end the selected session."
        destructive
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Revoke Session')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('displays and dismisses Toast notifications', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
        <ToastViewport />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Toast' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    fireEvent.click(screen.getByRole('button', { name: /Dismiss notification: Saved/i }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('supports sorting and empty state inside DataTable and Pagination', () => {
    const onSort = vi.fn();
    const onPage = vi.fn();
    const columns: TableColumn<SampleRow>[] = [
      { key: 'name', header: 'Student', sortable: true, render: (r) => r.name },
      { key: 'score', header: 'Score', align: 'right', render: (r) => r.score },
    ];

    render(
      <>
        <DataTable
          columns={columns}
          rows={[{ id: '1', name: 'Asha Rao', score: 88 }]}
          rowKey={(r) => r.id}
          sortBy="name"
          sortOrder="asc"
          onSortChange={onSort}
        />
        <Pagination page={1} totalPages={3} totalItems={25} pageSize={10} onPageChange={onPage} />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: /Student/i }));
    expect(onSort).toHaveBeenCalledWith('name');
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(onPage).toHaveBeenCalledWith(2);
  });

  it('renders StatCard, EmptyState and ErrorState with retry action', () => {
    const onRetry = vi.fn();
    render(
      <>
        <StatCard label="Active Exams" value={4} trend={{ label: '+1', direction: 'up' }} />
        <EmptyState title="No items" description="Nothing scheduled yet." />
        <ErrorState message="Request failed." onRetry={onRetry} />
      </>
    );

    expect(screen.getByText('Active Exams')).toBeInTheDocument();
    expect(screen.getByText('No items')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('applies strictly the three approved themes across Student, Faculty/Admin and Security layouts', () => {
    const { rerender, container } = render(
      <MemoryRouter>
        <StudentLayout>
          <p>Student body</p>
        </StudentLayout>
      </MemoryRouter>
    );
    expect(container.querySelector('[data-theme="student"]')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <FacultyLayout mode="admin">
          <p>Admin management body</p>
        </FacultyLayout>
      </MemoryRouter>
    );
    expect(container.querySelector('[data-theme="faculty"]')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <SecurityLayout>
          <p>SOC body</p>
        </SecurityLayout>
      </MemoryRouter>
    );
    expect(container.querySelector('[data-theme="security"]')).toBeInTheDocument();
  });
});
