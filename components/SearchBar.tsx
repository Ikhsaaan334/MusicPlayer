// components/SearchBar.tsx
'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { SearchResult, Track } from '@/lib/types';

interface SearchBarProps {
  onPlay: (track: Track) => void;
}

export function SearchBar({ onPlay }: SearchBarProps) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        setResults(await api.search(q.trim()));
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const pick = (r: SearchResult) => {
    const track: Track = {
      id: r.videoId,
      videoId: r.videoId,
      title: r.title,
      artist: r.artist,
      thumbnail: r.thumbnail,
      duration: r.duration,
    };
    onPlay(track);
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="schale-panel flex items-center gap-2 px-3 py-2">
        <Search size={16} className="text-[var(--text-muted)]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder="search judul / artis..."
          className="bg-transparent outline-none flex-1 text-sm placeholder:text-[var(--text-muted)]"
        />
        {loading && <span className="text-xs text-[var(--text-muted)] animate-pulse">...</span>}
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="schale-panel absolute mt-2 w-full max-h-80 overflow-auto z-40"
          >
            {results.map((r) => (
              <button
                key={r.videoId}
                onClick={() => pick(r)}
                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-glass-hover)] text-sm flex justify-between gap-2"
              >
                <span className="truncate">{r.title}</span>
                <span className="text-[var(--text-muted)] text-xs whitespace-nowrap">
                  {r.artist}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
