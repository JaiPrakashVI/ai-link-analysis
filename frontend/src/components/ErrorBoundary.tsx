import React from 'react';
import { Link } from 'react-router-dom';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected display error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-line rounded-lg p-6 space-y-3">
            <h1 className="font-display text-2xl text-ink">Something went wrong</h1>
            <p className="text-xs text-muted">
              A component hit an unexpected error ({this.state.message}). Refreshing usually fixes this.
            </p>
            <div className="flex gap-3 text-xs pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium cursor-pointer"
              >
                Reload page
              </button>
              <Link to="/" className="px-3 py-1.5 rounded border border-line text-ink">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
