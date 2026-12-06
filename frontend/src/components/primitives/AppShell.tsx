import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquareText,
  Link2,
  Wrench,
  ClipboardCheck,
  Command,
  ChevronDown,
  Coffee,
  KeyRound,
  User,
  Share2,
  LogIn,
  LogOut,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { LogoMark } from './LogoMark';
import { BRAND } from '../../config/brand';

export interface AppShellProps {
  children: React.ReactNode;
  activeDomain: string;
  domains: string[];
  onSelectDomain: (domain: string) => void;
  engine: string;
  onSelectEngine: (engine: string) => void;
  dateWindow: string;
  onSelectDateWindow: (window: string) => void;
  freeChecksLeft: number;
  freeChecksLimit: number;
  onOpenCommandPalette: () => void;
  onOpenByokModal?: () => void;
  onExportShare?: () => void;
}

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/prompts', label: 'Prompts', icon: MessageSquareText },
  { to: '/sources', label: 'Sources', icon: Link2 },
  { to: '/fix', label: 'Fix', icon: Wrench },
  { to: '/audit', label: 'Audit', icon: ClipboardCheck },
] as const;

export const AppShell: React.FC<AppShellProps> = ({
  children,
  activeDomain,
  domains,
  onSelectDomain,
  engine,
  onSelectEngine,
  dateWindow,
  onSelectDateWindow,
  freeChecksLeft,
  freeChecksLimit,
  onOpenCommandPalette,
  onOpenByokModal,
  onExportShare,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {/* 48px Sticky Top Utility Bar */}
      <header className="h-12 sticky top-0 z-30 bg-surface border-b border-line px-4 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0">
          {/* Brand Mark */}
          <NavLink to="/" className="flex items-center flex-shrink-0">
            <LogoMark />
          </NavLink>

          <span className="text-line-strong hidden sm:inline">/</span>

          {/* Workspace / Domain Selector */}
          <div className="relative hidden sm:flex items-center">
            <select
              aria-label="Select domain"
              value={activeDomain}
              onChange={(e) => onSelectDomain(e.target.value)}
              className="appearance-none bg-paper border border-line rounded-md pl-2.5 pr-7 py-1 text-xs font-mono text-ink hover:border-line-strong focus:outline-none focus:border-signal cursor-pointer"
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none -ml-5" />
          </div>

          {/* Engine Filter Pill */}
          <div className="relative hidden md:flex items-center">
            <select
              aria-label="Filter by engine"
              value={engine}
              onChange={(e) => onSelectEngine(e.target.value)}
              className="appearance-none bg-paper border border-line rounded-md pl-2.5 pr-7 py-1 text-xs text-muted hover:text-ink hover:border-line-strong focus:outline-none focus:border-signal cursor-pointer"
            >
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash-Lite</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite</option>
              <option value="static">Static Audit Only</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none -ml-5" />
          </div>

          {/* Date Window Pill */}
          <div className="relative hidden lg:flex items-center">
            <select
              aria-label="Select date window"
              value={dateWindow}
              onChange={(e) => onSelectDateWindow(e.target.value)}
              className="appearance-none bg-paper border border-line rounded-md pl-2.5 pr-7 py-1 text-xs text-muted hover:text-ink hover:border-line-strong focus:outline-none focus:border-signal cursor-pointer"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="snapshot">Latest snapshot</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none -ml-5" />
          </div>
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center space-x-2.5 flex-shrink-0">
          {/* Visible Daily Free-Checks Counter (Quota UX rule) */}
          <div
            className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-paper border border-line text-[11px] font-mono text-muted tabular-nums"
            title="Hosted free checks reset daily at midnight Pacific Time"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-good" />
            <span>
              {freeChecksLeft}/{freeChecksLimit} free checks left today · resets midnight PT
            </span>
          </div>

          {/* Share / Export button */}
          <button
            type="button"
            onClick={onExportShare}
            className="hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-paper border border-line text-xs text-ink hover:border-line-strong transition-colors cursor-pointer"
            title="Share or export current summary"
          >
            <Share2 className="w-3.5 h-3.5 text-muted stroke-[1.5]" />
            <span>Share / Export</span>
          </button>

          {/* Cmd+K Trigger */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-paper border border-line text-xs text-muted hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
            title="Open Command Menu (Cmd+K)"
          >
            <Command className="w-3.5 h-3.5 stroke-[1.5]" />
            <span className="hidden sm:inline font-mono text-[11px]">⌘K</span>
          </button>

          {/* Profile Menu (BYOK + Buy Me a Coffee) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="p-1.5 rounded-md bg-paper border border-line text-muted hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
              aria-label="Account and settings"
            >
              <User className="w-4 h-4 stroke-[1.5]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-1.5 w-64 bg-surface border border-line rounded-lg p-2 z-50">
                <div className="px-2.5 py-2 border-b border-line mb-1">
                  <div className="text-xs font-semibold text-ink truncate">
                    {user ? user.email : 'Guest Workspace'}
                  </div>
                  <div className="text-[11px] text-muted">
                    {user ? 'Signed in' : 'No signup required for static audits'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onOpenByokModal?.();
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-md text-xs text-ink hover:bg-subtle transition-colors cursor-pointer text-left"
                >
                  <KeyRound className="w-3.5 h-3.5 text-muted stroke-[1.5]" />
                  <span>Quick BYOK Key</span>
                </button>

                <NavLink
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-md text-xs text-ink hover:bg-subtle transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-muted stroke-[1.5]" />
                  <span>Settings &amp; Quota</span>
                </NavLink>

                <a
                  href={BRAND.supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setProfileOpen(false)}
                  className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-md text-xs text-ink hover:bg-subtle transition-colors"
                >
                  <Coffee className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
                  <span>Support via Buy Me a Tea</span>
                </a>

                <div className="border-t border-line mt-1 pt-1">
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void signOut();
                      }}
                      className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-md text-xs text-ink hover:bg-subtle transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5 text-muted stroke-[1.5]" />
                      <span>Sign out</span>
                    </button>
                  ) : (
                    <NavLink
                      to="/login"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-md text-xs text-ink hover:bg-subtle transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
                      <span>Sign in</span>
                    </NavLink>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex">
        {/* Left 220px Navigation Rail (Desktop) */}
        <aside className="hidden md:flex w-[220px] flex-shrink-0 border-r border-line bg-surface/60 flex-col justify-between p-3">
          <nav aria-label="Primary navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/overview'}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center space-x-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors duration-150',
                      isActive
                        ? 'bg-surface text-ink border border-line'
                        : 'text-muted hover:text-ink hover:bg-subtle/60 border border-transparent'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'w-4 h-4 stroke-[1.5]',
                          isActive ? 'text-signal' : 'text-muted'
                        )}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Subtle Honesty & Donation Note */}
          <div className="p-3 rounded-md border border-line bg-paper/70 text-[11px] text-muted space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink">
              Free &amp; Donation-Only
            </div>
            <p className="leading-relaxed">
              No paid walls or hidden credits. Static checks cost nothing; prompt runs show sample size and ranges.
            </p>
          </div>
        </aside>

        {/* Active View Canvas */}
        <main id="main-content" className="flex-1 min-w-0 pb-20 md:pb-10">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>

      {/* Collapsible Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line grid grid-cols-5 h-14"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/overview'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center space-y-0.5 text-[10px] font-medium',
                  isActive ? 'text-signal' : 'text-muted'
                )
              }
            >
              <Icon className="w-4 h-4 stroke-[1.5]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
