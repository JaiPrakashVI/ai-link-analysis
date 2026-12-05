import { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { UrlInput, type AuditHistoryItem } from './components/UrlInput';
import { TelemetryBar } from './components/TelemetryBar';
import { SeoAuditTab } from './components/SeoAuditTab';
import { GeoReadinessTab } from './components/GeoReadinessTab';
import { CompetitorsTab } from './components/CompetitorsTab';
import { QueriesTab } from './components/QueriesTab';
import { SeoStrategyTab } from './components/SeoStrategyTab';
import { ServicesTab } from './components/ServicesTab';
import { AudienceTab } from './components/AudienceTab';
import { computeSeoHealthReport, buildMarkdownReport } from './utils/seoScoring';
import type { LinkAnalysisResponse, ApiError } from './types';
import {
  FileCheck2,
  Cpu,
  Users2,
  SearchCode,
  KeyRound,
  BriefcaseBusiness,
  Target,
  AlertTriangle,
} from 'lucide-react';

type TabKey = 'audit' | 'geo' | 'competitors' | 'queries' | 'strategy' | 'services' | 'audience';

const DEFAULT_API_URL = 'https://ai-link-analysis-1.onrender.com';

export default function App() {
  const [apiUrl, setApiUrl] = useState<string>(() => {
    return localStorage.getItem('linkpulse_api_url') || DEFAULT_API_URL;
  });

  const [history, setHistory] = useState<AuditHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem('linkpulse_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');
  const [data, setData] = useState<LinkAnalysisResponse | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('audit');
  const [cmdOpen, setCmdOpen] = useState(false);

  const healthReport = useMemo(() => {
    if (!data) return null;
    return computeSeoHealthReport(data.technical_seo_audit);
  }, [data]);

  useEffect(() => {
    localStorage.setItem('linkpulse_api_url', apiUrl);
  }, [apiUrl]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('linkpulse_history');
  };

  const handleAnalyze = async (url: string) => {
    setIsLoading(true);
    setError(null);
    setCurrentUrl(url);

    try {
      const res = await fetch(`${apiUrl}/link-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const responseJson = await res.json();

      if (!res.ok) {
        setError({
          detail: responseJson.detail || 'Failed to complete link analysis.',
          error_code: responseJson.error_code || `HTTP_${res.status}`,
        });
        setData(null);
      } else {
        const typedResponse = responseJson as LinkAnalysisResponse;
        setData(typedResponse);
        setActiveTab('audit');

        const report = computeSeoHealthReport(typedResponse.technical_seo_audit);
        setHistory((prev) => {
          const next = [
            {
              url: typedResponse.website,
              brandName: typedResponse.brand.name,
              score: report.score,
            },
            ...prev.filter((item) => item.url !== typedResponse.website),
          ].slice(0, 5);
          localStorage.setItem('linkpulse_history', JSON.stringify(next));
          return next;
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Network connection error reaching backend server.';
      setError({
        detail: message,
        error_code: 'CLIENT_NETWORK_ERROR',
      });
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    if (currentUrl) {
      handleAnalyze(currentUrl);
    }
  };

  const commandItems: CommandItem[] = [
    ...(data
      ? ([
          { id: 'tab-audit', group: 'Navigation', label: 'Technical SEO Audit', hint: 'Diagnostics', onSelect: () => setActiveTab('audit') },
          { id: 'tab-geo', group: 'Navigation', label: 'GEO & AI Readiness Studio', hint: 'llms.txt · JSON-LD', onSelect: () => setActiveTab('geo') },
          { id: 'tab-comp', group: 'Navigation', label: 'Competitor Matrix', hint: `${data.analysis.competitor_analysis.competitors.length} peers`, onSelect: () => setActiveTab('competitors') },
          { id: 'tab-queries', group: 'Navigation', label: 'Target Search Queries', hint: `${data.analysis.target_search_queries.length} queries`, onSelect: () => setActiveTab('queries') },
          { id: 'tab-strategy', group: 'Navigation', label: 'SEO Strategy & SERP Simulator', hint: 'Title · Meta', onSelect: () => setActiveTab('strategy') },
          { id: 'tab-services', group: 'Navigation', label: 'Extracted Services', hint: `${data.analysis.top_services.length} items`, onSelect: () => setActiveTab('services') },
          { id: 'tab-audience', group: 'Navigation', label: 'Target Audience & ICP', hint: 'Demographics', onSelect: () => setActiveTab('audience') },
          {
            id: 'act-md',
            group: 'Actions',
            label: 'Export Markdown Audit Report',
            hint: '.md',
            onSelect: () => {
              if (!healthReport) return;
              const md = buildMarkdownReport(data, healthReport);
              const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${data.brand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-audit.md`;
              a.click();
              URL.revokeObjectURL(url);
            },
          },
        ] as CommandItem[])
      : []),
    { id: 'sample-crest', group: 'Sample Audits', label: 'Audit crest.dxora.com', hint: 'CREST', onSelect: () => handleAnalyze('https://crest.dxora.com') },
    { id: 'sample-stripe', group: 'Sample Audits', label: 'Audit stripe.com', hint: 'Stripe', onSelect: () => handleAnalyze('https://stripe.com') },
    { id: 'sample-linear', group: 'Sample Audits', label: 'Audit linear.app', hint: 'Linear', onSelect: () => handleAnalyze('https://linear.app') },
    { id: 'sample-vercel', group: 'Sample Audits', label: 'Audit vercel.com', hint: 'Vercel', onSelect: () => handleAnalyze('https://vercel.com') },
  ];

  const totalIssues = healthReport
    ? healthReport.criticalCount + healthReport.warningCount
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink-900">
      <Header
        apiUrl={apiUrl}
        setApiUrl={setApiUrl}
        activeDomain={data?.website || currentUrl || null}
        onOpenCommandPalette={() => setCmdOpen(true)}
      />

      <CommandPalette
        isOpen={cmdOpen}
        onClose={() => setCmdOpen(false)}
        items={commandItems}
      />

      {/* Architectural Grid Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 border-x border-rail/60 py-4 sm:py-6">
        <UrlInput
          onAnalyze={handleAnalyze}
          isLoading={isLoading}
          history={history}
          onClearHistory={handleClearHistory}
          compact={Boolean(data || isLoading)}
        />

        {/* Live Crawl / RAG Scan Line Loader */}
        {isLoading && (
          <div className="max-w-2xl mx-auto my-8 bg-surface rounded-xl border border-rail shadow-subtle overflow-hidden relative">
            <div className="px-5 py-3 border-b border-rail flex items-center justify-between bg-subtle/40">
              <span className="text-xs font-mono font-medium text-ink-900">
                SCANNING // {currentUrl}
              </span>
              <span className="text-[11px] font-mono text-orange-600">LIVE PIPELINE</span>
            </div>

            <div className="relative p-5 space-y-2.5 font-mono text-xs text-ink-600 overflow-hidden h-[150px]">
              {/* 1px Horizontal Scanning Hairline */}
              <div className="absolute inset-x-0 top-0 h-[1px] bg-orange-500 shadow-[0_0_8px_rgba(255,79,0,0.6)] animate-scanline pointer-events-none" />

              <div className="flex items-center justify-between">
                <span>01. DNS &amp; SSRF socket validation</span>
                <span className="text-jade-700">VERIFIED</span>
              </div>
              <div className="flex items-center justify-between">
                <span>02. DOM pre-extraction &amp; alt-tag audit</span>
                <span className="text-orange-500">PARSING</span>
              </div>
              <div className="flex items-center justify-between">
                <span>03. Semantic token distillation (&lt;=15k chars)</span>
                <span className="text-ink-400">QUEUED</span>
              </div>
              <div className="flex items-center justify-between">
                <span>04. Gemini structured synthesis &amp; schema check</span>
                <span className="text-ink-400">QUEUED</span>
              </div>
            </div>
          </div>
        )}

        {/* Error State Banner */}
        {error && !isLoading && (
          <div className="max-w-2xl mx-auto my-8 bg-surface rounded-xl border border-rose-200 shadow-subtle p-5">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0 border border-rose-200">
                <AlertTriangle className="w-4 h-4 stroke-[2]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <h3 className="text-sm font-semibold text-rose-950">Analysis Request Failed</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">
                    {error.error_code}
                  </span>
                </div>
                <p className="text-xs text-rose-800 leading-relaxed">{error.detail}</p>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Results Workspace */}
        {data && healthReport && !isLoading && (
          <div className="mt-4">
            <TelemetryBar
              metadata={data.metadata}
              brand={data.brand}
              website={data.website}
              onRefresh={handleRefresh}
              fullData={data}
              healthReport={healthReport}
            />

            {/* Sliding Track Navigation Tabs */}
            <div className="inline-flex items-center overflow-x-auto p-1 bg-subtle rounded-xl border border-rail mb-6 max-w-full no-scrollbar">
              <button
                onClick={() => setActiveTab('audit')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'audit'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5 text-orange-500" />
                <span>Technical Audit</span>
                {totalIssues > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-orange-50 text-orange-700 border border-orange-200 kpi-number">
                    {totalIssues}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('geo')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'geo'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-orange-500" />
                <span>GEO &amp; Schema</span>
              </button>

              <button
                onClick={() => setActiveTab('competitors')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'competitors'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <Users2 className="w-3.5 h-3.5 text-orange-500" />
                <span>Competitors ({data.analysis.competitor_analysis.competitors.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('queries')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'queries'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <SearchCode className="w-3.5 h-3.5 text-orange-500" />
                <span>Search Queries ({data.analysis.target_search_queries.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('strategy')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'strategy'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 text-orange-500" />
                <span>SEO &amp; SERP</span>
              </button>

              <button
                onClick={() => setActiveTab('services')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'services'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <BriefcaseBusiness className="w-3.5 h-3.5 text-orange-500" />
                <span>Services ({data.analysis.top_services.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('audience')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  activeTab === 'audience'
                    ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                    : 'text-ink-600 hover:text-ink-900 border border-transparent'
                }`}
              >
                <Target className="w-3.5 h-3.5 text-orange-500" />
                <span>Audience</span>
              </button>
            </div>

            {/* Active Tab Panel */}
            <div>
              {activeTab === 'audit' && <SeoAuditTab audit={data.technical_seo_audit} />}
              {activeTab === 'geo' && <GeoReadinessTab data={data} />}
              {activeTab === 'competitors' && (
                <CompetitorsTab data={data.analysis.competitor_analysis} />
              )}
              {activeTab === 'queries' && (
                <QueriesTab queries={data.analysis.target_search_queries} />
              )}
              {activeTab === 'strategy' && (
                <SeoStrategyTab
                  seo={data.analysis.seo_improvements}
                  currentTitle={data.technical_seo_audit.title}
                  currentMeta={data.technical_seo_audit.meta_description}
                  website={data.website}
                />
              )}
              {activeTab === 'services' && <ServicesTab services={data.analysis.top_services} />}
              {activeTab === 'audience' && (
                <AudienceTab audience={data.analysis.target_audience} />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-rail bg-surface py-4 text-xs text-ink-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-ink-900">LinkPulse</span>
            <span>·</span>
            <span>SEO &amp; GEO Intelligence Engine</span>
          </div>

          <div className="flex items-center space-x-4 text-ink-400 font-mono text-[11px]">
            <span>Press ⌘K for Commands</span>
            <span>·</span>
            <a
              href="https://ai-link-analysis-1.onrender.com/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-600 hover:underline font-medium"
            >
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
