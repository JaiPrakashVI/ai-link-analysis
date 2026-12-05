import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthUserSummary {
  id: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUserSummary | null;
  session: Session | null;
  loading: boolean;
  isSupabaseConfigured: boolean;
  signInWithMagicLink: (email: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const LOCAL_SESSION_KEY = 'citeline_local_auth_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [localUser, setLocalUser] = useState<AuthUserSummary | null>(() => {
    if (isSupabaseConfigured) return null;
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const signInWithMagicLink = async (email: string): Promise<{ error: string | null }> => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      return { error: 'Enter a valid email address.' };
    }

    if (!supabase) {
      // Local dev / test session when Supabase env vars are not yet attached
      const mockUser: AuthUserSummary = { id: 'local-dev-user', email: trimmed };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(mockUser));
      setLocalUser(mockUser);
      return { error: null };
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    return { error: error ? error.message : null };
  };

  const signInWithGoogle = async (): Promise<{ error: string | null }> => {
    if (!supabase) {
      const mockUser: AuthUserSummary = { id: 'local-google-user', email: 'creator@example.com' };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(mockUser));
      setLocalUser(mockUser);
      return { error: null };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    });
    return { error: error ? error.message : null };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setSession(null);
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      setLocalUser(null);
    }
  };

  const resolvedUser: AuthUserSummary | null = session?.user
    ? { id: (session.user as User).id, email: (session.user as User).email || '' }
    : localUser;

  return (
    <AuthContext.Provider
      value={{
        user: resolvedUser,
        session,
        loading,
        isSupabaseConfigured,
        signInWithMagicLink,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
