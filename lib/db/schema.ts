// lib/db/schema.ts
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';

export const playlists = sqliteTable('playlists', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  coverUrl: text('cover_url'),
});

export const tracks = sqliteTable('tracks', {
  id: text('id').primaryKey(),
  videoId: text('video_id').notNull().unique(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  thumbnail: text('thumbnail'),
  duration: integer('duration'),
  addedAt: integer('added_at').notNull(),
  // NEW COLUMNS FOR ENHANCED FEATURES:
  tags: text('tags'), // Comma-separated tags or JSON string from YouTube metadata
  is_downloaded: integer('is_downloaded', { mode: 'boolean' }).default(false),
  local_path: text('local_path'), // Local file path for downloaded audio
});

export const playlistTracks = sqliteTable(
  'playlist_tracks',
  {
    playlistId: text('playlist_id')
      .notNull()
      .references(() => playlists.id, { onDelete: 'cascade' }),
    trackId: text('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.playlistId, t.trackId] }) }),
);

export const likes = sqliteTable('likes', {
  videoId: text('video_id').primaryKey(),
  trackId: text('track_id')
    .notNull()
    .references(() => tracks.id, { onDelete: 'cascade' }),
  likedAt: integer('liked_at').notNull(),
});

export const history = sqliteTable('history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  videoId: text('video_id').notNull(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  thumbnail: text('thumbnail'),
  playedAt: integer('played_at').notNull(),
});
