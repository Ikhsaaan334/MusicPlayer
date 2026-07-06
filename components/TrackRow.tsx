'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Play, Heart, X } from 'lucide-react';
import type { Track } from '@/lib/types';
import { toast } from '@/components/Toaster';

function fmtDuration(s: number | null) {
  if (!s) return '--:--';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

interface TrackRowProps {
  track: Track;
  onPlay: (track: Track) => void;
  liked?: boolean;
  onToggleLike?: (track: Track) => void;
  onRemove?: (track: Track) => void;
}

export function TrackRow({ track, onPlay, liked, onToggleLike, onRemove }: TrackRowProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: track.videoId }),
      });
      if (!res.ok) throw new Error('Download failed');
      await res.json(); // discard
      // Optionally update store or show success
      toast(`Downloaded: ${track.title}`);
    } catch (err) {
      toast('Failed to download');
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.div
      whileHover={{ backgroundColor: 'var(--bg-glass-hover)' }}
      className="flex items-center gap-3 px-3 py-2 border-b border-[var(--border)]/50 rounded-[var(--radius)]/2"
    >
      <motion.button
        whileTap={{ scale: 0.85 }}
        aria-label="Play"
        onClick={() => onPlay(track)}
        className="text-[var(--accent)] hover:shadow-glow shrink-0"
      >
        <Play size={16} />
      </motion.button>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate">{track.title}</div>
        <div className="text-xs text-[var(--text-muted)] truncate">{track.artist}</div>
      </div>
      <div className="text-xs text-[var(--text-muted)] tabular-nums shrink-0">
        {fmtDuration(track.duration)}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {onToggleLike && (
          <motion.button
            whileTap={{ scale: 1.3 }}
            aria-label="Like"
            onClick={() => onToggleLike(track)}
            className={liked ? 'text-[var(--danger)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'}
          >
            <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
          </motion.button>
        )}
        {onRemove && (
          <button
            aria-label="Remove"
            onClick={() => onRemove(track)}
            className="text-[var(--text-muted)] hover:text-[var(--danger)]"
          >
            <X size={14} />
          </button>
        )}
        {/* Download button */}
        <button
          aria-label="Download"
          onClick={handleDownload}
          disabled={downloading}
          className={`text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors ${
            downloading ? 'opacity-50' : ''
          }`}
        >
          {downloading ? (
            <Download size={14} className="animate-spin" />
          ) : (
            <Download size={14} />
          )}
        </button>
      </div>
    </motion.div>
  );
}
