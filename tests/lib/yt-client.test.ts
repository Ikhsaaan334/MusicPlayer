// tests/lib/yt-client.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// vi.mock is hoisted; use vi.hoisted to safely share the mock across the factory boundary.
const { ytdlMock } = vi.hoisted(() => ({ ytdlMock: vi.fn() }));

vi.mock('youtube-dl-exec', () => ({ default: ytdlMock }));

import { searchYouTube, extractAudioUrl } from '@/lib/yt/client';

describe('yt client', () => {
  beforeEach(() => ytdlMock.mockReset());

  it('search parses flat-playlist JSON into SearchResults, filters live', async () => {
    ytdlMock.mockResolvedValue({
      entries: [
        {
          id: 'v1', title: 'Song', uploader: 'Artist',
          thumbnails: [{ url: 'http://t/1' }], duration: 200, live_status: 'not_live',
        },
        {
          id: 'v2', title: 'LIVE', uploader: 'Artist2',
          thumbnails: [{ url: 'http://t/2' }], duration: null, live_status: 'is_live',
        },
      ],
    });
    const results = await searchYouTube('song', 10);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ videoId: 'v1', title: 'Song', artist: 'Artist', duration: 200 });
  });

  it('extractAudioUrl returns the first bestaudio url', async () => {
    ytdlMock.mockResolvedValue('https://cdn/audio.m4a\n');
    const url = await extractAudioUrl('v1');
    expect(url).toBe('https://cdn/audio.m4a');
  });

  it('extractAudioUrl throws when no url returned', async () => {
    ytdlMock.mockResolvedValue('\n');
    await expect(extractAudioUrl('v2')).rejects.toThrow();
  });
});
