import { Route, Routes } from 'react-router-dom';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { CommonLoginPage } from '@/pages/auth/CommonLoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { MfaVerifyPage } from '@/pages/auth/MfaVerifyPage';
import { NotFoundPage } from '@/pages/auth/NotFoundPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';
import { LandingPage } from '@/pages/public/LandingPage';

export default function App() {
  return (
    <ThemeProvider initialTheme="student">
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<CommonLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/mfa-verify" element={<MfaVerifyPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
