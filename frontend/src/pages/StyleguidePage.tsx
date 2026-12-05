import React, { useState } from 'react';
import {
  Button,
  Input,
  Textarea,
  Select,
  StatusChip,
  Badge,
  ProgressMeter,
  Skeleton,
  EmptyState,
} from '../components/primitives/UiPrimitives';
import { KpiStrip } from '../components/primitives/KpiStrip';
import { MeasurementDrawer, type MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { CommandPalette, type PaletteCommand } from '../components/primitives/CommandPalette';
import { ChevronDown, Info, X } from 'lucide-react';

const SAMPLE_ROWS = [
  { prompt: 'Best free AI readiness checker', mentioned: '72% (±11%)', cited: '40% (±13%)', n: 15 },
  { prompt: 'Alternatives to Semrush for indie sites', mentioned: '53% (±14%)', cited: '27% (±12%)', n: 15 },
  { prompt: 'How to verify robots.txt for GPTBot', mentioned: '80% (±10%)', cited: '60% (±13%)', n: 15 },
];

export const StyleguidePage: React.FC = () => {
  const [switchOn, setSwitchOn] = useState(true);
  const [checked, setChecked] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'tokens' | 'states'>('overview');
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [drawerSpec, setDrawerSpec] = useState<MeasurementSpec | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const commands: PaletteCommand[] = [
    { id: 'sg-1', group: 'Actions', label: 'Show sample toast', onSelect: () => setToastOpen(true) },
    { id: 'sg-2', group: 'Actions', label: 'Open sample dialog', onSelect: () => setDialogOpen(true) },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
              Citeline Design System · /styleguide
            </div>
            <h1 className="font-display text-4xl text-ink leading-tight">
              Editorial Instrument Primitives &amp; States
            </h1>
            <p className="text-xs text-muted mt-1">
              Every primitive verified across default, hover, focus-visible, disabled, loading, and error states.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setPaletteOpen(true)}>
            Open Command Palette (⌘K)
          </Button>
        </div>

        {/* 1. Buttons */}
        <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">Buttons (All States)</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Default Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" disabled>Disabled</Button>
            <Button variant="primary" loading>Loading</Button>
            <Button variant="secondary" error>Error State</Button>
          </div>
        </section>

        {/* 2. Form Controls (Input, Textarea, Select, Checkbox, Switch) */}
        <section className="bg-surface border border-line rounded-lg p-5 space-y-5">
          <h2 className="text-sm font-semibold text-ink">Form Controls (Default, Disabled, Error)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sg-input-default" className="text-xs font-medium text-ink block">Input (Default)</label>
              <Input id="sg-input-default" placeholder="https://yoursite.com" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="sg-input-disabled" className="text-xs font-medium text-ink block">Input (Disabled)</label>
              <Input id="sg-input-disabled" placeholder="Disabled input" disabled />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="sg-input-error" className="text-xs font-medium text-ink block">Input (Error)</label>
              <Input id="sg-input-error" defaultValue="ftp://invalid" error="Use https://" />
              <span className="text-[11px] text-signal-text">Enter a valid https:// URL.</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sg-textarea" className="text-xs font-medium text-ink block">Textarea</label>
              <Textarea id="sg-textarea" rows={2} placeholder="Paste brand facts..." />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="sg-select" className="text-xs font-medium text-ink block">Select</label>
              <Select id="sg-select" defaultValue="gemini">
                <option value="gemini">Gemini 3.1 Flash-Lite</option>
                <option value="static">Static Audit Only</option>
              </Select>
              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setChecked(e.target.checked)}
                    className="h-4 w-4 accent-[#E8471C]"
                  />
                  <span>Checkbox</span>
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={switchOn}
                  aria-label="Toggle sample switch"
                  onClick={() => setSwitchOn((v) => !v)}
                  className={`inline-flex items-center h-5 w-9 rounded-full border transition-colors px-0.5 cursor-pointer ${
                    switchOn ? 'bg-signal-fill border-signal-fill justify-end' : 'bg-subtle border-line justify-start'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-surface" />
                </button>
                <span className="text-xs text-muted">Switch: {switchOn ? 'On' : 'Off'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Tabs, Tooltip, Popover, Dropdown, Dialog, Drawer, Toast */}
        <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">
            Tabs, Tooltip, Popover, Dropdown, Dialog, Drawer &amp; Toast
          </h2>

          {/* Tabs */}
          <div className="inline-flex p-1 bg-paper border border-line rounded-md gap-1">
            {(['overview', 'tokens', 'states'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(t)}
                className={`px-3 py-1 rounded-sm text-xs font-medium capitalize cursor-pointer ${
                  activeTab === t ? 'bg-surface border border-line text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Tooltip */}
            <div className="relative group inline-block">
              <Button variant="secondary">
                <Info className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Hover Tooltip</span>
              </Button>
              <div className="hidden group-hover:block absolute left-0 bottom-full mb-1.5 w-48 p-2 rounded-md bg-ink text-surface text-[11px] z-20">
                Wilson 95% confidence interval for small sample counts.
              </div>
            </div>

            {/* Popover */}
            <div className="relative">
              <Button variant="secondary" onClick={() => setPopoverOpen((v) => !v)}>
                Toggle Popover
              </Button>
              {popoverOpen && (
                <div className="absolute left-0 mt-1.5 w-60 p-3 rounded-md bg-surface border border-line text-xs text-muted z-20">
                  <div className="font-semibold text-ink mb-1">Daily Quota Info</div>
                  Hosted checks reset daily at midnight Pacific Time.
                </div>
              )}
            </div>

            {/* Dropdown */}
            <div className="relative">
              <Button variant="secondary" onClick={() => setDropdownOpen((v) => !v)}>
                <span>Dropdown</span>
                <ChevronDown className="w-3.5 h-3.5 stroke-[1.5]" />
              </Button>
              {dropdownOpen && (
                <div className="absolute left-0 mt-1.5 w-44 p-1 rounded-md bg-surface border border-line text-xs z-20">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(false)}
                    className="w-full text-left px-2.5 py-1.5 rounded-sm hover:bg-subtle cursor-pointer"
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(false)}
                    className="w-full text-left px-2.5 py-1.5 rounded-sm hover:bg-subtle cursor-pointer"
                  >
                    Export JSON
                  </button>
                </div>
              )}
            </div>

            <Button variant="secondary" onClick={() => setDialogOpen(true)}>
              Open Dialog
            </Button>

            <Button
              variant="secondary"
              onClick={() =>
                setDrawerSpec({
                  title: 'Styleguide Sample Metric',
                  engine: 'Gemini 3.1',
                  modelId: 'gemini-3.1-flash-lite',
                  sampleSize: 15,
                  confidenceInterval: '±11% (Wilson 95%)',
                  dateWindow: 'Last 7 days',
                  methodNote: 'Demonstrates the MeasurementDrawer primitive.',
                })
              }
            >
              Open Drawer
            </Button>

            <Button variant="primary" onClick={() => setToastOpen(true)}>
              Trigger Toast
            </Button>
          </div>
        </section>

        {/* 4. Metric Tile (KpiStrip), Status Chips, Badges, Progress, Skeleton, Empty State */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-ink">Metric Tiles (KpiStrip) &amp; Feedback</h2>
          <KpiStrip
            cells={[
              {
                id: 'sg-kpi-1',
                label: 'Readiness Score',
                value: '84 / 100',
                sublabel: 'Static rubric v1.0',
                delta: { text: '+6 pts (significant)', isSignificant: true, direction: 'up' },
                measurement: {
                  title: 'Static Readiness',
                  engine: 'Static Audit',
                  modelId: 'deterministic-rubric-v1',
                  sampleSize: 1,
                  confidenceInterval: 'Deterministic',
                  dateWindow: 'Today',
                  methodNote: 'Zero LLM calls.',
                },
              },
              {
                id: 'sg-kpi-2',
                label: 'Recommended Rate',
                value: '62%',
                sublabel: '±8% · 15 runs',
                delta: { text: '+3% (noise)', isSignificant: false, direction: 'flat' },
                measurement: {
                  title: 'Recommended Rate',
                  engine: 'Gemini 3.1',
                  modelId: 'gemini-3.1-flash-lite',
                  sampleSize: 15,
                  confidenceInterval: '±8% (Wilson 95%)',
                  dateWindow: 'Last 7 days',
                  methodNote: 'Noise-gated delta.',
                },
              },
            ]}
            onInspectMeasurement={setDrawerSpec}
          />

          <div className="bg-surface border border-line rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status="good" label="Allowed (OAI-SearchBot)" />
              <StatusChip status="watch" label="Inside noise band" />
              <StatusChip status="action" label="Missing JSON-LD" />
              <StatusChip status="neutral" label="Not sampled" />
              <Badge>n=15 runs</Badge>
              <Badge>Effort: S</Badge>
            </div>
            <ProgressMeter value={67} label="Onboarding progress" />
            <div className="grid grid-cols-3 gap-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
            <EmptyState
              title="No prompts tracked yet"
              description="Add 5–10 buyer questions to start measuring Mentioned, Recommended, and Cited rates."
              action={<Button variant="primary">Add Prompts</Button>}
            />
          </div>
        </section>

        {/* 5. Sticky Header Table (Cards on Mobile) */}
        <section className="bg-surface border border-line rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-line text-xs font-semibold text-ink">
            Responsive Table (Sticky Header Desktop / Card Layout Mobile)
          </div>
          <div className="hidden sm:block max-h-48 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-paper border-b border-line text-[10px] font-mono uppercase text-muted">
                <tr>
                  <th className="py-2.5 px-4">Prompt</th>
                  <th className="py-2.5 px-4">Mentioned</th>
                  <th className="py-2.5 px-4">Cited</th>
                  <th className="py-2.5 px-4">Sample</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {SAMPLE_ROWS.map((r) => (
                  <tr key={r.prompt}>
                    <td className="py-2.5 px-4 font-medium text-ink">{r.prompt}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{r.mentioned}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{r.cited}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">n={r.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sm:hidden divide-y divide-line">
            {SAMPLE_ROWS.map((r) => (
              <div key={r.prompt} className="p-3.5 space-y-1 text-xs">
                <div className="font-semibold text-ink">{r.prompt}</div>
                <div className="font-mono text-[11px] text-muted tabular-nums">
                  Mentioned {r.mentioned} · Cited {r.cited} · n={r.n}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Dialog */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-ink/20"
          onClick={() => setDialogOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm bg-surface border border-line rounded-lg p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Confirm action</h3>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="p-1 text-muted hover:text-ink cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted">Sample modal dialog using hairline borders.</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setDialogOpen(false)}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastOpen && (
        <div className="fixed bottom-4 right-4 z-50 bg-ink text-surface px-4 py-2.5 rounded-md text-xs flex items-center gap-3 border border-line">
          <span>Saved snippet to clipboard.</span>
          <button
            type="button"
            onClick={() => setToastOpen(false)}
            className="text-surface/70 hover:text-surface cursor-pointer"
            aria-label="Dismiss toast"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <MeasurementDrawer spec={drawerSpec} onClose={() => setDrawerSpec(null)} />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} />
    </div>
  );
};
