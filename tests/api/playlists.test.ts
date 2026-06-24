// tests/api/playlists.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = vi.hoisted(() => ({
  playlists: {
    create: vi.fn(),
    list: vi.fn(),
    get: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
    addTrack: vi.fn(),
    removeTrack: vi.fn(),
    reorder: vi.fn(),
    getTracks: vi.fn(),
  },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  history: { record: vi.fn(), list: vi.fn() },
}));
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listPlaylists, POST as createPlaylist } from '@/app/api/playlists/route';

const pl = { id: 'p1', name: 'P', createdAt: 0, updatedAt: 0, coverUrl: null, trackCount: 0 };

describe('playlists API', () => {
  beforeEach(() => {
    facade.playlists.list.mockReset();
    facade.playlists.create.mockReset();
  });

  it('GET lists playlists', async () => {
    facade.playlists.list.mockReturnValue([pl]);
    const res = await listPlaylists();
    expect(res.status).toBe(200);
    expect((await res.json()).playlists).toHaveLength(1);
  });

  it('POST creates a playlist', async () => {
    facade.playlists.create.mockReturnValue({ ...pl, name: 'New' });
    const res = await createPlaylist(
      new Request('http://localhost/api/playlists', {
        method: 'POST',
        body: JSON.stringify({ name: 'New' }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).name).toBe('New');
  });

  it('POST 400 when name missing', async () => {
    const res = await createPlaylist(
      new Request('http://localhost/api/playlists', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(400);
  });
});
