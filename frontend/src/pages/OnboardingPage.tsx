import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, RefreshCw, X } from 'lucide-react';
import { createPrompt, suggestOnboardingPrompts } from '../lib/measureApi';

const ONBOARDING_STORAGE_KEY = 'citeline_onboarding_state';

interface OnboardingState {
  step: 1 | 2 | 3;
  brandName: string;
  siteUrl: string;
  competitors: string[];
  prompts: { id: string; text: string; selected: boolean }[];
  region: string;
  engines: string[];
}

const DEFAULT_PROMPTS = [
  'What is the best lightweight tool for tracking AI search mentions?',
  'Which free SEO audit tool checks if ChatGPT can read my site?',
  'How do indie founders check if Perplexity recommends their product?',
  'What are the best alternatives to Semrush for small sites?',
  'How do I add an llms.txt file and verify AI bots are not blocked?',
  'Which GEO tool shows confidence intervals instead of single-run scores?',
  'How can creators see which Reddit threads AI cites in my niche?',
  'What is the easiest way to test if Claude knows my pricing?',
  'Best free AI readiness checker without signing up',
  'How do small SaaS teams improve visibility in AI answers?',
];

const INITIAL_STATE: OnboardingState = {
  step: 1,
  brandName: 'Citeline Demo',
  siteUrl: 'https://crest.dxora.com',
  competitors: ['Otterly.AI', 'Peec AI'],
  prompts: DEFAULT_PROMPTS.map((text, idx) => ({
    id: `p-${idx + 1}`,
    text,
    selected: true,
  })),
  region: 'United States (English)',
  engines: ['gemini-3.1-flash-lite', 'static-audit'],
};

interface OnboardingPageProps {
  onComplete?: (siteUrl: string) => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const [state, setState] = useState<OnboardingState>(() => {
    try {
      const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      return raw ? { ...INITIAL_STATE, ...JSON.parse(raw) } : INITIAL_STATE;
    } catch {
      return INITIAL_STATE;
    }
  });
  const [newCompetitor, setNewCompetitor] = useState('');
  const [suggestSource, setSuggestSource] = useState<string>('template');
  const [suggesting, setSuggesting] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const handleLoadSuggestions = async () => {
    setSuggesting(true);
    try {
      const res = await suggestOnboardingPrompts({ brand_name: state.brandName || 'My Site' });
      setSuggestSource(res.source);
      setState((s) => ({
        ...s,
        prompts: res.suggestions.map((text, idx) => ({
          id: `p-${idx + 1}`,
          text,
          selected: true,
        })),
      }));
    } catch {
      setSuggestSource('template_fallback');
    } finally {
      setSuggesting(false);
    }
  };

