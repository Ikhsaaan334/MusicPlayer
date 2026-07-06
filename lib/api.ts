// lib/api.ts
import type { Playlist, SearchResult, Track } from '@/lib/types';

async function json<T>(resPromise: Promise<Response> | Response): Promise<T> {
  const res = await resPromise;
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  search: (q: string) =>
    json<{ results: SearchResult[] }>(fetch(`/api/search?q=${encodeURIComponent(q)}`)).then((r) => r.results),

  streamUrl: (videoId: string) => `/api/stream?videoId=${encodeURIComponent(videoId)}`,

  listPlaylists: () => json<{ playlists: Playlist[] }>(fetch('/api/playlists')).then((r) => r.playlists),
  createPlaylist: (name: string) =>
    json<Playlist>(fetch('/api/playlists', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    })),
  getPlaylist: (id: string) =>
    json<{ playlist: Playlist; tracks: Track[] }>(fetch(`/api/playlists/${id}`)),
  renamePlaylist: (id: string, name: string) =>
    json<{ ok: boolean }>(fetch(`/api/playlists/${id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    })),
  deletePlaylist: (id: string) =>
    json<{ ok: boolean }>(fetch(`/api/playlists/${id}`, { method: 'DELETE' })),
  addTrackToPlaylist: (id: string, track: SearchResult) =>
    fetch(`/api/playlists/${id}/tracks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(track),
    }),
  removeTrackFromPlaylist: (id: string, trackId: string) =>
    fetch(`/api/playlists/${id}/tracks/${trackId}`, { method: 'DELETE' }),
  reorderPlaylist: (id: string, order: string[]) =>
    fetch(`/api/playlists/${id}/tracks`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ order }),
    }),

  listLikes: () => json<{ likes: Track[] }>(fetch('/api/likes')).then((r) => r.likes),
  like: (track: SearchResult) =>
    fetch('/api/likes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(track),
    }),
  unlike: (videoId: string) => fetch(`/api/likes/${videoId}`, { method: 'DELETE' }),

  listHistory: () => json<{ history: Track[] }>(fetch('/api/history')).then((r) => r.history),
  nowPlaying: (track: Track) =>
    fetch('/api/now-playing', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(track),
    }),
};
