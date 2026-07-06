// lib/audio/AudioController.tsx
'use client';
import { useEffect, useRef } from 'react';
import { usePlayerStore } from './store';
import { api } from '@/lib/api';

export function AudioController() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const onTrackEnd = usePlayerStore((s) => s.onTrackEnd);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const ref = useRef<HTMLAudioElement>(null);
  const retries = useRef(0);

  // load source when track changes
  useEffect(() => {
    const el = ref.current;
    if (!el || !currentTrack) return;
    retries.current = 0;
    // Use local file if downloaded, otherwise stream from YouTube
    if (currentTrack.is_downloaded && currentTrack.local_path) {
      // local_path is like "/downloads/file.m4a"
      el.src = currentTrack.local_path;
    } else {
      el.src = api.streamUrl(currentTrack.videoId);
    }
    el.currentTime = 0;
    el.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
    api.nowPlaying(currentTrack).catch(() => {});
  }, [currentTrack?.videoId, currentTrack?.local_path, currentTrack?.is_downloaded]);

  // play/pause sync
  useEffect(() => {
    const el = ref.current;
    if (!el || !currentTrack) return;
    if (isPlaying) el.play().catch(() => {});
    else el.pause();
  }, [isPlaying, currentTrack]);

  // volume sync
  useEffect(() => {
    if (ref.current) ref.current.volume = volume;
  }, [volume]);

  const onError = () => {
    if (retries.current < 1) {
      retries.current += 1;
      const el = ref.current;
      if (el) {
        el.load();
        el.play().catch(() => togglePlay());
      }
    } else {
      retries.current = 0;
      onTrackEnd();
    }
  };

  return (
    <audio
      ref={ref}
      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
      onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
      onEnded={onTrackEnd}
      onError={onError}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      hidden
    />
  );
}
