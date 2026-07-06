// components/TrackList.tsx
'use client';
import { motion } from 'framer-motion';
import { TrackRow } from './TrackRow';
import { GlassPanel } from './GlassPanel';
import { cn } from '@/lib/cn';
import type { Track } from '@/lib/types';

interface TrackListProps {
  tracks: Track[];
  onPlay: (track: Track, list: Track[]) => void;
  likedVideoIds?: Set<string>;
  onToggleLike?: (track: Track) => void;
  onRemove?: (track: Track) => void;
  emptyLabel?: string;
  className?: string;
}

export function TrackList({
  tracks,
  onPlay,
  likedVideoIds,
  onToggleLike,
  onRemove,
  emptyLabel = 'No tracks',
  className,
}: TrackListProps) {
  if (tracks.length === 0) {
    return (
      <GlassPanel className={cn('text-center text-[var(--text-muted)] py-12', className)}>
        {emptyLabel}
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className={cn('p-0 overflow-hidden flex h-full flex-col', className)}>
      <motion.div
        className="flex-1 overflow-y-auto divide-y divide-[var(--border)]/30"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.04 } } }}
      >
        {tracks.map((track) => (
          <motion.div
            key={track.id}
            variants={{
              hidden: { opacity: 0, y: 8 },
              show: { opacity: 1, y: 0 },
            }}
          >
            <TrackRow
              track={track}
              onPlay={(t) => onPlay(t, tracks)}
              liked={likedVideoIds?.has(track.videoId)}
              onToggleLike={onToggleLike}
              onRemove={onRemove}
            />
          </motion.div>
        ))}
      </motion.div>
    </GlassPanel>
  );
}
