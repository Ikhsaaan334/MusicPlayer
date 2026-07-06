'use client';
import { useEffect, useState } from 'react';
import { TrackList } from '@/components/TrackList';
import { api } from '@/lib/api';
import type { Track } from '@/lib/types';
import { usePlayerStore } from '@/lib/audio/store';

export default function HistoryPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const play = usePlayerStore((s) => s.play);

  const load = () => {
    api.listHistory().then(setTracks).catch(() => {});
    api.listLikes().then(l => setLikedIds(new Set(l.map(t => t.videoId)))).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const onToggleLike = async (t: Track) => {
    if (likedIds.has(t.videoId)) {
      await api.unlike(t.videoId);
      setLikedIds(prev => {
        const next = new Set(prev);
        next.delete(t.videoId);
        return next;
      });
    } else {
      await api.like(t as any);
      setLikedIds(prev => {
        const next = new Set(prev);
        next.add(t.videoId);
        return next;
      });
    }
    load();
  };

  const onPlay = (t: Track, list: Track[]) => play(t, list);

  return (
    <div className="h-full flex flex-col p-6">
      <h1 className="text-2xl font-semibold text-[var(--text)] mb-6 flex items-center gap-2 shrink-0">
        <span className="text-[var(--text-muted)]">◷</span> Play History
      </h1>
      <TrackList
        tracks={tracks}
        onPlay={onPlay}
        likedVideoIds={likedIds}
        onToggleLike={onToggleLike}
        emptyLabel="No play history yet."
        className="flex-1 min-h-0"
      />
    </div>
  );
}