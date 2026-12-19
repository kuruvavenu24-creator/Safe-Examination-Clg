import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/contexts/AuthContext';
import { CommonLoginPage } from '@/pages/auth/CommonLoginPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import * as authService from '@/services/authService';
import type { AuthUser } from '@/types/auth';

vi.mock('@/services/authService', () => ({
  fetchCurrentSession: vi.fn(),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
  registerRequest: vi.fn(),
  forgotPasswordRequest: vi.fn(),
  resetPasswordRequest: vi.fn(),
  verifyMfaRequest: vi.fn(),
}));

const mockUser: AuthUser = {
  id: 1,
  fullName: 'Security Analyst',
  email: 'soc@safeexam.edu',
  departmentId: null,
  roles: ['SECURITY'],
  permissions: ['security:monitor'],
  mfaEnabled: false,
};

describe('Common login and protected routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects security role user to SOC dashboard after valid login', async () => {
    vi.mocked(authService.fetchCurrentSession).mockRejectedValue(new Error('No session'));
    vi.mocked(authService.loginRequest).mockResolvedValue({
      user: mockUser,
      csrfToken: 'csrf-token',
      mfaRequired: false,
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<CommonLoginPage />} />
            <Route
              path="/security/dashboard"
              element={
                <ProtectedRoute allowedRoles={['SECURITY']}>
                  <h1>SOC Ready</h1>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText(/Institutional email/i), {
      target: { value: 'soc@safeexam.edu' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'ValidPass!123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'SOC Ready' })).toBeInTheDocument());
  });

  it('blocks unauthorized role from accessing faculty route', async () => {
    vi.mocked(authService.fetchCurrentSession).mockResolvedValue({
      user: { ...mockUser, roles: ['STUDENT'], permissions: ['exam:take'] },
      csrfToken: 'csrf-token',
      mfaRequired: false,
    });

    render(
      <MemoryRouter initialEntries={['/faculty/dashboard']}>
        <AuthProvider>
          <Routes>
            <Route path="/unauthorized" element={<h1>Forbidden</h1>} />
            <Route
              path="/faculty/dashboard"
              element={
                <ProtectedRoute allowedRoles={['FACULTY']}>
                  <h1>Faculty Only</h1>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Forbidden' })).toBeInTheDocument());
  });
});
