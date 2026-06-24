// app/api/likes/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET() {
  const q = createQueries();
  return NextResponse.json({ likes: q.likes.list() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing track fields' }, { status: 400 });
  }
  const q = createQueries();
  q.likes.like({
    videoId: body.videoId,
    title: body.title,
    artist: body.artist,
    thumbnail: body.thumbnail ?? null,
    duration: body.duration ?? null,
  });
  return NextResponse.json({ ok: true });
}
