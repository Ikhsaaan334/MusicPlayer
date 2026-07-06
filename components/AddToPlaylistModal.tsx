'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { api } from '@/lib/api';
import type { Playlist, Track } from '@/lib/types';
import { toast } from '@/components/Toaster';

interface AddToPlaylistModalProps {
  open: boolean;
  onClose: () => void;
  track: Track | null;
}

export function AddToPlaylistModal({ open, onClose, track }: AddToPlaylistModalProps) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      api.listPlaylists()
        .then(setPlaylists)
        .finally(() => setLoading(false));
    }
  }, [open]);

  const onAdd = async (p: Playlist) => {
    if (!track) return;
    try {
      await api.addTrackToPlaylist(p.id, track);
      toast(`Added to ${p.name}`);
      onClose();
    } catch (e) {
      toast('Failed to add to playlist');
    }
  };

  return (
    <AnimatePresence>
      {open && track && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-sm"
          >
            <GlassPanel className="p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[var(--text)]">Add to Playlist</h2>
                <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text)]">
                  <X size={18} />
                </button>
              </div>
              <div className="text-sm text-[var(--text-muted)] truncate border-b border-[var(--border)] pb-2">
                {track.title}
              </div>
              <div className="max-h-60 overflow-y-auto flex flex-col gap-1">
                {loading ? (
                  <div className="text-center text-sm text-[var(--text-muted)] py-4">Loading...</div>
                ) : playlists.length === 0 ? (
                  <div className="text-center text-sm text-[var(--text-muted)] py-4">No playlists found.</div>
                ) : (
                  playlists.map(p => (
                    <button
                      key={p.id}
                      onClick={() => onAdd(p)}
                      className="text-left px-3 py-2 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm truncate transition-colors"
                    >
                      {p.name}
                    </button>
                  ))
                )}
              </div>
            </GlassPanel>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
