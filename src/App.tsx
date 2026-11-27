import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { AdminLoginPage } from './pages/AdminLoginPage.tsx';
import { SubmitFeedbackPage } from './pages/SubmitFeedbackPage.tsx';
import { UserDashboardPage } from './pages/UserDashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/login',
  '/register',
  '/admin-login',
  '/submit',
  '/dashboard',
  '/admin',
  '/analytics',
  '/about',
];

function resolveInitialRoute(): AppRoute {
  const path = window.location.pathname as AppRoute;
  return VALID_ROUTES.includes(path) ? path : '/';
}

function AppShell() {
  const { initializing } = useAuth();
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 4500);
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#0B1E3B] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const isAdminWorkspace = route === '/admin' || route === '/analytics';

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage onNavigate={navigate} />;
      case '/register':
        return <RegisterPage onNavigate={navigate} onNotify={notify} />;
      case '/login':
        return <LoginPage onNavigate={navigate} onNotify={notify} />;
      case '/admin-login':
        return <AdminLoginPage onNavigate={navigate} onNotify={notify} />;
      case '/submit':
        return <SubmitFeedbackPage onNavigate={navigate} onNotify={notify} />;
      case '/dashboard':
        return <UserDashboardPage onNavigate={navigate} onNotify={notify} />;
      case '/admin':
        return <AdminDashboardPage onNavigate={navigate} onNotify={notify} />;
      case '/analytics':
        return (
          <AnalyticsDashboardPage onNavigate={navigate} onNotify={notify} />
        );
      case '/about':
        return <AboutPage onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {!isAdminWorkspace && (
        <Navbar currentRoute={route} onNavigate={navigate} />
      )}
      <div className="flex-1">{renderPage()}</div>
      {!isAdminWorkspace && <Footer onNavigate={navigate} />}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
