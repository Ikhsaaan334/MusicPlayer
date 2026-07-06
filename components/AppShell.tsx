// components/AppShell.tsx
'use client';
import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { QueuePanel } from './QueuePanel';
import { SearchBar } from './SearchBar';
import { ThemeToggle } from './ThemeToggle';
import { PlayerBar } from './PlayerBar';
import { ParticleField } from './ParticleField';
import { usePlayerStore } from '@/lib/audio/store';
import type { Track } from '@/lib/types';

export function AppShell({ children }: { children: ReactNode }) {
  const play = usePlayerStore((s) => s.play);
  const onPlay = (track: Track) => play(track, [track]);

  return (
    <div className="h-screen p-3 flex flex-col gap-3 relative overflow-hidden">
      {/* Fallback solid background */}
      <div className="fixed inset-0 -z-30 bg-[var(--bg-base)]" />
      
      {/* Video Background */}
      <video 
        src="/ba_pv5.mp4" 
        autoPlay 
        loop 
        muted 
        playsInline
        className="fixed inset-0 w-full h-full object-cover -z-20 blur-[6px] scale-105 opacity-90 dark:opacity-60 transition-opacity duration-500"
      />
      
      {/* Darkening overlay for readability */}
      <div className="fixed inset-0 -z-10 bg-black/10 dark:bg-black/40 pointer-events-none" />
      <ParticleField />
      <header className="flex items-center gap-4 shrink-0">
        <div className="text-[var(--accent)] font-semibold tracking-wide">▦ SCHALE MUSIC</div>
        <div className="flex-1 flex justify-center">
          <SearchBar onPlay={onPlay} />
        </div>
        <ThemeToggle />
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-[240px_1fr_280px] gap-3">
        <div className="h-full overflow-y-auto">
          <Sidebar />
        </div>
        <main className="h-full overflow-hidden">{children}</main>
        <div className="h-full overflow-hidden">
          <QueuePanel />
        </div>
      </div>

      <footer className="shrink-0">
        <PlayerBar />
      </footer>
    </div>
  );
}
