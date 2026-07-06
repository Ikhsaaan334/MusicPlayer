// lib/types.ts

/** Minimal track shape used across frontend, API, and DB. */
export interface Track {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  duration: number | null;
  /** Comma-separated tags from YouTube metadata */
  tags?: string;
  /** Local file path for downloaded audio (relative to public) */
  local_path?: string;
  /** Whether the track has been downloaded locally */
  is_downloaded?: boolean;
}

/** Raw hit from a YouTube search before persistence. */
export interface SearchResult {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  duration: number | null;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  coverUrl: string | null;
  trackCount: number;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type PlayerSource = 'playlist' | 'liked' | 'search' | 'queue' | null;
