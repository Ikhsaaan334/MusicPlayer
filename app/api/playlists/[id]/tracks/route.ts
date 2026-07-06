// app/api/playlists/[id]/tracks/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';
import { extractYouTubeMetadata } from '@/lib/metadata-utils';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing track fields' }, { status: 400 });
  }

  // Fetch metadata from YouTube to get tags
  let tags: string | undefined;
  try {
    const metadata = await extractYouTubeMetadata(body.videoId);
    if (metadata.tagsString) {
      tags = metadata.tagsString;
    }
  } catch (error) {
    console.warn('Failed to fetch metadata for videoId:', body.videoId, error);
    // Continue without tags
  }

  const q = createQueries();
  const track = q.tracks.upsert({
    videoId: body.videoId,
    title: body.title,
    artist: body.artist,
    thumbnail: body.thumbnail ?? null,
    duration: body.duration ?? null,
    tags,
  });
  q.playlists.addTrack(id, track.id);
  return NextResponse.json({ ok: true, track });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.order)) {
    return NextResponse.json({ error: 'missing order' }, { status: 400 });
  }
  const q = createQueries();
  q.playlists.reorder(id, body.order);
  return NextResponse.json({ ok: true });
}