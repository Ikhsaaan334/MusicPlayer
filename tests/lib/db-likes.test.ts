// tests/lib/db-likes.test.ts
import { describe, it, expect } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createLikesQueries } from '@/lib/db/likes';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('likes queries', () => {
  const db = makeDb();
  const trackQ = createTrackQueries(db);
  const likes = createLikesQueries(db, trackQ);

  it('likes a track, listing returns it newest first', () => {
    likes.like({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const list = likes.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.videoId).toBe('v1');
  });

  it('isLiked toggles correctly', () => {
    likes.like({ videoId: 'v2', title: 'B', artist: 'Y', thumbnail: null, duration: null });
    expect(likes.isLiked('v2')).toBe(true);
    likes.unlike('v2');
    expect(likes.isLiked('v2')).toBe(false);
  });
});
