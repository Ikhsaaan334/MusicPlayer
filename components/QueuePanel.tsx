// components/QueuePanel.tsx
'use client';
import { GlassPanel } from './GlassPanel';
import { usePlayerStore } from '@/lib/audio/store';

export function QueuePanel() {
  const queue = usePlayerStore((s) => s.queue);
  return (
    <GlassPanel className="h-full p-3 overflow-hidden flex flex-col">
      <div className="text-sm text-[var(--text-muted)] mb-2 px-1 font-medium shrink-0">
        Queue ({queue.length})
      </div>
      <div className="flex flex-col overflow-y-auto flex-1 min-h-0">
        {queue.length === 0 && (
          <div className="text-xs text-[var(--text-muted)] px-1 py-4">Queue empty</div>
        )}
        {queue.map((t) => (
          <div key={t.id} className="text-sm px-1 py-1.5 truncate">
            <span className="text-[var(--accent)]">♪</span> {t.title}{' '}
            <span className="text-[var(--text-muted)]">— {t.artist}</span>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
