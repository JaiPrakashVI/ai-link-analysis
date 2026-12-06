import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import {
  type ByokStatus,
  deleteByokKey,
  getByokStatus,
  getQuotaStatus,
  saveByokKey,
} from './lib/measureApi';
import { AppShell } from './components/primitives/AppShell';
import { CommandPalette, type PaletteCommand } from './components/primitives/CommandPalette';
import {
  MeasurementDrawer,
  type MeasurementSpec,
} from './components/primitives/MeasurementDrawer';
import { ShareExportModal } from './components/ShareExportModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { X, KeyRound } from 'lucide-react';

// Code-split secondary & authenticated pages so "/" loads minimal JS
const ResultPage = lazy(() => import('./pages/ResultPage').then((m) => ({ default: m.ResultPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const StyleguidePage = lazy(() => import('./pages/StyleguidePage').then((m) => ({ default: m.StyleguidePage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const PromptsPage = lazy(() => import('./pages/PromptsPage').then((m) => ({ default: m.PromptsPage })));
const SourcesPage = lazy(() => import('./pages/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const FixPage = lazy(() => import('./pages/FixPage').then((m) => ({ default: m.FixPage })));
const AuditPage = lazy(() => import('./pages/AuditPage').then((m) => ({ default: m.AuditPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SharedReportPage = lazy(() => import('./pages/SharedReportPage').then((m) => ({ default: m.SharedReportPage })));
const DemoWorkspacePage = lazy(() => import('./pages/DemoWorkspacePage').then((m) => ({ default: m.DemoWorkspacePage })));
const AdminWatchdogPage = lazy(() => import('./pages/AdminWatchdogPage').then((m) => ({ default: m.AdminWatchdogPage })));
const AboutPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.AboutPage })));
const LimitsPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.LimitsPage })));
const PrivacyPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.TermsPage })));
const DataInventoryPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.DataInventoryPage })));
const AccessibilityPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.AccessibilityPage })));
const ChangelogPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.ChangelogPage })));
const FeedbackPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.FeedbackPage })));
const StatusPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.StatusPage })));
const NotFoundPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-xs font-mono text-muted">
      Loading view…
    </div>
  );
}

