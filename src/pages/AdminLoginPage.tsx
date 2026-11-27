import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../components/Navbar.tsx';

interface AdminLoginPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface AdminSetupStatus {
  canSetup: boolean;
  hasPasswordAdmin: boolean;
  requiresSetupKey: boolean;
}

export function AdminLoginPage({ onNavigate, onNotify }: AdminLoginPageProps) {
  const { user, loginWithEmail, loginWithGoogle, setupInitialAdmin } = useAuth();
  const [setupStatus, setSetupStatus] = useState<AdminSetupStatus | null>(null);
  const [mode, setMode] = useState<'login' | 'setup'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Setup state
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupKey, setSetupKey] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      onNavigate('/admin');
      return;
    }
    apiRequest<AdminSetupStatus>('/api/auth/admin-setup/status')
      .then((status) => {
        setSetupStatus(status);
        if (!status.hasPasswordAdmin && status.canSetup) {
          setMode('setup');
        }
      })
      .catch(() => {
        setSetupStatus({
          canSetup: false,
          hasPasswordAdmin: true,
          requiresSetupKey: false,
        });
      });
  }, [user, onNavigate]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginWithEmail({
        email: email.trim(),
        password,
        portal: 'admin',
      });
      onNotify('success', 'Signed in to Administrator Console.');
      onNavigate('/admin');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to authenticate administrator.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle('admin');
      onNotify('success', 'Signed in to Administrator Console with Google.');
      onNavigate('/admin');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google administrator sign-in failed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (setupName.trim().length < 2) {
      setError('Administrator name must be at least 2 characters.');
      return;
    }
    if (setupPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await setupInitialAdmin({
        name: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
        setupKey: setupKey.trim() || undefined,
      });
      onNotify(
        'success',
        'Administrator account created and signed in. Public admin setup is now locked.'
      );
      onNavigate('/admin');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to complete administrator setup.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-14 px-6 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-[#0B1E3B] px-8 py-6 text-white">
          <div className="flex items-center gap-2 text-teal-300 text-xs font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Restricted Administrator Access</span>
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-white">
            Administrator Console
          </h1>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed">
            Sign in with authorized administrator credentials to manage
            feedback, analytics charts, and CSV exports.
          </p>
        </div>

        <div className="p-8">
          {setupStatus?.canSetup && (
            <div className="mb-6 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0B1E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('setup');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'setup'
                    ? 'bg-white text-[#0B1E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Initial Admin Setup
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <>
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Administrator Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@organization.edu"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting ? 'Verifying...' : 'Sign In as Administrator'}
                  </span>
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-500">or owner SSO</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={handleGoogleAdminLogin}
                disabled={submitting}
                className="w-full px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
              >
                Sign in with Authorized Google Account
              </button>
            </>
          ) : (
            <form onSubmit={handleSetupAdmin} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {setupStatus?.requiresSetupKey
                  ? 'Enter your configured administrator setup key to provision an administrator account.'
                  : 'No password-based administrator has been claimed yet. Complete this one-time setup to create your primary administrator login. This form locks automatically once claimed.'}
              </p>

              <div>
                <label
                  htmlFor="setup-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Administrator Name
                </label>
                <input
                  id="setup-name"
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="System Administrator"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Administrator Email
                </label>
                <input
                  id="setup-email"
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="admin@organization.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="setup-password"
                  type="password"
                  required
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  required
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              {setupStatus?.requiresSetupKey && (
                <div>
                  <label
                    htmlFor="setup-key"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Administrator Setup Key
                  </label>
                  <input
                    id="setup-key"
                    type="password"
                    required
                    value={setupKey}
                    onChange={(e) => setSetupKey(e.target.value)}
                    placeholder="Enter ADMIN_SETUP_KEY"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Creating Administrator...'
                    : 'Claim Administrator Account'}
                </span>
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="text-xs font-medium text-slate-500 hover:text-[#0B1E3B] cursor-pointer"
            >
              Return to Standard User Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
