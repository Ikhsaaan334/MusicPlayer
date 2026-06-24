// tests/api/search.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { searchMock } = vi.hoisted(() => ({ searchMock: vi.fn() }));
vi.mock('@/lib/yt/client', () => ({ searchYouTube: searchMock }));

import { GET } from '@/app/api/search/route';

describe('GET /api/search', () => {
  beforeEach(() => searchMock.mockReset());

  it('returns 400 when q missing', async () => {
    const res = await GET(new Request('http://localhost/api/search'));
    expect(res.status).toBe(400);
  });

  it('returns results array', async () => {
    searchMock.mockResolvedValue([
      { videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null },
    ]);
    const res = await GET(new Request('http://localhost/api/search?q=song'));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results).toHaveLength(1);
  });

  it('returns 500 on yt error', async () => {
    searchMock.mockRejectedValueOnce(new Error('boom'));
    const res = await GET(new Request('http://localhost/api/search?q=song'));
    expect(res.status).toBe(500);
  });
});
