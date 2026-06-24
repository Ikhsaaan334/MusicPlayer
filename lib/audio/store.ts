// lib/audio/store.ts
import { create } from 'zustand';
import type { Track, RepeatMode, PlayerSource } from '@/lib/types';

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  sourceQueue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  source: PlayerSource;
  play: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  onTrackEnd: () => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setPlaying: (p: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  sourceQueue: [],
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  repeatMode: 'off',
  isShuffled: false,
  source: null,

  play: (track, queue) => {
    const list = queue ?? [track];
    const idx = list.findIndex((t) => t.videoId === track.videoId);
    const upcoming = idx >= 0 ? list.slice(idx + 1) : [];
    set({
      currentTrack: track,
      queue: upcoming,
      sourceQueue: list,
      isPlaying: true,
      currentTime: 0,
    });
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (p) => set({ isPlaying: p }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (d) => set({ duration: d }),
  seek: (_time) => {
    /* handled by audio element listener */
  },
  setVolume: (v) => set({ volume: v }),
  toggleShuffle: () => set((s) => ({ isShuffled: !s.isShuffled })),
  cycleRepeat: () =>
    set((s) => ({
      repeatMode: s.repeatMode === 'off' ? 'all' : s.repeatMode === 'all' ? 'one' : 'off',
    })),

  next: () => {
    const { queue } = get();
    if (queue.length === 0) {
      set({ currentTrack: null, isPlaying: false });
      return;
    }
    const [head, ...rest] = queue;
    set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
  },

  prev: () => {
    set({ currentTime: 0, isPlaying: true });
  },

  onTrackEnd: () => {
    const { repeatMode, queue, sourceQueue, currentTrack } = get();
    if (repeatMode === 'one' && currentTrack) {
      set({ currentTime: 0, isPlaying: true });
      return;
    }
    if (queue.length > 0) {
      const [head, ...rest] = queue;
      set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
      return;
    }
    if (repeatMode === 'all' && sourceQueue.length > 0 && currentTrack) {
      const idx = sourceQueue.findIndex((t) => t.videoId === currentTrack.videoId);
      const loop = idx >= 0 ? sourceQueue.slice(idx + 1) : sourceQueue;
      if (loop.length === 0) {
        const [first, ...rest] = sourceQueue;
        set({ currentTrack: first, queue: rest, currentTime: 0, isPlaying: true });
      } else {
        const [head, ...rest] = loop;
        set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
      }
      return;
    }
    set({ currentTrack: null, isPlaying: false });
  },
}));
