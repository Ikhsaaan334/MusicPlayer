// app/api/now-playing/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';
import { extractYouTubeMetadata } from '@/lib/metadata-utils';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing fields' }, { status: 400 });
  }

  // Fetch metadata from YouTube to get duration and tags
  let duration: number | null = null;
  let tags: string | undefined;
  try {
    const metadata = await extractYouTubeMetadata(body.videoId);
    if (metadata.duration !== undefined) {
      duration = metadata.duration;
    }
    if (metadata.tagsString) {
      tags = metadata.tagsString;
    }
  } catch (error) {
    console.warn('Failed to fetch metadata for videoId:', body.videoId, error);
    // Duration and tags remain undefined
  }

  const q = createQueries();
  // Upsert the track with duration and tags
  q.tracks.upsert({
    videoId: body.videoId,
    title: body.title,
    artist: body.artist,
    thumbnail: body.thumbnail ?? null,
    duration,
    tags,
  });

  q.history.record({
    videoId: body.videoId,
    title: body.title,
    artist: body.artist,
    thumbnail: body.thumbnail ?? null,
  });
  return NextResponse.json({ ok: true });
}