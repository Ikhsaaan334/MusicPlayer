// components/Waveform.tsx
'use client';
import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/lib/audio/store';

const BARS = 48;

export function Waveform({ audioEl }: { audioEl: HTMLAudioElement | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const srcRef = useRef<MediaElementAudioSourceNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!audioEl || srcRef.current) return;
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(audioEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    src.connect(analyser);
    analyser.connect(ctx.destination);
    analyserRef.current = analyser;
    srcRef.current = src;
    ctxRef.current = ctx;
    return () => {
      ctx.close();
      srcRef.current = null;
      analyserRef.current = null;
      ctxRef.current = null;
    };
  }, [audioEl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const cctx = canvas.getContext('2d');
    if (!cctx) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(data);
      const w = canvas.width;
      const h = canvas.height;
      cctx.clearRect(0, 0, w, h);
      const barW = w / BARS;
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() ||
        '#5cc8ff';
      cctx.fillStyle = accent;
      for (let i = 0; i < BARS; i++) {
        const v = (data[i % data.length] ?? 0) / 255;
        const barH = Math.max(2, v * h * (isPlaying ? 1 : 0.15));
        cctx.fillRect(i * barW + 1, (h - barH) / 2, barW - 2, barH);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [audioEl, isPlaying]);

  return <canvas ref={canvasRef} width={400} height={60} className="w-full h-[60px]" />;
}
