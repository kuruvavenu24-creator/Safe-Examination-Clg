import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getThemeForArea, type PortalArea, type PortalTheme } from '@/types/theme';

interface ThemeContextValue {
  theme: PortalTheme;
  setTheme: (theme: PortalTheme) => void;
  applyAreaTheme: (area: PortalArea) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  initialTheme = 'student',
  children,
}: {
  initialTheme?: PortalTheme;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<PortalTheme>(initialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      applyAreaTheme: (area: PortalArea) => setTheme(getThemeForArea(area)),
    }),
    [theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <div data-theme={theme} className="min-h-screen se-bg-ambient text-ink">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
