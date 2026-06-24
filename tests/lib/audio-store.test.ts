// tests/lib/audio-store.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { usePlayerStore } from '@/lib/audio/store';
import type { Track } from '@/lib/types';

const t = (videoId: string): Track => ({
  id: videoId, videoId, title: `T${videoId}`, artist: 'A', thumbnail: null, duration: 100,
});

describe('player store', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentTrack: null, queue: [], sourceQueue: [], isPlaying: false, currentTime: 0, duration: 0,
      volume: 1, repeatMode: 'off', isShuffled: false, source: null,
    });
  });

  it('play sets current track + queue', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2')]);
    const s = usePlayerStore.getState();
    expect(s.currentTrack?.videoId).toBe('v1');
    expect(s.queue.map((q) => q.videoId)).toEqual(['v2']);
    expect(s.isPlaying).toBe(true);
  });

  it('onTrackEnd replays when repeat one', () => {
    usePlayerStore.setState({ repeatMode: 'one', currentTrack: t('v1') });
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v1');
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('onTrackEnd advances queue', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2'), t('v3')]);
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v2');
    expect(usePlayerStore.getState().queue.map((q) => q.videoId)).toEqual(['v3']);
  });

  it('onTrackEnd stops when queue empty + repeat off', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1')]);
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack).toBeNull();
    expect(usePlayerStore.getState().isPlaying).toBe(false);
  });

  it('onTrackEnd loops when repeat all and at end', () => {
    usePlayerStore.setState({ repeatMode: 'all' });
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2')]);
    usePlayerStore.getState().onTrackEnd(); // -> v2
    usePlayerStore.getState().onTrackEnd(); // -> loop back to v1
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v1');
  });

  it('next skips to queue head', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2')]);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v2');
  });

  it('cycleRepeat goes off -> all -> one -> off', () => {
    expect(usePlayerStore.getState().repeatMode).toBe('off');
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('all');
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('one');
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('off');
  });
});
