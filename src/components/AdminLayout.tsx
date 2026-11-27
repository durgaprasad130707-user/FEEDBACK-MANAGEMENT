import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from './Navbar.tsx';

interface AdminLayoutProps {
  currentRoute: AppRoute;
  breadcrumb: string;
  onNavigate: (route: AppRoute) => void;
  onExportCsv?: () => void;
  exportingCsv?: boolean;
  children: React.ReactNode;
}

export function AdminLayout({
  currentRoute,
  breadcrumb,
  onNavigate,
  onExportCsv,
  exportingCsv = false,
  children,
}: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarItems: Array<{
    label: string;
    route: AppRoute;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { label: 'Admin Dashboard', route: '/admin', icon: LayoutDashboard },
    { label: 'Analytics & Charts', route: '/analytics', icon: BarChart3 },
    { label: 'Submit Feedback', route: '/submit', icon: MessageSquarePlus },
    { label: 'Public Portal', route: '/', icon: Home },
  ];

  const handleNav = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  const handleSignOut = async () => {
    await logout();
    onNavigate('/');
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#0B1E3B] text-slate-100">
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNav('/admin')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Feedback Management
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5" aria-label="Admin sidebar">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const active = currentRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        {user && (
          <div className="px-3 py-2">
            <p className="text-sm font-medium text-white truncate">
              {user.name}
            </p>
            <p className="text-xs text-slate-300 truncate">{user.email}</p>
            <p className="text-xs text-teal-300 mt-0.5">Administrator</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg bg-white/10 text-slate-100 hover:bg-white/20 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarBody}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarBody}
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap">
                Admin Console
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B1E3B] truncate">
                {breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                disabled={exportingCsv}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{exportingCsv ? 'Exporting...' : 'Download CSV'}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
