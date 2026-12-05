import React, { useState } from 'react';
import { Activity, Settings, Command, ChevronRight } from 'lucide-react';

interface HeaderProps {
  apiUrl: string;
  setApiUrl: (url: string) => void;
  activeDomain?: string | null;
  onOpenCommandPalette: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  apiUrl,
  setApiUrl,
  activeDomain,
  onOpenCommandPalette,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [tempUrl, setTempUrl] = useState(apiUrl);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setApiUrl(tempUrl.trim());
    setShowSettings(false);
  };

  let displayHost = 'Select Domain';
  if (activeDomain) {
    try {
      displayHost = new URL(activeDomain).hostname;
    } catch {
      displayHost = activeDomain;
    }
  }

  return (
    <header className="border-b border-rail bg-surface/95 backdrop-blur-sm sticky top-0 z-30 h-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        {/* Left: Compact Brand + Breadcrumb Path */}
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-6 h-6 rounded-md bg-orange-500 flex items-center justify-center flex-shrink-0">
            <Activity className="w-3.5 h-3.5 text-white stroke-[2.2]" />
          </div>
          <span className="font-bold text-sm tracking-tight text-ink-900">
            Link<span className="text-orange-500">Pulse</span>
          </span>

          <div className="hidden sm:flex items-center space-x-1.5 text-xs text-ink-400 pl-1">
            <ChevronRight className="w-3.5 h-3.5 text-ink-300" />
            <span className="font-medium text-ink-600">Workspace</span>
            <ChevronRight className="w-3.5 h-3.5 text-ink-300" />
            <span className="font-mono text-[11px] text-ink-900 font-medium truncate max-w-[180px]">
              {displayHost}
            </span>
            {activeDomain && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-ink-300" />
                <span className="text-ink-500">Audit</span>
              </>
            )}
          </div>
        </div>

        {/* Right: Cmd+K trigger, Settings & GitHub */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center space-x-2 px-2.5 py-1 rounded-md bg-subtle border border-rail text-[11px] font-medium text-ink-600 hover:text-ink-900 hover:border-rail-strong transition-colors duration-150 cursor-pointer"
          >
            <Command className="w-3 h-3 text-ink-500" />
            <span>Command</span>
            <kbd className="font-mono text-[10px] px-1 py-0.2 bg-surface border border-rail rounded text-ink-500">
              ⌘K
            </kbd>
          </button>

          {/* Settings modal trigger */}
          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              title="API Endpoint Configuration"
              className="p-1.5 rounded-md text-ink-500 hover:text-ink-900 hover:bg-subtle transition-colors border border-transparent hover:border-rail cursor-pointer"
            >
              <Settings className="w-4 h-4 stroke-[1.75]" />
            </button>

            {showSettings && (
              <div className="absolute right-0 mt-2 w-80 bg-surface rounded-xl shadow-ios p-4 border border-rail z-50">
                <div className="text-xs font-semibold text-ink-900 mb-1">API Backend Endpoint</div>
                <p className="text-[11px] text-ink-500 mb-3">
                  Points to live Render deployment. Change to localhost for local testing.
                </p>
                <form onSubmit={handleSaveUrl} className="space-y-3">
                  <input
                    type="text"
                    value={tempUrl}
                    onChange={(e) => setTempUrl(e.target.value)}
                    className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-rail-strong focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    placeholder="https://..."
                  />
                  <div className="flex justify-between items-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTempUrl('https://ai-link-analysis-1.onrender.com');
                      }}
                      className="text-[11px] text-orange-600 hover:underline cursor-pointer"
                    >
                      Reset default
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600 transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* GitHub link */}
          <a
            href="https://github.com/JaiPrakashVI/ai-link-analysis"
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-md text-ink-500 hover:text-ink-900 hover:bg-subtle transition-colors border border-transparent hover:border-rail"
            title="View Source on GitHub"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
};