  useEffect(() => {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const progressPct = Math.round((state.step / 3) * 100);
  const selectedPromptCount = state.prompts.filter((p) => p.selected).length;

  const handleAddCompetitor = () => {
    const trimmed = newCompetitor.trim();
    if (!trimmed || state.competitors.includes(trimmed)) return;
    setState((s) => ({ ...s, competitors: [...s.competitors, trimmed] }));
    setNewCompetitor('');
  };

  const handleFinish = async () => {
    setSaving(true);
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({ ...state, completed: true }));
    let hostname = 'crest.dxora.com';
    try {
      hostname = new URL(state.siteUrl).hostname;
    } catch {
      // ignore
    }
    const chosen = state.prompts.filter((p) => p.selected).slice(0, 10);
    await Promise.allSettled(
      chosen.map((p) =>
        createPrompt({
          domain: hostname,
          brand_name: state.brandName || hostname,
          prompt_text: p.text,
          competitors: state.competitors,
          region: state.region,
          mode: 'model_knowledge',
        })
      )
    );
    setSaving(false);
    onComplete?.(state.siteUrl);
    navigate('/overview');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header + Progress */}
      <div className="border-b border-line pb-5 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-muted">
          <span>STEP {state.step} OF 3</span>
          <span className="tabular-nums">{progressPct}% complete · saved automatically</span>
        </div>
        <div className="w-full h-1.5 bg-subtle rounded-full overflow-hidden border border-line">
          <div
            className="h-full bg-signal transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <h1 className="font-display text-3xl text-ink leading-tight pt-1">
          {state.step === 1 && 'Confirm your site and who you are compared against'}
          {state.step === 2 && 'Approve the buyer questions we will test'}
          {state.step === 3 && 'Pick your region and AI engines'}
        </h1>
        <p className="text-xs text-muted leading-relaxed">
          {state.step === 1 &&
            'Plain-language setup: tell us your site name and 2–3 similar tools or sites so we can compare mentions fairly.'}
          {state.step === 2 &&
            'These 10 sample questions reflect how real people ask AI for recommendations. Uncheck or edit any before continuing.'}
          {state.step === 3 &&
            'Placeholder engine settings: we only report engines we actually query, never guessed consumer UI ranks.'}
        </p>
      </div>

      {/* Step 1: Brand & Competitors */}
      {state.step === 1 && (
        <div className="bg-surface border border-line rounded-lg p-5 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-ink block mb-1">Brand or site name</span>
            <input
              type="text"
              value={state.brandName}
              onChange={(e) => setState((s) => ({ ...s, brandName: e.target.value }))}
              className="w-full px-3 py-2 rounded-md border border-line bg-paper text-sm text-ink focus:outline-none focus:border-signal"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink block mb-1">Website URL</span>
            <input
              type="url"
              value={state.siteUrl}
              onChange={(e) => setState((s) => ({ ...s, siteUrl: e.target.value }))}
              className="w-full px-3 py-2 rounded-md border border-line bg-paper text-sm font-mono text-ink focus:outline-none focus:border-signal"
            />
          </label>

          <div>
            <span className="text-xs font-medium text-ink block mb-1.5">
              Competitors to compare ({state.competitors.length})
            </span>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {state.competitors.map((comp) => (
                <span
                  key={comp}
                  className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-paper border border-line text-xs text-ink"
                >
                  <span>{comp}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setState((s) => ({
                        ...s,
                        competitors: s.competitors.filter((c) => c !== comp),
                      }))
                    }
                    className="text-muted hover:text-ink cursor-pointer"
                    aria-label={`Remove ${comp}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCompetitor}
                onChange={(e) => setNewCompetitor(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCompetitor();
                  }
                }}
                placeholder="Add another site or tool..."
                className="flex-1 px-3 py-1.5 rounded-md border border-line bg-paper text-xs text-ink focus:outline-none focus:border-signal"
              />
              <button
                type="button"
                onClick={handleAddCompetitor}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md border border-line bg-paper text-xs font-medium text-ink hover:border-line-strong cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Approve ~10 Suggested Prompts */}
      {state.step === 2 && (
        <div className="bg-surface border border-line rounded-lg divide-y divide-line">
          <div className="px-4 py-3 bg-paper/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink">
              Suggested buyer questions ({suggestSource === 'gemini' ? 'Tailored via Gemini' : 'Curated templates'})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleLoadSuggestions}
                disabled={suggesting}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-signal-text hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${suggesting ? 'animate-spin' : ''}`} />
                <span>{suggesting ? 'Suggesting…' : 'Refresh suggestions'}</span>
              </button>
              <span className="font-mono text-muted tabular-nums">
                {selectedPromptCount} of {state.prompts.length} selected
              </span>
            </div>
          </div>
          {state.prompts.map((p) => (
            <div key={p.id} className="px-4 py-2.5 flex items-center gap-3">
              <input
                type="checkbox"
                checked={p.selected}
                onChange={() =>
                  setState((s) => ({
                    ...s,
                    prompts: s.prompts.map((item) =>
                      item.id === p.id ? { ...item, selected: !item.selected } : item
                    ),
                  }))
                }
                aria-label={`Toggle prompt ${p.id}`}
                className="h-4 w-4 accent-[#E8471C] cursor-pointer"
              />
              <input
                type="text"
                value={p.text}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    prompts: s.prompts.map((item) =>
                      item.id === p.id ? { ...item, text: e.target.value } : item
                    ),
                  }))
                }
                className="flex-1 text-xs text-ink bg-transparent focus:outline-none focus:bg-paper px-2 py-1 rounded"
              />
            </div>
          ))}
        </div>
      )}

      {/* Step 3: Choose Region & Engines */}
      {state.step === 3 && (
        <div className="bg-surface border border-line rounded-lg p-5 space-y-5">
          <label className="block">
            <span className="text-xs font-medium text-ink block mb-1.5">Target region &amp; language</span>
            <select
              value={state.region}
              onChange={(e) => setState((s) => ({ ...s, region: e.target.value }))}
              className="w-full px-3 py-2 rounded-md border border-line bg-paper text-xs text-ink focus:outline-none focus:border-signal"
            >
              <option>United States (English)</option>
              <option>India (English)</option>
              <option>United Kingdom (English)</option>
              <option>Global (English)</option>
            </select>
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-ink block">
              Engines to include
            </span>
            {[
              { id: 'static-audit', label: 'Static AI Readiness Check', note: 'Free · 0 LLM calls' },
              { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite API', note: 'Hosted daily cap or BYOK' },
              { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite API', note: 'Fallback / BYOK' },
            ].map((eng) => {
              const checked = state.engines.includes(eng.id);
              return (
                <label
                  key={eng.id}
                  className="flex items-center justify-between p-3 rounded-md border border-line bg-paper/50 cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setState((s) => ({
                          ...s,
                          engines: checked
                            ? s.engines.filter((id) => id !== eng.id)
                            : [...s.engines, eng.id],
                        }))
                      }
                      className="h-4 w-4 accent-[#E8471C]"
                    />
                    <span className="text-xs font-medium text-ink">{eng.label}</span>
                  </div>
                  <span className="text-[11px] font-mono text-muted">{eng.note}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={state.step === 1}
          onClick={() =>
            setState((s) => ({ ...s, step: Math.max(1, s.step - 1) as 1 | 2 | 3 }))
          }
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-md border border-line bg-surface text-xs font-medium text-ink disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        {state.step < 3 ? (
          <button
            type="button"
            onClick={() =>
              setState((s) => ({ ...s, step: Math.min(3, s.step + 1) as 1 | 2 | 3 }))
            }
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={handleFinish}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving prompts…' : 'Finish & Go to Overview'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
