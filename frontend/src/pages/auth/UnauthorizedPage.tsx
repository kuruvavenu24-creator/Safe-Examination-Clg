import { PermissionDenied } from '@/components/ui/PermissionDenied';

export function UnauthorizedPage() {
  return (
    <main
      data-theme="student"
      className="flex min-h-screen items-center justify-center se-bg-ambient p-4"
    >
      <div className="w-full max-w-lg">
        <PermissionDenied
          message="Your account does not have the required role or permission to access this area."
          homeTo="/login"
        />
      </div>
    </main>
  );
}
