// tests/lib/db-history.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createHistoryQueries } from '@/lib/db/history';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('history queries', () => {
  let history: ReturnType<typeof createHistoryQueries>;

  beforeEach(() => {
    const db = makeDb();
    history = createHistoryQueries(db);
  });

  it('records and lists newest first', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    vi.setSystemTime(2000);
    history.record({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null });
    const list = history.list();
    expect(list.map((h) => h.videoId)).toEqual(['v2', 'v1']);
    vi.useRealTimers();
  });

  it('dedupes same track within 30s', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    vi.setSystemTime(30000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    expect(history.list()).toHaveLength(1);
    vi.setSystemTime(32000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    expect(history.list()).toHaveLength(2);
    vi.useRealTimers();
  });
});
