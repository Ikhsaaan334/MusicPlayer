// lib/yt/deps.ts
import { spawnSync } from 'node:child_process';

/** Returns true if `ffmpeg` is on PATH. */
export function hasFfmpeg(): boolean {
  try {
    const r = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return r.status === 0;
  } catch {
    return false;
  }
}

export interface DepsStatus {
  ffmpeg: boolean;
  ytdlp: boolean;
}

export function checkDeps(): DepsStatus {
  return { ffmpeg: hasFfmpeg(), ytdlp: true };
}
