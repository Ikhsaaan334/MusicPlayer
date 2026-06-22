// lib/yt/client.ts
import ytdl from 'youtube-dl-exec';
import type { SearchResult } from '@/lib/types';

export interface RawSearchEntry {
  id: string;
  title: string;
  uploader?: string;
  channel?: string;
  thumbnails?: { url: string }[];
  thumbnail?: string;
  duration?: number | null;
  live_status?: string;
  is_live?: boolean;
}

export async function searchYouTube(query: string, limit = 10): Promise<SearchResult[]> {
  const raw = await ytdl(`ytsearch${limit}:${query}`, {
    flatPlaylist: true,
    dumpSingleJson: true,
    skipDownload: true,
  });

  const entries: RawSearchEntry[] = Array.isArray(raw)
    ? raw
    : (raw as { entries?: RawSearchEntry[] }).entries ?? [];

  return entries
    .filter((e) => !e.is_live && e.live_status !== 'is_live' && !!e.id)
    .map((e) => ({
      videoId: e.id,
      title: e.title,
      artist: e.uploader ?? e.channel ?? 'Unknown',
      thumbnail: e.thumbnails?.[0]?.url ?? e.thumbnail ?? null,
      duration: typeof e.duration === 'number' ? e.duration : null,
    }));
}

export async function extractAudioUrl(videoId: string): Promise<string> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const out = await ytdl(url, {
    getUrl: true,
    format: 'bestaudio',
    skipDownload: true,
    noWarnings: true,
    quiet: true,
  });
  const str = typeof out === 'string' ? out : String(out);
  const first = str.split('\n').map((s) => s.trim()).filter(Boolean)[0];
  if (!first) throw new Error(`No audio URL extracted for ${videoId}`);
  return first;
}
