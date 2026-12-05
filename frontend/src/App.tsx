import { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { AppShell } from './components/primitives/AppShell';
import { CommandPalette, type PaletteCommand } from './components/primitives/CommandPalette';
import {
  MeasurementDrawer,
  type MeasurementSpec,
} from './components/primitives/MeasurementDrawer';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { StyleguidePage } from './pages/StyleguidePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { LandingPage } from './pages/LandingPage';
import { ResultPage } from './pages/ResultPage';
import { OverviewPage } from './pages/OverviewPage';
import { PromptsPage } from './pages/PromptsPage';
import { SourcesPage } from './pages/SourcesPage';
import { FixPage } from './pages/FixPage';
import { AuditPage } from './pages/AuditPage';
import { X, KeyRound } from 'lucide-react';

function CitelineWorkspace() {
  const navigate = useNavigate();
  const [domains, setDomains] = useState<string[]>(['No domain selected', 'crest.dxora.com']);
  const [activeDomain, setActiveDomain] = useState<string>('No domain selected');
  const [engine, setEngine] = useState<string>('gemini-3.1-flash-lite');
  const [dateWindow, setDateWindow] = useState<string>('7d');
  const [freeChecksLeft, setFreeChecksLeft] = useState<number>(10);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [measurementSpec, setMeasurementSpec] = useState<MeasurementSpec | null>(null);
  const [byokOpen, setByokOpen] = useState<boolean>(false);
  const [byokKey, setByokKey] = useState<string>('');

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
    { id: 'nav-prompts', group: 'Navigate', label: 'Prompts', hint: 'Mentioned · Cited', onSelect: () => navigate('/prompts') },
    { id: 'nav-sources', group: 'Navigate', label: 'Sources', hint: 'Source Stack', onSelect: () => navigate('/sources') },
    { id: 'nav-fix', group: 'Navigate', label: 'Fix', hint: 'Snippets & Schema', onSelect: () => navigate('/fix') },
    { id: 'nav-audit', group: 'Navigate', label: 'Audit', hint: 'Readiness & Rubric', onSelect: () => navigate('/audit') },
    { id: 'dom-crest', group: 'Domains', label: 'Switch to crest.dxora.com', onSelect: () => setActiveDomain('crest.dxora.com') },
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
        freeChecksLimit={10}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenByokModal={() => setByokOpen(true)}
        onExportShare={() => navigate('/audit')}
      >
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
                  freeChecksLimit={10}
                  onInspectMeasurement={setMeasurementSpec}
                  onExportShare={() => {
                    const payload = { domain: activeDomain, engine, dateWindow, exportedAt: new Date().toISOString() };
                    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `citeline-${activeDomain}-summary.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                />
              </ProtectedRoute>
            }
          />
        </Routes>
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
              Paste your own Google AI Studio key to run multi-sample prompt tests and drift checks using your own quota. Keys are never logged.
            </p>

            <input
              type="password"
              value={byokKey}
              onChange={(e) => setByokKey(e.target.value)}
              placeholder="AIzaSy... or AQ..."
              className="w-full px-3 py-2 rounded-md border border-line bg-paper text-xs font-mono text-ink focus:outline-none focus:border-signal"
            />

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
                onClick={() => setByokOpen(false)}
                className="px-3 py-1.5 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
              >
                Save Locally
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
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/r/:id" element={<ResultPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/styleguide" element={<StyleguidePage />} />
          <Route path="/*" element={<CitelineWorkspace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
