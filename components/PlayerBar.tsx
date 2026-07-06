// components/PlayerBar.tsx
'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, Shuffle, Volume2, Heart, ListPlus } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { usePlayerStore } from '@/lib/audio/store';
import { api } from '@/lib/api';
import { AddToPlaylistModal } from './AddToPlaylistModal';

function fmt(s: number) {
  if (!s) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
}

export function PlayerBar() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const isShuffled = usePlayerStore((s) => s.isShuffled);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);

  const [liked, setLiked] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  useEffect(() => {
    if (currentTrack) {
      api.listLikes().then(likes => {
        setLiked(likes.some(t => t.videoId === currentTrack.videoId));
      }).catch(() => {});
    } else {
      setLiked(false);
    }
  }, [currentTrack]);

  const onToggleLike = async () => {
    if (!currentTrack) return;
    if (liked) {
      await api.unlike(currentTrack.videoId);
      setLiked(false);
    } else {
      await api.like(currentTrack as any);
      setLiked(true);
    }
  };

  const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    setCurrentTime(t);
    const audio = document.querySelector('audio');
    if (audio) audio.currentTime = t;
  };

  return (
    <motion.div
      initial={{ y: 80 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <GlassPanel className="flex items-center gap-4 px-4 py-3">
        {/* Track info */}
        <div className="flex items-center gap-3 min-w-0 w-64">
          {currentTrack?.thumbnail && (
            <img
              src={currentTrack.thumbnail}
              alt=""
              className="w-10 h-10 rounded-[var(--radius)] object-cover shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate">
              {currentTrack?.title ?? 'Nothing playing'}
            </div>
            <div className="text-xs text-[var(--text-muted)] truncate">
              {currentTrack?.artist ?? '—'}
            </div>
          </div>
          {currentTrack && (
            <div className="flex items-center gap-1.5 shrink-0 px-2">
              <button 
                onClick={onToggleLike} 
                className={liked ? 'text-[var(--danger)]' : 'text-[var(--text-muted)] hover:text-[var(--text)] transition-colors'}
              >
                <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
              </button>
              <button 
                onClick={() => setAddModalOpen(true)} 
                className="text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                <ListPlus size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Transport */}
        <div className="flex items-center gap-2">
          <button onClick={prev} className="text-[var(--text-muted)] hover:text-[var(--text)] p-1">
            <SkipBack size={18} />
          </button>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={togglePlay}
            disabled={!currentTrack}
            className="text-[var(--accent)] hover:shadow-glow rounded-full p-2 border border-[var(--border)]"
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </motion.button>
          <button onClick={next} className="text-[var(--text-muted)] hover:text-[var(--text)] p-1">
            <SkipForward size={18} />
          </button>
        </div>

        {/* Seek bar */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-[var(--text-muted)] tabular-nums w-10 text-right">
            {fmt(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            value={currentTime}
            onChange={onSeek}
            disabled={!currentTrack}
            className="flex-1 accent-[var(--accent)]"
          />
          <span className="text-xs text-[var(--text-muted)] tabular-nums w-10">{fmt(duration)}</span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleShuffle}
            className={isShuffled ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'}
          >
            <Shuffle size={16} />
          </button>
          <button
            onClick={cycleRepeat}
            className={
              repeatMode !== 'off'
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }
          >
            {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
          <Volume2 size={16} className="text-[var(--text-muted)]" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-20 accent-[var(--accent)]"
          />
        </div>
      </GlassPanel>
      <AddToPlaylistModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        track={currentTrack}
      />
    </motion.div>
  );
}
