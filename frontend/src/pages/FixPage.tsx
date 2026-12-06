import React, { useEffect, useState } from 'react';
import { Calendar, FlaskConical, Rocket, Wrench } from 'lucide-react';
import {
  type FixEventMarker,
  type FixQueueItem,
  evaluateExperimentRun,
  getFixQueue,
  updateFixStatus,
} from '../lib/insightApi';

export const FixPage: React.FC = () => {
  const [items, setItems] = useState<FixQueueItem[]>([]);
  const [markers, setMarkers] = useState<FixEventMarker[]>([]);
  const [formula, setFormula] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [expOpenId, setExpOpenId] = useState<string | null>(null);
  const [preK, setPreK] = useState(2);
  const [preN, setPreN] = useState(10);
  const [postK, setPostK] = useState(6);
  const [postN, setPostN] = useState(10);
  const [preDays, setPreDays] = useState(7);
  const [postDays, setPostDays] = useState(7);
  const [expResult, setExpResult] = useState<{ verdict_text: string; warnings: string[] } | null>(null);

  const load = async () => {
    try {
      const res = await getFixQueue();
      setItems(res.items || []);
      setMarkers(res.markers || []);
      setFormula(res.priority_formula || '');
    } catch {
      // ignore if offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatusChange = async (id: string, status: FixQueueItem['status']) => {
    await updateFixStatus(id, { status });
    await load();
  };

  const handleRunExperiment = async (markerId: string) => {
    const res = (await evaluateExperimentRun({
      fix_event_id: markerId,
      metric: 'mentioned',
      pre_k: preK,
      pre_n: preN,
      post_k: postK,
      post_n: postN,
      pre_days: preDays,
      post_days: postDays,
    })) as { result: { verdict_text: string; warnings: string[] } };
    setExpResult(res.result);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Fix · Transparent Priority Queue &amp; Experiments
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          What exact snippet or page change should you ship next?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Every fix comes from an audit failure, lost prompt, or wrong-fact check. Ship fixes to drop markers on your Overview trend chart and compare before/after honestly.
        </p>
        {formula && (
          <div className="mt-2 inline-block text-[11px] font-mono text-muted bg-surface border border-line rounded px-2.5 py-1">
            Priority formula: {formula}
          </div>
        )}
      </div>

      {/* Fix Queue */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-paper/60 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">Prioritized Action Queue</span>
          <span className="font-mono text-[11px] text-muted">{items.length} item(s)</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-muted">Loading fix queue…</div>
        ) : items.length === 0 ? (
          <div className="p-6 flex items-center gap-2.5 text-xs text-muted">
            <Wrench className="w-4 h-4 text-signal" />
            <span>Run a static audit or sample buyer prompts to populate your prioritized fix queue.</span>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((fx) => (
              <div key={fx.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-paper border border-line text-signal-text">
                        Priority {fx.priority_score}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-paper border border-line text-ink">
                        Effort: {fx.effort}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-paper border border-line text-muted uppercase">
                        {fx.source_kind}
                      </span>
                    </div>
                    <h2 className="text-sm font-semibold text-ink">{fx.title}</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${fx.title}`}
                      value={fx.status}
                      onChange={(e) => handleStatusChange(fx.id, e.target.value as FixQueueItem['status'])}
                      className="px-2 py-1 rounded border border-line bg-paper text-xs text-ink"
                    >
                      <option value="todo">To do</option>
                      <option value="in_progress">In progress</option>
                      <option value="shipped">Shipped</option>
                      <option value="dismissed">Dismissed</option>
                    </select>
                    {fx.status !== 'shipped' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(fx.id, 'shipped')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-signal-fill text-surface font-medium hover:bg-signal-hover cursor-pointer"
                      >
                        <Rocket className="w-3 h-3" />
                        <span>Mark shipped</span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-muted">{fx.why}</p>
                <div className="bg-paper border border-line rounded px-2.5 py-1.5 font-mono text-[11px] text-ink">
                  Evidence: {fx.evidence}
                </div>
                <div className="text-[11px] font-mono text-muted">
                  {fx.expected_effect}
                </div>
                {fx.snippet && (
                  <pre className="bg-paper border border-line rounded p-2.5 font-mono text-[11px] overflow-x-auto text-ink">
                    <code>{fx.snippet}</code>
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Shipped Markers & Honest Experiments */}
      <div className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Shipped Chart Markers &amp; Before/After Experiments ({markers.length})</h2>
        </div>

        {markers.length === 0 ? (
          <p className="text-xs text-muted">
            Click &ldquo;Mark shipped&rdquo; on any fix above to log a chart marker and compare pre/post runs with 95% Wilson intervals.
          </p>
        ) : (
          <div className="space-y-3">
            {markers.map((m) => (
              <div key={m.id} className="bg-paper border border-line rounded-md p-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-signal-text mr-2">{m.shipped_date}</span>
                    <span className="font-medium text-ink">{m.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpOpenId((prev) => (prev === m.id ? null : m.id))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-line bg-surface text-ink hover:border-signal cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Run before/after readout</span>
                  </button>
                </div>

                {expOpenId === m.id && (
                  <div className="border-t border-line pt-3 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      <label className="block space-y-1">
                        <span className="text-muted">Pre hits</span>
                        <input type="number" value={preK} onChange={(e) => setPreK(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-muted">Pre runs</span>
                        <input type="number" value={preN} onChange={(e) => setPreN(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-muted">Post hits</span>
                        <input type="number" value={postK} onChange={(e) => setPostK(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-muted">Post runs</span>
                        <input type="number" value={postN} onChange={(e) => setPostN(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-muted">Pre days</span>
                        <input type="number" value={preDays} onChange={(e) => setPreDays(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-muted">Post days</span>
                        <input type="number" value={postDays} onChange={(e) => setPostDays(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-line bg-surface font-mono" />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRunExperiment(m.id)}
                      className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium cursor-pointer"
                    >
                      Compute Honest Readout
                    </button>

                    {expResult && (
                      <div className="bg-surface border border-line rounded p-3 space-y-1">
                        <div className="font-medium text-ink">{expResult.verdict_text}</div>
                        {expResult.warnings.map((w, wi) => (
                          <div key={wi} className="text-[11px] text-watch-text">{w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
