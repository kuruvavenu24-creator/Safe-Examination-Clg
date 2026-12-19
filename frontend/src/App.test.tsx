import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '@/App';
import { getThemeForArea } from '@/types/theme';

vi.mock('@/services/authService', () => ({
  fetchCurrentSession: vi.fn().mockRejectedValue(new Error('No active session')),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
  registerRequest: vi.fn(),
  forgotPasswordRequest: vi.fn(),
  resetPasswordRequest: vi.fn(),
  verifyMfaRequest: vi.fn(),
}));

describe('SafeExam application routes and themes', () => {
  it('renders LandingPage on root route under the student theme', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Trustworthy Online Examinations/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SafeExam' })).toBeInTheDocument();
    expect(container.querySelector('[data-theme="student"]')).toBeInTheDocument();
  });

  it('renders Unauthorized and NotFound routes cleanly', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/unauthorized']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /Access denied/i })).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={['/non-existent-path']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });

  it('maps portal areas strictly to the three approved themes', () => {
    expect(getThemeForArea('student')).toBe('student');
    expect(getThemeForArea('faculty')).toBe('faculty');
    expect(getThemeForArea('adminManagement')).toBe('faculty');
    expect(getThemeForArea('adminSecurity')).toBe('security');
    expect(getThemeForArea('security')).toBe('security');
  });
});
