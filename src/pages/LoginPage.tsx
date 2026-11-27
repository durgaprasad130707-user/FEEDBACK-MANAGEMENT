import React, { useState } from 'react';
import { LogIn, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../components/Navbar.tsx';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function LoginPage({ onNavigate, onNotify }: LoginPageProps) {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedInUser = await loginWithEmail({
        email: email.trim(),
        password,
        portal: 'user',
      });
      onNotify('success', `Welcome back, ${signedInUser.name}.`);
      onNavigate(signedInUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const signedInUser = await loginWithGoogle('user');
      onNotify('success', `Welcome back, ${signedInUser.name}.`);
      onNavigate(signedInUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Google Sign-In could not complete.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-14 px-6 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1E3B]">
            Sign in to your account
          </h1>
          <p className="text-sm text-slate-600">
            Access your personal dashboard to submit new feedback or manage past
            reviews.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.edu"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-700"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotNote((prev) => !prev)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#0B1E3B] cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-700"
            />
          </div>

          {showForgotNote && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              Password recovery is handled by your system administrator. Contact{' '}
              <span className="font-medium text-slate-800">
                support@feedback-system.edu
              </span>{' '}
              or sign in using Google Sign-In below.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Signing In...' : 'Login'}</span>
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs text-slate-500">or continue with</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="w-full px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
        >
          Sign in with Google
        </button>

        <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-center">
          <p className="text-sm text-slate-600">
            New to the platform?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="font-semibold text-[#1D4ED8] hover:text-[#0B1E3B] cursor-pointer"
            >
              Create an account
            </button>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/admin-login')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B1E3B] cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Administrator Sign In</span>
          </button>
        </div>
      </div>
    </div>
  );
}
