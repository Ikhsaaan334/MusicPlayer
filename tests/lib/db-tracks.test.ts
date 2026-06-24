// tests/lib/db-tracks.test.ts
import { describe, it, expect } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('track queries', () => {
  const db = makeDb();
  const queries = createTrackQueries(db);

  it('upserts a track by videoId', () => {
    const t1 = queries.upsert({
      videoId: 'abc',
      title: 'Song',
      artist: 'Artist',
      thumbnail: 'http://t',
      duration: 180,
    });
    expect(t1.videoId).toBe('abc');

    const t2 = queries.upsert({
      videoId: 'abc',
      title: 'Song (Remix)',
      artist: 'Artist',
      thumbnail: null,
      duration: 200,
    });
    expect(t2.id).toBe(t1.id);
    expect(t2.title).toBe('Song (Remix)');
  });

  it('finds a track by videoId', () => {
    queries.upsert({ videoId: 'xyz', title: 'T', artist: 'A', thumbnail: null, duration: null });
    const found = queries.findByVideoId('xyz');
    expect(found?.title).toBe('T');
    expect(queries.findByVideoId('missing')).toBeUndefined();
  });
});
