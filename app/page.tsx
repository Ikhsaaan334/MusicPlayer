'use client';
import { NowPlaying } from '@/components/NowPlaying';
import { usePlayerStore } from '@/lib/audio/store';

export default function Home() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  
  if (currentTrack) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <NowPlaying />
      </div>
    );
  }

  return (
    <div className="h-full flex items-center justify-center p-4">
      <div className="schale-panel p-12 max-w-md text-center">
        <h1 className="text-2xl font-semibold text-[var(--accent)] mb-4">▦ SCHALE.OS Music</h1>
        <p className="text-[var(--text-muted)]">
          Welcome to your personal YouTube music player.
          Use the search bar above to find tracks, or explore your library on the left.
        </p>
      </div>
    </div>
  );
}
