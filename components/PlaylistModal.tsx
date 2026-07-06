// components/PlaylistModal.tsx
'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { toast } from './Toaster';

export function PlaylistModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [name, setName] = useState('');

  const submit = async () => {
    if (!name.trim()) return;
    try {
      await api.createPlaylist(name.trim());
      toast('Playlist created');
      setName('');
      onSaved?.();
    } catch {
      toast('Failed to create playlist');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="schale-panel p-6 w-80"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-medium mb-3">New Playlist</h3>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Playlist name"
              className="w-full schale-panel px-3 py-2 mb-3 outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={onClose} className="px-3 py-1.5 text-sm text-[var(--text-muted)]">
                Cancel
              </button>
              <button
                onClick={submit}
                className="px-3 py-1.5 text-sm text-[var(--accent)] border border-[var(--border)] rounded-[var(--radius)] hover:shadow-glow"
              >
                Create
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
