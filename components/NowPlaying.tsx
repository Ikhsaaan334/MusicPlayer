// components/NowPlaying.tsx
'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassPanel } from './GlassPanel';
import { Waveform } from './Waveform';
import { usePlayerStore } from '@/lib/audio/store';

export function NowPlaying() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    setAudioEl(document.querySelector('audio'));
  }, []);

  return (
    <GlassPanel glow={isPlaying} className="flex flex-col items-center gap-6 p-8 max-w-lg mx-auto">
      <motion.div
        animate={isPlaying ? { scale: [1, 1.02, 1] } : { scale: 1 }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="w-48 h-48 rounded-[var(--radius)] overflow-hidden border border-[var(--border)] shadow-panel"
      >
        {currentTrack?.thumbnail ? (
          <img src={currentTrack.thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-[var(--bg-glass)] flex items-center justify-center text-[var(--text-muted)] text-4xl">
            ♪
          </div>
        )}
      </motion.div>
      <div className="text-center">
        <div className="text-xl font-medium">{currentTrack?.title ?? '—'}</div>
        <div className="text-[var(--text-muted)]">{currentTrack?.artist ?? ''}</div>
      </div>
      <Waveform audioEl={audioEl} />
    </GlassPanel>
  );
}
