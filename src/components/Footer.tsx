import React from 'react';
import type { AppRoute } from './Navbar.tsx';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B1E3B] text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-3">
          <p
            className="text-lg font-bold text-white tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Feedback Management System
          </p>
          <p className="text-sm text-slate-300 max-w-md leading-relaxed">
            Structured feedback collection, automated sentiment classification,
            and live reporting built for products, services, academic programs,
            and institutional events.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Navigation</p>
          <ul className="space-y-2 text-sm">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Home
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/submit')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Submit Feedback
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                User Dashboard
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                About System
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Contact</p>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>support@feedback-system.edu</li>
            <li>+1 (555) 248-9040</li>
            <li>Quality Assurance Office, Block B</li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/admin-login')}
                className="text-teal-300 hover:text-teal-200 transition-colors cursor-pointer"
              >
                Administrator Portal
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Feedback Management System. All rights
            reserved.
          </p>
          <p>Role-Based Feedback Collection & Analytics Platform</p>
        </div>
      </div>
    </footer>
  );
}
