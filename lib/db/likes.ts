// lib/db/likes.ts
import { desc, eq } from 'drizzle-orm';
import type { Db } from './client';
import { likes, tracks } from './schema';
import type { Track } from '@/lib/types';
import type { UpsertTrackInput, TrackQueries } from './tracks';

export function createLikesQueries(db: Db, trackQ: TrackQueries) {
  return {
    like(input: UpsertTrackInput) {
      const t = trackQ.upsert(input);
      db.insert(likes)
        .values({ videoId: input.videoId, trackId: t.id, likedAt: Date.now() })
        .onConflictDoNothing()
        .run();
    },

    unlike(videoId: string) {
      db.delete(likes).where(eq(likes.videoId, videoId)).run();
    },

    isLiked(videoId: string) {
      return db.select().from(likes).where(eq(likes.videoId, videoId)).get() !== undefined;
    },

    list(): Track[] {
      const rows = db
        .select({
          id: tracks.id,
          videoId: tracks.videoId,
          title: tracks.title,
          artist: tracks.artist,
          thumbnail: tracks.thumbnail,
          duration: tracks.duration,
        })
        .from(likes)
        .innerJoin(tracks, eq(likes.trackId, tracks.id))
        .orderBy(desc(likes.likedAt))
        .all();
      return rows;
    },
  };
}
