// lib/db/playlists.ts
import { and, asc, eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import type { Db } from './client';
import { playlists, playlistTracks, tracks } from './schema';
import type { Playlist, Track } from '@/lib/types';

export function createPlaylistQueries(db: Db) {
  return {
    create(name: string): Playlist {
      const now = Date.now();
      const id = uuid();
      db.insert(playlists).values({ id, name, createdAt: now, updatedAt: now, coverUrl: null }).run();
      return { id, name, createdAt: now, updatedAt: now, coverUrl: null, trackCount: 0 };
    },

    list(): Playlist[] {
      const rows = db.select().from(playlists).all();
      return rows.map((r) => {
        const trackCount = db
          .select()
          .from(playlistTracks)
          .where(eq(playlistTracks.playlistId, r.id))
          .all().length;
        return { ...r, trackCount };
      });
    },

    get(id: string) {
      return db.select().from(playlists).where(eq(playlists.id, id)).get() ?? null;
    },

    rename(id: string, name: string) {
      db.update(playlists).set({ name, updatedAt: Date.now() }).where(eq(playlists.id, id)).run();
    },

    remove(id: string) {
      db.delete(playlists).where(eq(playlists.id, id)).run();
    },

    addTrack(playlistId: string, trackId: string) {
      const count = db.select().from(playlistTracks).where(eq(playlistTracks.playlistId, playlistId)).all().length;
      db.insert(playlistTracks)
        .values({ playlistId, trackId, position: count })
        .onConflictDoNothing()
        .run();
      db.update(playlists).set({ updatedAt: Date.now() }).where(eq(playlists.id, playlistId)).run();
    },

    removeTrack(playlistId: string, trackId: string) {
      db.delete(playlistTracks)
        .where(and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)))
        .run();
      const rows = db
        .select()
        .from(playlistTracks)
        .where(eq(playlistTracks.playlistId, playlistId))
        .orderBy(asc(playlistTracks.position))
        .all();
      rows.forEach((r, i) => {
        db.update(playlistTracks).set({ position: i }).where(
          and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, r.trackId)),
        ).run();
      });
    },

    reorder(playlistId: string, orderedTrackIds: string[]) {
      orderedTrackIds.forEach((trackId, i) => {
        db.update(playlistTracks).set({ position: i }).where(
          and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)),
        ).run();
      });
    },

    getTracks(playlistId: string): Track[] {
      const rows = db
        .select({
          id: tracks.id,
          videoId: tracks.videoId,
          title: tracks.title,
          artist: tracks.artist,
          thumbnail: tracks.thumbnail,
          duration: tracks.duration,
          position: playlistTracks.position,
        })
        .from(playlistTracks)
        .innerJoin(tracks, eq(playlistTracks.trackId, tracks.id))
        .where(eq(playlistTracks.playlistId, playlistId))
        .orderBy(asc(playlistTracks.position))
        .all();
      return rows.map(({ position: _position, ...t }) => t);
    },
  };
}
