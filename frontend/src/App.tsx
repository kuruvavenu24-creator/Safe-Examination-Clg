import { Route, Routes } from 'react-router-dom';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { NotFoundPage } from '@/pages/auth/NotFoundPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';
import { LandingPage } from '@/pages/public/LandingPage';

export default function App() {
  return (
    <ThemeProvider initialTheme="student">
      <ToastProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}
