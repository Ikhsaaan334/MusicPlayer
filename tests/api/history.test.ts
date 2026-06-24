// tests/api/history.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = vi.hoisted(() => ({
  history: { record: vi.fn(), list: vi.fn() },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  playlists: {
    create: vi.fn(), list: vi.fn(), get: vi.fn(), rename: vi.fn(), remove: vi.fn(),
    addTrack: vi.fn(), removeTrack: vi.fn(), reorder: vi.fn(), getTracks: vi.fn(),
  },
}));
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listHistory } from '@/app/api/history/route';
import { POST as nowPlaying } from '@/app/api/now-playing/route';

describe('history API', () => {
  beforeEach(() => facade.history.list.mockReset());

  it('GET lists history', async () => {
    facade.history.list.mockReturnValue([{ videoId: 'v1' }]);
    const res = await listHistory();
    expect((await res.json()).history).toHaveLength(1);
  });
});

describe('now-playing API', () => {
  beforeEach(() => facade.history.record.mockReset());

  it('POST records a play event', async () => {
    const res = await nowPlaying(
      new Request('http://localhost/api/now-playing', {
        method: 'POST',
        body: JSON.stringify({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null }),
      }),
    );
    expect(res.status).toBe(200);
    expect(facade.history.record).toHaveBeenCalled();
  });

  it('POST 400 on missing fields', async () => {
    const res = await nowPlaying(
      new Request('http://localhost/api/now-playing', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(400);
  });
});
