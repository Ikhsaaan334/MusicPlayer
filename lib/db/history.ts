// lib/db/history.ts
import { and, desc, eq, gt } from 'drizzle-orm';
import type { Db } from './client';
import { history } from './schema';

const DEDUP_WINDOW_MS = 30_000;

export interface RecordHistoryInput {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
}

export function createHistoryQueries(db: Db) {
  return {
    record(input: RecordHistoryInput) {
      const now = Date.now();
      const recent = db
        .select()
        .from(history)
        .where(and(eq(history.videoId, input.videoId), gt(history.playedAt, now - DEDUP_WINDOW_MS)))
        .get();
      if (recent) return;
      db.insert(history)
        .values({
          videoId: input.videoId,
          title: input.title,
          artist: input.artist,
          thumbnail: input.thumbnail,
          playedAt: now,
        })
        .run();
    },

    list(limit = 100) {
      return db.select().from(history).orderBy(desc(history.playedAt)).limit(limit).all();
    },
  };
}
