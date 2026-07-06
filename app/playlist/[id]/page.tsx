'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { TrackList } from '@/components/TrackList';
import { GlassPanel } from '@/components/GlassPanel';
import { api } from '@/lib/api';
import type { Track, Playlist } from '@/lib/types';
import { usePlayerStore } from '@/lib/audio/store';
import { Trash2, Edit2, Play } from 'lucide-react';
import { toast } from '@/components/Toaster';
import { getTopTags } from '@/lib/playlist-utils';

export default function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [isRenaming, setIsRenaming] = useState(false);
  const [editName, setEditName] = useState('');
  const [topTags, setTopTags] = useState<string[]>([]);

  const play = usePlayerStore((s) => s.play);
  const router = useRouter();

  const load = () => {
    api.getPlaylist(resolvedParams.id).then(({ playlist, tracks }) => {
      setPlaylist(playlist);
      setTracks(tracks);
      setEditName(playlist.name);
      // Calculate top tags when tracks load
      const tagStrings = tracks
        .map(t => t.tags)
        .filter((tag): tag is string => tag !== undefined);
      setTopTags(getTopTags(tagStrings));
    }).catch(() => {
      router.push('/');
    });
    api.listLikes().then(l => setLikedIds(new Set(l.map(t => t.videoId)))).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [resolvedParams.id]);

  const onToggleLike = async (t: Track) => {
    if (likedIds.has(t.videoId)) {
      await api.unlike(t.videoId);
      setLikedIds(prev => {
        const next = new Set(prev);
        next.delete(t.videoId);
        return next;
      });
    } else {
      await api.like(t as any);
      setLikedIds(prev => {
        const next = new Set(prev);
        next.add(t.videoId);
        return next;
      });
    }
    load();
  };

  const onRemove = async (t: Track) => {
    await api.removeTrackFromPlaylist(resolvedParams.id, t.id);
    load();
  };

  const onDeletePlaylist = async () => {
    if (!confirm('Are you sure you want to delete this playlist?')) return;
    await api.deletePlaylist(resolvedParams.id);
    router.push('/');
  };

  const onRename = async () => {
    if (!editName.trim()) return;
    try {
      await api.renamePlaylist(resolvedParams.id, editName.trim());
      setIsRenaming(false);
      load();
      toast('Playlist renamed');
    } catch (err: any) {
      console.error(err);
      toast('Failed to rename playlist');
    }
  };

  const onPlayAll = () => {
    const first = tracks[0];
    if (first) play(first, tracks);
  };

  const onPlayTrack = (t: Track) => play(t, tracks);

  if (!playlist) return <div className="p-6">Loading...</div>;

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex-shrink-0 mb-6">
        <GlassPanel className="p-6 mb-6 flex items-end gap-6 bg-gradient-to-t from-[var(--bg-glass)] to-transparent">
          <div className="w-40 h-40 rounded-[var(--radius)] shadow-panel bg-[var(--bg-glass-hover)] flex items-center justify-center shrink-0 border border-[var(--border)] overflow-hidden">
            {tracks[0]?.thumbnail ? (
              <img src={tracks[0].thumbnail} className="w-full h-full object-cover" alt="Cover" />
            ) : (
              <span className="text-4xl text-[var(--text-muted)]">♪</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm text-[var(--accent)] font-medium mb-2">PLAYLIST</div>
            {isRenaming ? (
              <input
                autoFocus
                className="text-4xl font-bold bg-transparent border-b border-[var(--accent)] outline-none w-full text-[var(--text)]"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && onRename()}
                onBlur={() => setIsRenaming(false)}
              />
            ) : (
              <>
                <h1 className="text-4xl font-bold text-[var(--text)] truncate mb-2" onClick={() => setIsRenaming(true)}>{playlist.name}</h1>
                {topTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {topTags.map(tag => (
                      <span key={tag} className="px-2 py-0.5 bg-[var(--bg-glass)] text-[var(--text-muted)] text-xs rounded-full">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
            <div className="text-[var(--text-muted)] text-sm flex items-center gap-2 mt-4">
              <span>{tracks.length} tracks</span>
              <span>•</span>
              <button onClick={onPlayAll} className="text-[var(--accent)] hover:underline flex items-center gap-1">
                <Play size={14} /> Play All
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <button onClick={() => setIsRenaming(true)} className="p-2 rounded-full hover:bg-[var(--bg-glass-hover)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
              <Edit2 size={18} />
            </button>
            <button onClick={onDeletePlaylist} className="p-2 rounded-full hover:bg-[var(--bg-glass-hover)] text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors">
              <Trash2 size={18} />
            </button>
          </div>
        </GlassPanel>
      </div>
      <div className="flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col">
        <TrackList
          tracks={tracks}
          onPlay={onPlayTrack}
          likedVideoIds={likedIds}
          onToggleLike={onToggleLike}
          onRemove={onRemove}
          emptyLabel="No tracks in this playlist."
          className="flex-1"
        />
      </div>
    </div>
  );
}