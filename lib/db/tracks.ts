// lib/db/tracks.ts
import { eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import type { Db } from './client';
import { tracks } from './schema';
import type { Track } from '@/lib/types';

export interface UpsertTrackInput {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  duration: number | null;
}

export function createTrackQueries(db: Db) {
  return {
    upsert(input: UpsertTrackInput): Track {
      const existing = db
        .select()
        .from(tracks)
        .where(eq(tracks.videoId, input.videoId))
        .get();

      if (existing) {
        db.update(tracks)
          .set({
            title: input.title,
            artist: input.artist,
            thumbnail: input.thumbnail,
            duration: input.duration,
          })
          .where(eq(tracks.videoId, input.videoId))
          .run();
        return { ...existing, ...input };
      }

      const row = {
        id: uuid(),
        videoId: input.videoId,
        title: input.title,
        artist: input.artist,
        thumbnail: input.thumbnail,
        duration: input.duration,
        addedAt: Date.now(),
      };
      db.insert(tracks).values(row).run();
      return row;
    },

    findByVideoId(videoId: string): Track | undefined {
      return db.select().from(tracks).where(eq(tracks.videoId, videoId)).get();
    },
  };
}

export type TrackQueries = ReturnType<typeof createTrackQueries>;
