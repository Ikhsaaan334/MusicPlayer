// lib/db/index.ts
import { getDb } from './client';
import { createTrackQueries } from './tracks';
import { createPlaylistQueries } from './playlists';
import { createLikesQueries } from './likes';
import { createHistoryQueries } from './history';

export function createQueries() {
  const db = getDb();
  const trackQ = createTrackQueries(db);
  return {
    tracks: trackQ,
    playlists: createPlaylistQueries(db),
    likes: createLikesQueries(db, trackQ),
    history: createHistoryQueries(db),
  };
}

export type Queries = ReturnType<typeof createQueries>;
