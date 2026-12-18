import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import { getThemeForArea } from '@/types/theme';

describe('SafeExam frontend foundation', () => {
  it('renders application foundation container with student default theme', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /SafeExam/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('data-theme', 'student');
  });

  it('maps portal areas strictly to the three approved themes', () => {
    expect(getThemeForArea('student')).toBe('student');
    expect(getThemeForArea('faculty')).toBe('faculty');
    expect(getThemeForArea('adminManagement')).toBe('faculty');
    expect(getThemeForArea('adminSecurity')).toBe('security');
    expect(getThemeForArea('security')).toBe('security');
  });
});
