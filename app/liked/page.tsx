'use client';
import { useEffect, useState } from 'react';
import { TrackList } from '@/components/TrackList';
import { api } from '@/lib/api';
import type { Track } from '@/lib/types';
import { usePlayerStore } from '@/lib/audio/store';

export default function LikedPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const play = usePlayerStore((s) => s.play);

  const load = () => {
    api.listLikes().then((list) => {
      setTracks(list);
      setLikedIds(new Set(list.map((t) => t.videoId)));
    }).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const onToggleLike = async (t: Track) => {
    if (likedIds.has(t.videoId)) {
      await api.unlike(t.videoId);
    } else {
      await api.like(t as any);
    }
    load();
  };

  const onPlay = (t: Track, list: Track[]) => play(t, list);

  return (
    <div className="h-full flex flex-col p-6">
      <h1 className="text-2xl font-semibold text-[var(--text)] mb-6 flex items-center gap-2 shrink-0">
        <span className="text-[var(--danger)]">♥</span> Liked Songs
      </h1>
      <div className="flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col">
        <TrackList
          tracks={tracks}
          onPlay={onPlay}
          likedVideoIds={likedIds}
          onToggleLike={onToggleLike}
          emptyLabel="No liked songs yet."
          className="flex-1"
        />
      </div>
    </div>
  );
}