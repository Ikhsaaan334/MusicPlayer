// lib/download.ts
import ytdl from 'youtube-dl-exec';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

const PUBLIC_DIR = process.cwd();
const DOWNLOAD_DIR = join(PUBLIC_DIR, 'downloads');

// Ensure download directory exists
mkdirSync(DOWNLOAD_DIR, { recursive: true });

export interface DownloadResult {
  filePath: string; // path relative to public, e.g., "/downloads/file.m4a"
  fileName: string; // just the filename
}

/**
 * Download audio from YouTube video as m4a (or best audio) into public/downloads
 * @param videoId YouTube video ID
 * @returns Promise resolving to download result
 */
export async function downloadAudio(videoId: string): Promise<DownloadResult> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;

  // Use video id as filename to avoid sanitization issues
  const outputTemplate = `${DOWNLOAD_DIR}/%${`(id)s`}.%${`(ext)s`}`;

  // Download best audio (prefer m4a)
  await ytdl(url, {
    format: 'bestaudio[ext=m4a]/bestaudio/best',
    output: outputTemplate,
  });

  // Find the downloaded file
  const fs = await import('node:fs/promises');
  const files = await fs.readdir(DOWNLOAD_DIR);
  const matching = files.filter(f => f.startsWith(videoId + '.'));
  if (matching.length === 0) {
    throw new Error(`Downloaded file not found for videoId ${videoId}`);
  }
  const fileName = matching[0]!;
  // Return path relative to public for serving
  const relativePath = `/downloads/${fileName}`;

  return { filePath: relativePath, fileName };
}