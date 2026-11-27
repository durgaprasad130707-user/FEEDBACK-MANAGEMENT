import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/admin-login'
  | '/submit'
  | '/dashboard'
  | '/admin'
  | '/analytics'
  | '/about';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; route: AppRoute }> = [
    { label: 'Home', route: '/' },
    { label: 'Submit Feedback', route: '/submit' },
    { label: 'My Dashboard', route: '/dashboard' },
    { label: 'Admin', route: user?.role === 'admin' ? '/admin' : '/admin-login' },
    { label: 'About', route: '/about' },
  ];

  const handleLinkClick = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const handleAuthAction = async () => {
    setMobileOpen(false);
    if (user) {
      await logout();
      onNavigate('/');
    } else {
      onNavigate('/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('/')}
          className="text-lg font-bold tracking-tight text-[#0B1E3B] hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Feedback Management
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.label === 'Admin' &&
                (currentRoute === '/admin' ||
                  currentRoute === '/analytics' ||
                  currentRoute === '/admin-login'));
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0B1E3B] border-teal-600'
                    : 'text-slate-600 border-transparent hover:text-[#0B1E3B] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={handleAuthAction}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              user
                ? 'bg-slate-100 text-[#0B1E3B] hover:bg-slate-200'
                : 'bg-[#0B1E3B] text-white hover:bg-blue-800'
            }`}
          >
            {user ? `Sign Out (${user.name.split(' ')[0]})` : 'Sign In'}
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-[#0B1E3B]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1E3B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleAuthAction}
              className="w-full px-4 py-2.5 text-sm font-medium rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              {user ? `Sign Out (${user.name})` : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
