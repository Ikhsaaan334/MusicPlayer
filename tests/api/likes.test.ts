// tests/api/likes.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = vi.hoisted(() => ({
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  playlists: {
    create: vi.fn(), list: vi.fn(), get: vi.fn(), rename: vi.fn(), remove: vi.fn(),
    addTrack: vi.fn(), removeTrack: vi.fn(), reorder: vi.fn(), getTracks: vi.fn(),
  },
  history: { record: vi.fn(), list: vi.fn() },
}));
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listLikes, POST as likeTrack } from '@/app/api/likes/route';
import { DELETE as unlikeTrack } from '@/app/api/likes/[videoId]/route';

describe('likes API', () => {
  beforeEach(() => {
    facade.likes.list.mockReset();
    facade.likes.like.mockReset();
    facade.likes.unlike.mockReset();
  });

  it('GET lists liked', async () => {
    facade.likes.list.mockReturnValue([{ videoId: 'v1' }]);
    const res = await listLikes();
    expect((await res.json()).likes).toHaveLength(1);
  });

  it('POST likes a track', async () => {
    const res = await likeTrack(
      new Request('http://localhost/api/likes', {
        method: 'POST',
        body: JSON.stringify({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null }),
      }),
    );
    expect(res.status).toBe(200);
    expect(facade.likes.like).toHaveBeenCalled();
  });

  it('DELETE unlikes', async () => {
    const res = await unlikeTrack(new Request('http://localhost'), {
      params: Promise.resolve({ videoId: 'v1' }),
    });
    expect(res.status).toBe(200);
    expect(facade.likes.unlike).toHaveBeenCalledWith('v1');
  });
});
