// tests/lib/db-playlists.test.ts
import { describe, it, expect } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createPlaylistQueries } from '@/lib/db/playlists';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('playlist queries', () => {
  const db = makeDb();
  const playlists = createPlaylistQueries(db);
  const trackQ = createTrackQueries(db);

  it('creates and lists playlists', () => {
    const p = playlists.create('My List');
    expect(p.name).toBe('My List');
    const all = playlists.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.name).toBe('My List');
  });

  it('adds tracks preserving position, returns ordered', () => {
    const p = playlists.create('P');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const t2 = trackQ.upsert({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null, duration: null });
    playlists.addTrack(p.id, t1.id);
    playlists.addTrack(p.id, t2.id);
    const rows = playlists.getTracks(p.id);
    expect(rows.map((r) => r.videoId)).toEqual(['v1', 'v2']);
  });

  it('removes a track', () => {
    const p = playlists.create('P2');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    playlists.addTrack(p.id, t1.id);
    playlists.removeTrack(p.id, t1.id);
    expect(playlists.getTracks(p.id)).toHaveLength(0);
  });

  it('reorders by explicit position list', () => {
    const p = playlists.create('P3');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const t2 = trackQ.upsert({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null, duration: null });
    const t3 = trackQ.upsert({ videoId: 'v3', title: 'C', artist: 'X', thumbnail: null, duration: null });
    for (const t of [t1, t2, t3]) playlists.addTrack(p.id, t.id);
    playlists.reorder(p.id, [t3.id, t1.id, t2.id]);
    expect(playlists.getTracks(p.id).map((r) => r.videoId)).toEqual(['v3', 'v1', 'v2']);
  });

  it('renames a playlist', () => {
    const p = playlists.create('Old');
    playlists.rename(p.id, 'New');
    expect(playlists.get(p.id)?.name).toBe('New');
  });
});