function CitelineWorkspace() {
  const navigate = useNavigate();
  const [domains, setDomains] = useState<string[]>(['No domain selected', 'crest.dxora.com']);
  const [activeDomain, setActiveDomain] = useState<string>('No domain selected');
  const [engine, setEngine] = useState<string>('gemini-3.1-flash-lite');
  const [dateWindow, setDateWindow] = useState<string>('7d');
  const [freeChecksLeft, setFreeChecksLeft] = useState<number>(10);
  const [freeChecksLimit, setFreeChecksLimit] = useState<number>(10);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [measurementSpec, setMeasurementSpec] = useState<MeasurementSpec | null>(null);
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [byokOpen, setByokOpen] = useState<boolean>(false);
  const [byokProvider, setByokProvider] = useState<'gemini' | 'openai_compatible'>('gemini');
  const [byokBaseUrl, setByokBaseUrl] = useState<string>('');
  const [byokKey, setByokKey] = useState<string>('');
  const [byokStatus, setByokStatus] = useState<ByokStatus>({ configured: false });
  const [byokSaving, setByokSaving] = useState<boolean>(false);
  const [byokError, setByokError] = useState<string | null>(null);

  const refreshQuotaAndByok = () => {
    getQuotaStatus()
      .then((q) => {
        setFreeChecksLeft(q.daily_remaining);
        setFreeChecksLimit(q.daily_limit);
      })
      .catch(() => {
        // Keep defaults when backend is offline
      });
    getByokStatus()
      .then(setByokStatus)
      .catch(() => {
        // ignore
      });
  };

  useEffect(() => {
    refreshQuotaAndByok();
  }, []);

  const handleSaveByok = async () => {
    if (!byokKey.trim()) return;
    setByokSaving(true);
    setByokError(null);
    try {
      const saved = await saveByokKey({
        provider: byokProvider,
        api_key: byokKey.trim(),
        base_url: byokProvider === 'openai_compatible' ? byokBaseUrl.trim() : '',
      });
      setByokStatus(saved);
      setByokKey('');
      setByokOpen(false);
      refreshQuotaAndByok();
    } catch (err) {
      setByokError(err instanceof Error ? err.message : 'Failed to validate API key.');
    } finally {
      setByokSaving(false);
    }
  };

  const handleDeleteByok = async () => {
    setByokSaving(true);
    try {
      await deleteByokKey();
      setByokStatus({ configured: false });
      refreshQuotaAndByok();
    } finally {
      setByokSaving(false);
    }
  };

  const handleRunStaticCheck = (rawUrl: string) => {
    try {
      const host = new URL(rawUrl).hostname;
      if (!domains.includes(host)) {
        setDomains((prev) => [host, ...prev.filter((d) => d !== 'No domain selected')]);
      }
      setActiveDomain(host);
      setFreeChecksLeft((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore invalid URL in scaffold mode
    }
  };

  const commands: PaletteCommand[] = [
    { id: 'nav-overview', group: 'Navigate', label: 'Overview', hint: 'Readiness & Top 3', onSelect: () => navigate('/overview') },
    { id: 'nav-landing', group: 'Navigate', label: 'Public Landing Scan', hint: 'Free static audit', onSelect: () => navigate('/') },
    { id: 'nav-demo', group: 'Navigate', label: 'Sample Workspace (/demo)', hint: 'Read-only example', onSelect: () => navigate('/demo') },
    { id: 'nav-prompts', group: 'Navigate', label: 'Prompts', hint: 'Mentioned · Cited', onSelect: () => navigate('/prompts') },
    { id: 'nav-sources', group: 'Navigate', label: 'Sources', hint: 'Source Stack', onSelect: () => navigate('/sources') },
    { id: 'nav-fix', group: 'Navigate', label: 'Fix', hint: 'Snippets & Schema', onSelect: () => navigate('/fix') },
    { id: 'nav-audit', group: 'Navigate', label: 'Audit', hint: 'Readiness & Rubric', onSelect: () => navigate('/audit') },
    { id: 'nav-settings', group: 'Navigate', label: 'Settings & Data Rights', hint: 'BYOK, Digest, Export', onSelect: () => navigate('/settings') },
    { id: 'dom-crest', group: 'Domains', label: 'Switch to crest.dxora.com', onSelect: () => setActiveDomain('crest.dxora.com') },
    { id: 'act-share', group: 'Actions', label: 'Share / Export Report', onSelect: () => setShareOpen(true) },
    { id: 'act-onboard', group: 'Actions', label: 'Run 3-Step Onboarding Setup', onSelect: () => navigate('/onboarding') },
    { id: 'act-byok', group: 'Actions', label: 'Configure BYO Gemini API Key', onSelect: () => setByokOpen(true) },
    {
      id: 'act-measure',
      group: 'Actions',
      label: 'Open Measurement Methodology',
      onSelect: () =>
        setMeasurementSpec({
          title: 'Citeline Measurement Standard',
          engine,
          modelId: engine,
          sampleSize: 0,
          confidenceInterval: 'Wilson 95% interval',
          dateWindow,
          methodNote:
            'Every Citeline metric separates Mentioned, Recommended, and Cited-with-URL, and discloses exact model IDs and sample sizes.',
        }),
    },
  ];

  return (
    <>
      <AppShell
        activeDomain={activeDomain}
        domains={domains}
        onSelectDomain={setActiveDomain}
        engine={engine}
        onSelectEngine={setEngine}
        dateWindow={dateWindow}
        onSelectDateWindow={setDateWindow}
        freeChecksLeft={freeChecksLeft}
        freeChecksLimit={freeChecksLimit}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenByokModal={() => setByokOpen(true)}
        onExportShare={() => setShareOpen(true)}
      >
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/overview"
              element={
                <ProtectedRoute>
                  <OverviewPage
                    activeDomain={activeDomain}
                    freeChecksLeft={freeChecksLeft}
                    freeChecksLimit={10}
                    onRunStaticCheck={handleRunStaticCheck}
                    onInspectMeasurement={setMeasurementSpec}
                    onNavigateFix={() => navigate('/fix')}
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage onComplete={handleRunStaticCheck} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/prompts"
              element={
                <ProtectedRoute>
                  <PromptsPage
                    onInspectMeasurement={setMeasurementSpec}
                    onOpenByokModal={() => setByokOpen(true)}
                    onQuotaChanged={refreshQuotaAndByok}
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sources"
              element={
                <ProtectedRoute>
                  <SourcesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fix"
              element={
                <ProtectedRoute>
                  <FixPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit"
              element={
                <ProtectedRoute>
                  <AuditPage
                    freeChecksLeft={freeChecksLeft}
                    freeChecksLimit={freeChecksLimit}
                    onInspectMeasurement={setMeasurementSpec}
                    onExportShare={() => setShareOpen(true)}
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage onQuotaChanged={refreshQuotaAndByok} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminWatchdogPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AppShell>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        commands={commands}
      />

      <MeasurementDrawer
        spec={measurementSpec}
        onClose={() => setMeasurementSpec(null)}
      />

      <ShareExportModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        activeDomain={activeDomain}
      />

      {/* BYOK Modal */}
      {byokOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-ink/20"
          onClick={() => setByokOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Bring Your Own Gemini API Key"
        >
          <div
            className="w-full max-w-md bg-surface border border-line rounded-lg p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center space-x-2">
                <KeyRound className="w-4 h-4 text-signal stroke-[1.5]" />
                <h3 className="text-sm font-semibold text-ink">Bring Your Own Gemini Key</h3>
              </div>
              <button
                type="button"
                onClick={() => setByokOpen(false)}
                className="p-1 rounded-md text-muted hover:text-ink cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Paste your own Gemini or OpenAI-compatible key to run prompt tests on your own quota. Keys are encrypted at rest (AES-256-GCM), never logged, and never returned.
            </p>

            {byokStatus.configured && (
              <div className="bg-paper border border-line rounded-md p-2.5 flex items-center justify-between text-xs">
                <span>
                  Active: <code className="font-mono">{byokStatus.provider}</code> ({byokStatus.key_hint})
                </span>
                <button
                  type="button"
                  onClick={handleDeleteByok}
                  disabled={byokSaving}
                  className="text-signal-text hover:underline cursor-pointer"
                >
                  Remove key
                </button>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs text-muted">
                Provider
                <select
                  value={byokProvider}
                  onChange={(e) => setByokProvider(e.target.value as 'gemini' | 'openai_compatible')}
                  className="mt-1 w-full px-3 py-2 rounded-md border border-line bg-paper text-xs text-ink"
                >
                  <option value="gemini">Google Gemini (AI Studio)</option>
                  <option value="openai_compatible">OpenAI-compatible (OpenAI, Groq, OpenRouter)</option>
                </select>
              </label>

              {byokProvider === 'openai_compatible' && (
                <input
                  type="url"
                  value={byokBaseUrl}
                  onChange={(e) => setByokBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full px-3 py-2 rounded-md border border-line bg-paper text-xs font-mono text-ink focus:outline-none focus:border-signal"
                />
              )}

              <input
                type="password"
                value={byokKey}
                onChange={(e) => setByokKey(e.target.value)}
                placeholder="AIzaSy... or sk-..."
                className="w-full px-3 py-2 rounded-md border border-line bg-paper text-xs font-mono text-ink focus:outline-none focus:border-signal"
              />
            </div>

            {byokError && (
              <p role="alert" className="text-xs text-signal-text">
                {byokError}
              </p>
            )}

            <div className="flex items-center justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setByokOpen(false)}
                className="px-3 py-1.5 rounded-md border border-line text-xs text-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveByok}
                disabled={byokSaving || !byokKey.trim()}
                className="px-3 py-1.5 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
              >
                {byokSaving ? 'Validating…' : 'Validate & Encrypt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/r/:id" element={<ResultPage />} />
              <Route path="/s/:token" element={<SharedReportPage />} />
              <Route path="/demo" element={<DemoWorkspacePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/limits" element={<LimitsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/data-inventory" element={<DataInventoryPage />} />
              <Route path="/accessibility" element={<AccessibilityPage />} />
              <Route path="/changelog" element={<ChangelogPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/status" element={<StatusPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/styleguide" element={<StyleguidePage />} />
              <Route path="/*" element={<CitelineWorkspace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
