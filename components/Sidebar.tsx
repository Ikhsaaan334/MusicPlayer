// components/Sidebar.tsx
'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Heart, History, ListMusic, Plus, UploadCloud } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { PlaylistModal } from './PlaylistModal';
import { api } from '@/lib/api';
import type { Playlist } from '@/lib/types';

export function Sidebar({ onChanged }: { onChanged?: () => void }) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [open, setOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const pathname = usePathname();

  const load = useCallback(() => {
    api.listPlaylists().then(setPlaylists).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [pathname, load]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: form,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      // Optionally show toast; we don't have toast import here; we could import toast but we'll just console log.
      console.log('Uploaded:', data);
      // Optionally refetch playlists? Not needed.
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
      e.target.value = ''; // reset input
    }
  };

  return (
    <GlassPanel className="h-full p-3 flex flex-col gap-1 overflow-y-auto">
      <Link
        href="/liked"
        className={`flex items-center gap-2 px-2 py-2 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm ${pathname === '/liked' ? 'bg-[var(--bg-glass-hover)]' : ''}`}
      >
        <Heart size={16} className="text-[var(--danger)]" /> Liked
      </Link>
      <Link
        href="/history"
        className={`flex items-center gap-2 px-2 py-2 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm ${pathname === '/history' ? 'bg-[var(--bg-glass-hover)]' : ''}`}
      >
        <History size={16} className="text-[var(--text-muted)]" /> History
      </Link>

      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-2 py-2 text-sm text-[var(--text-muted)]"
      >
        <motion.span animate={{ rotate: open ? 0 : -90 }}>
          <ChevronDown size={16} />
        </motion.span>
        <ListMusic size={16} /> Playlists
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden flex flex-col gap-0.5"
          >
            {playlists.map((p) => (
              <Link
                key={p.id}
                href={`/playlist/${p.id}`}
                className={`pl-8 pr-2 py-1.5 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm truncate ${pathname === `/playlist/${p.id}` ? 'bg-[var(--bg-glass-hover)]' : ''}`}
              >
                {p.name}{' '}
                <span className="text-[var(--text-muted)] text-xs">({p.trackCount})</span>
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Button */}
      <label
        htmlFor="file-upload"
        className="mt-auto flex items-center gap-2 px-2 py-2 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm text-[var(--accent)]"
      >
        <UploadCloud size={16} />
        Upload Audio
        <input
          id="file-upload"
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />
        {uploading && <span className="ml-2 animate-spin">⟳</span>}
      </label>

      <button
        onClick={() => setModalOpen(true)}
        className="mt-2 flex items-center gap-2 px-2 py-2 rounded-[var(--radius)] hover:bg-[var(--bg-glass-hover)] text-sm text-[var(--accent)]"
      >
        <Plus size={16} /> New Playlist
      </button>

      <PlaylistModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          load();
          onChanged?.();
        }}
      />
    </GlassPanel>
  );
}
