// app/api/download/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';
import { downloadAudio } from '@/lib/download';

// Disable body parsing for raw JSON (we'll parse manually)
export const api = {
  bodyParser: false,
};

export async function POST(req: Request) {
  try {
    const { videoId } = await req.json();
    if (!videoId) {
      return NextResponse.json({ error: 'videoId required' }, { status: 400 });
    }

    // Download audio
    const { filePath } = await downloadAudio(videoId);

    const q = createQueries();

    // Get existing track to preserve metadata
    const existing = q.tracks.findByVideoId(videoId);
    if (existing) {
      // Update only download fields, keep existing metadata
      const track = q.tracks.upsert({
        videoId,
        title: existing.title,
        artist: existing.artist,
        thumbnail: existing.thumbnail,
        duration: existing.duration,
        local_path: filePath,
        is_downloaded: true,
        // preserve tags if any
        tags: existing.tags,
      });
      return NextResponse.json({ track });
    } else {
      // No existing record; create minimal record (metadata could be fetched later)
      const track = q.tracks.upsert({
        videoId,
        title: '', // placeholder
        artist: '',
        thumbnail: null,
        duration: null,
        local_path: filePath,
        is_downloaded: true,
      });
      return NextResponse.json({ track });
    }
  } catch (error: any) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: error.message ?? 'Failed to download audio' },
      { status: 500 }
    );
  }
}