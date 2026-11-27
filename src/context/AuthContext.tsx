import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiRequest } from '../lib/api.ts';
import type { AuthUser } from '../types/feedback.ts';

interface AuthContextValue {
  user: AuthUser | null;
  authMode: 'local' | 'firebase' | null;
  initializing: boolean;
  getToken: () => Promise<string | null>;
  registerWithEmail: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<AuthUser>;
  loginWithEmail: (params: {
    email: string;
    password: string;
    portal?: 'user' | 'admin';
  }) => Promise<AuthUser>;
  loginWithGoogle: (portal?: 'user' | 'admin') => Promise<AuthUser>;
  setupInitialAdmin: (params: {
    name: string;
    email: string;
    password: string;
    setupKey?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<'local' | 'firebase' | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Tokens are strictly kept in JS memory (never localStorage or sessionStorage)
  const localTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      // Do not overwrite an active local email/password session
      if (localTokenRef.current) {
        setInitializing(false);
        return;
      }

      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          const res = await apiRequest<{ user: AuthUser }>('/api/auth/google', {
            method: 'POST',
            token: idToken,
            body: {},
          });
          setUser(res.user);
          setAuthMode('firebase');
        } catch {
          setUser(null);
          setAuthMode(null);
        }
      } else {
        setUser(null);
        setAuthMode(null);
      }
      setInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (localTokenRef.current) {
      return localTokenRef.current;
    }
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return null;
  }, []);

  const registerWithEmail = useCallback(
    async (params: { name: string; email: string; password: string }) => {
      if (auth.currentUser) {
        await signOut(auth);
      }
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: params,
        }
      );
      localTokenRef.current = res.token;
      setUser(res.user);
      setAuthMode('local');
      return res.user;
    },
    []
  );

  const loginWithEmail = useCallback(
    async (params: {
      email: string;
      password: string;
      portal?: 'user' | 'admin';
    }) => {
      if (auth.currentUser) {
        await signOut(auth);
      }
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: params,
        }
      );
      localTokenRef.current = res.token;
      setUser(res.user);
      setAuthMode('local');
      return res.user;
    },
    []
  );

  const loginWithGoogle = useCallback(async (portal?: 'user' | 'admin') => {
    localTokenRef.current = null;
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await credential.user.getIdToken();
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/google', {
        method: 'POST',
        token: idToken,
        body: { portal },
      });
      setUser(res.user);
      setAuthMode('firebase');
      return res.user;
    } catch (error) {
      await signOut(auth);
      setUser(null);
      setAuthMode(null);
      throw error;
    }
  }, []);

  const setupInitialAdmin = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      setupKey?: string;
    }) => {
      if (auth.currentUser) {
        await signOut(auth);
      }
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/admin-setup',
        {
          method: 'POST',
          body: params,
        }
      );
      localTokenRef.current = res.token;
      setUser(res.user);
      setAuthMode('local');
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    const token = await getToken();
    if (token && token.startsWith('fms_')) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token });
      } catch {
        // Proceed with client sign-out even if token already expired
      }
    }
    localTokenRef.current = null;
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setAuthMode(null);
  }, [getToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authMode,
        initializing,
        getToken,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        setupInitialAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
