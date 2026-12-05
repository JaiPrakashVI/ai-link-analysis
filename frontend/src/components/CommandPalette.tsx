import React, { useEffect, useState } from 'react';
import { Search, ArrowRight, Globe, FileText, Layers } from 'lucide-react';

export interface CommandItem {
  id: string;
  group: 'Navigation' | 'Sample Audits' | 'Actions';
  label: string;
  hint?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  items: CommandItem[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, items }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.group.toLowerCase().includes(query.toLowerCase())
  );

  const groups: CommandItem['group'][] = ['Navigation', 'Actions', 'Sample Audits'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink-900/20 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface rounded-xl border border-rail shadow-ios-hover overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center px-3.5 py-2.5 border-b border-rail">
          <Search className="w-4 h-4 text-ink-400 mr-2.5 flex-shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, run audit, or export report..."
            className="w-full text-sm text-ink-900 placeholder-ink-400 bg-transparent focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-subtle border border-rail text-ink-500">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-400">No matching commands found.</div>
          ) : (
            groups.map((grp) => {
              const groupItems = filtered.filter((i) => i.group === grp);
              if (groupItems.length === 0) return null;
              return (
                <div key={grp}>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    {grp}
                  </div>
                  <div className="space-y-0.5">
                    {groupItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          item.onSelect();
                          onClose();
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-xs font-medium text-ink-800 hover:bg-subtle group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5">
                          {grp === 'Sample Audits' ? (
                            <Globe className="w-3.5 h-3.5 text-ink-400 group-hover:text-orange-500" />
                          ) : grp === 'Actions' ? (
                            <FileText className="w-3.5 h-3.5 text-ink-400 group-hover:text-orange-500" />
                          ) : (
                            <Layers className="w-3.5 h-3.5 text-ink-400 group-hover:text-orange-500" />
                          )}
                          <span>{item.label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {item.hint && (
                            <span className="font-mono text-[10px] text-ink-400">{item.hint}</span>
                          )}
                          <ArrowRight className="w-3 h-3 text-ink-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
