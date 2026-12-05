import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { signInWithMagicLink, signInWithGoogle, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signInWithMagicLink(email);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (!isSupabaseConfigured) {
      navigate(redirectTo, { replace: true });
    } else {
      setSent(true);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    const res = await signInWithGoogle();
    if (res.error) {
      setError(res.error);
      return;
    }
    if (!isSupabaseConfigured) {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-baseline space-x-1">
            <span className="font-display text-2xl text-ink">Citeline</span>
            <sup className="font-mono text-[10px] font-semibold text-signal">[1]</sup>
          </Link>
          <Link to="/" className="text-xs text-muted hover:text-ink">
            ← Back to Overview
          </Link>
        </div>

        <div className="bg-surface border border-line rounded-lg p-6 space-y-5">
          <div>
            <h1 className="font-display text-3xl text-ink leading-tight mb-1">
              Sign in to save your site and prompts
            </h1>
            <p className="text-xs text-muted leading-relaxed">
              No password needed. We send a one-time magic link to your email, or sign in with Google.
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="p-3 rounded-md border border-line bg-paper text-[11px] text-muted">
              Local preview mode: Supabase env vars are not set, so signing in creates a local browser session.
            </div>
          )}

          {sent ? (
            <div className="p-4 rounded-md border border-good-border bg-good-bg text-xs text-good flex items-start space-x-2.5">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 stroke-[1.5]" />
              <div>
                <div className="font-semibold mb-0.5">Check your inbox</div>
                <div>We sent a magic link to <span className="font-mono">{email}</span>.</div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleMagicLink} className="space-y-3">
              <label className="block">
                <span className="text-xs font-medium text-ink block mb-1.5">Email address</span>
                <div className="flex items-center border border-line rounded-md bg-paper px-3 focus-within:border-signal">
                  <Mail className="w-4 h-4 text-muted mr-2 stroke-[1.5]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@yoursite.com"
                    className="w-full py-2 text-sm bg-transparent text-ink placeholder:text-muted focus:outline-none"
                  />
                </div>
              </label>

              {error && (
                <div className="p-2.5 rounded-md border border-watch-border bg-watch-bg text-xs text-watch flex items-center space-x-2">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 stroke-[1.5]" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center space-x-1.5 px-4 py-2 rounded-md bg-signal text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Sending link...' : 'Send magic link'}</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.75]" />
              </button>
            </form>
          )}

          <div className="relative py-1 flex items-center">
            <div className="flex-grow border-t border-line" />
            <span className="px-3 text-[11px] font-mono text-muted">or</span>
            <div className="flex-grow border-t border-line" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full px-4 py-2 rounded-md border border-line bg-paper text-xs font-medium text-ink hover:border-line-strong transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
};
