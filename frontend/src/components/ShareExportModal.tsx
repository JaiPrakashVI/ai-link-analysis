import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Link2,
  Printer,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  type ShareSnapshotItem,
  createShareSnapshot,
  downloadExportFile,
  listShares,
  revokeShareSnapshot,
} from '../lib/launchApi';

interface ShareExportModalProps {
  open: boolean;
  onClose: () => void;
  activeDomain: string;
}

export const ShareExportModal: React.FC<ShareExportModalProps> = ({
  open,
  onClose,
  activeDomain,
}) => {
  const [title, setTitle] = useState(`Citeline Report — ${activeDomain}`);
  const [expiresDays, setExpiresDays] = useState<string>('14');
  const [hideCompetitors, setHideCompetitors] = useState(false);
  const [hidePrivatePrompts, setHidePrivatePrompts] = useState(true);
  const [shares, setShares] = useState<ShareSnapshotItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [csvKind, setCsvKind] = useState<'prompts' | 'runs' | 'sources' | 'fixes' | 'referrals'>('prompts');

  useEffect(() => {
    if (!open) return;
    setTitle(`Citeline Report — ${activeDomain}`);
    listShares()
      .then(setShares)
      .catch(() => {
        // Ignore if not signed in
      });
  }, [open, activeDomain]);

  if (!open) return null;

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      const created = await createShareSnapshot({
        title: title.trim() || 'Citeline AI Visibility Report',
        expires_in_days: expiresDays === 'never' ? null : Number(expiresDays),
        hide_competitors: hideCompetitors,
        hide_private_prompts: hidePrivatePrompts,
      });
      setShares((prev) => [created, ...prev]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create share snapshot.');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (token: string) => {
    try {
      await revokeShareSnapshot(token);
      setShares((prev) => prev.filter((s) => s.token !== token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not revoke link.');
    }
  };

  const handleCopyLink = (token: string) => {
    const shareUrl = `${window.location.origin}/s/${token}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-ink/25 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share and Export Report"
    >
      <div
        className="w-full max-w-xl bg-surface border border-line rounded-lg p-5 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-signal stroke-[1.5]" />
            <h2 className="text-sm font-semibold text-ink">Share &amp; Export Report</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Create Frozen Public Share Link */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted">
            Create frozen public link (/s/:token)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="sm:col-span-2 block text-xs space-y-1">
              <span className="text-muted">Report title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="text-muted">Expires after</span>
              <select
                value={expiresDays}
                onChange={(e) => setExpiresDays(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
              >
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
                <option value="never">No expiry</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-ink">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hidePrivatePrompts}
                onChange={(e) => setHidePrivatePrompts(e.target.checked)}
              />
              <span>Hide private prompts</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hideCompetitors}
                onChange={(e) => setHideCompetitors(e.target.checked)}
              />
              <span>Hide competitor names</span>
            </label>
          </div>

          {/* What is included preview */}
          <div className="bg-paper border border-line rounded-md p-3 text-xs text-muted space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink">
              What is included in this frozen snapshot
            </div>
            <p>
              Includes a point-in-time copy of Overview rates with 95% Wilson ranges, public{' '}
              {hidePrivatePrompts ? '(non-private only)' : '(including private!)'} prompts,
              Source Stack domains, top fix items, and methodology notes.{' '}
              {hideCompetitors ? 'Competitor names are stripped.' : 'Competitor names are visible.'}{' '}
              Never includes your API keys, email, or account settings.
            </p>
          </div>

          {error && (
            <p role="alert" className="text-xs text-signal-text">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleCreate}
            disabled={creating}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{creating ? 'Freezing snapshot…' : 'Create frozen share link'}</span>
          </button>
        </section>

        {/* Active Shares List */}
        {shares.length > 0 && (
          <section className="space-y-2 border-t border-line pt-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted">
              Your active share links
            </h3>
            <ul className="space-y-2">
              {shares.map((s) => (
                <li
                  key={s.token}
                  className="bg-paper border border-line rounded-md p-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-ink truncate">{s.title}</div>
                    <div className="text-[11px] font-mono text-muted flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {s.view_count ?? 0} views
                      </span>
                      <span>·</span>
                      <span>
                        {s.expires_at ? `Expires ${s.expires_at.slice(0, 10)}` : 'No expiry'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(s.token)}
                      className="px-2 py-1 rounded border border-line bg-surface text-ink hover:border-line-strong inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedToken === s.token ? (
                        <Check className="w-3 h-3 text-good" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedToken === s.token ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevoke(s.token)}
                      aria-label={`Revoke ${s.title}`}
                      className="p-1.5 rounded border border-line text-signal-text hover:bg-surface cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Data Exports + Save as PDF */}
        <section className="space-y-2.5 border-t border-line pt-4">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted">
            Export files &amp; PDF
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => downloadExportFile('json')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line bg-paper text-ink hover:border-line-strong cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All JSON</span>
            </button>

            <div className="inline-flex items-center border border-line rounded bg-paper overflow-hidden">
              <select
                aria-label="Choose CSV table"
                value={csvKind}
                onChange={(e) => setCsvKind(e.target.value as any)}
                className="px-2 py-1.5 bg-paper text-xs text-ink border-r border-line"
              >
                <option value="prompts">Prompts CSV</option>
                <option value="runs">Runs CSV</option>
                <option value="sources">Sources CSV</option>
                <option value="fixes">Fix Queue CSV</option>
                <option value="referrals">AI Referrals CSV</option>
              </select>
              <button
                type="button"
                onClick={() => downloadExportFile('csv', csvKind)}
                className="px-2.5 py-1.5 text-ink hover:bg-surface inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line bg-paper text-ink hover:border-line-strong cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
