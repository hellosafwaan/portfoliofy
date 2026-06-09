import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { ReactQueryClientProvider } from '@/components/ReactQueryClientProvider';
import { ClientLayoutWrapper } from '@/components/ClientLayoutWrapper';
import { useAuth } from '@/hooks/useAuth';
import { Home } from '@/pages/Home';
import { Faq } from '@/pages/Faq';
import { Privacy } from '@/pages/Privacy';
import { Terms } from '@/pages/Terms';
import { PostLogin } from '@/pages/PostLogin';
import { Claim } from '@/pages/Claim';
import { Portfolio } from '@/pages/Portfolio';
import type { ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <ClientLayoutWrapper>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/auth/post-login" element={<PostLogin />} />
        <Route
          path="/claim"
          element={
            <ProtectedRoute>
              <Claim />
            </ProtectedRoute>
          }
        />
        <Route path="/:username" element={<Portfolio />} />
      </Routes>
    </ClientLayoutWrapper>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <ReactQueryClientProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster richColors position="top-right" />
          </BrowserRouter>
        </ReactQueryClientProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}
