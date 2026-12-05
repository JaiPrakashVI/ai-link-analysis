import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { ArrowRight, Search, Compass, Globe, SlidersHorizontal } from 'lucide-react';

export interface PaletteCommand {
  id: string;
  group: 'Navigate' | 'Domains' | 'Actions';
  label: string;
  hint?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: PaletteCommand[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  commands,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const groups: PaletteCommand['group'][] = ['Navigate', 'Domains', 'Actions'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink/20"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg bg-surface rounded-lg border border-line overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Citeline Command Menu" className="w-full">
          <div className="flex items-center px-3.5 py-2.5 border-b border-line">
            <Search className="w-4 h-4 text-muted mr-2.5 flex-shrink-0 stroke-[1.5]" />
            <Command.Input
              autoFocus
              placeholder="Jump to screen, switch domain, or run check..."
              className="w-full text-sm text-ink placeholder:text-muted bg-transparent focus:outline-none"
            />
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-subtle border border-line text-muted">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-muted">
              No matching commands found.
            </Command.Empty>

            {groups.map((group) => {
              const items = commands.filter((c) => c.group === group);
              if (items.length === 0) return null;
              return (
                <Command.Group
                  key={group}
                  heading={group}
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
                >
                  {items.map((item) => (
                    <Command.Item
                      key={item.id}
                      value={`${item.group} ${item.label} ${item.hint || ''}`}
                      onSelect={() => {
                        item.onSelect();
                        onOpenChange(false);
                      }}
                      className="flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-ink cursor-pointer aria-selected:bg-subtle data-[selected=true]:bg-subtle group"
                    >
                      <div className="flex items-center space-x-2.5">
                        {group === 'Navigate' ? (
                          <Compass className="w-3.5 h-3.5 text-muted group-aria-selected:text-signal stroke-[1.5]" />
                        ) : group === 'Domains' ? (
                          <Globe className="w-3.5 h-3.5 text-muted group-aria-selected:text-signal stroke-[1.5]" />
                        ) : (
                          <SlidersHorizontal className="w-3.5 h-3.5 text-muted group-aria-selected:text-signal stroke-[1.5]" />
                        )}
                        <span className="font-medium">{item.label}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {item.hint && (
                          <span className="font-mono text-[10px] text-muted">{item.hint}</span>
                        )}
                        <ArrowRight className="w-3 h-3 text-muted opacity-0 group-aria-selected:opacity-100 transition-opacity" />
                      </div>
                    </Command.Item>
                  ))}
                </Command.Group>
              );
            })}
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
