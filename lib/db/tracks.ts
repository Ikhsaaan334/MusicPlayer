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
  tags?: string; // comma-separated tags
  local_path?: string | null; // local file path for downloaded audio
  is_downloaded?: boolean | null; // whether the track has been downloaded locally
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
        const updateData = {
          title: input.title,
          artist: input.artist,
          thumbnail: input.thumbnail,
          duration: input.duration,
        };
        if (input.tags != null) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          (updateData as any).tags = input.tags;
        }
        if (input.local_path != null) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          (updateData as any).local_path = input.local_path;
        }
        if (input.is_downloaded != null) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          (updateData as any).is_downloaded = input.is_downloaded;
        }
        db.update(tracks)
          .set(updateData)
          .where(eq(tracks.videoId, input.videoId))
          .run();
        // Build the record to return, converting null to undefined for optional fields
        const merged = { ...existing, ...input };
        const tags = merged.tags === null ? undefined : merged.tags;
        const local_path = merged.local_path === null ? undefined : merged.local_path;
        const is_downloaded = merged.is_downloaded === null ? false : !!merged.is_downloaded;
        return {
          ...merged,
          tags,
          local_path,
          is_downloaded,
        } as Track;
      }

      const row = {
        id: uuid(),
        videoId: input.videoId,
        title: input.title,
        artist: input.artist,
        thumbnail: input.thumbnail,
        duration: input.duration,
        addedAt: Date.now(),
        ...(input.tags != null ? { tags: input.tags } : {}),
        ...(input.local_path != null ? { local_path: input.local_path } : {}),
        ...(input.is_downloaded != null ? { is_downloaded: input.is_downloaded } : {}),
      };
      db.insert(tracks).values(row).run();
      return row;
    },

    findByVideoId(videoId: string): Track | undefined {
      const row = db.select().from(tracks).where(eq(tracks.videoId, videoId)).get();
      if (!row) return undefined;
      const tags = row.tags === null ? undefined : row.tags;
      const local_path = row.local_path === null ? undefined : row.local_path;
      const is_done = row.is_downloaded === null ? false : !!row.is_downloaded;
      return {
        ...row,
        tags,
        local_path,
        is_downloaded: is_done,
      } as Track;
    },

    getDownloadedTracks(): Track[] {
      const rows = db.select().from(tracks).where(eq(tracks.is_downloaded, true)).all();
      return rows.map((row) => {
        const tags = row.tags === null ? undefined : row.tags;
        const local_path = row.local_path === null ? undefined : row.local_path;
        const is_done = row.is_downloaded === null ? false : !!row.is_downloaded;
        return {
          ...row,
          tags,
          local_path,
          is_downloaded: is_done,
        } as Track;
      });
    },
  };
}

export type TrackQueries = ReturnType<typeof createTrackQueries>;