// app/api/now-playing/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing fields' }, { status: 400 });
  }
  const q = createQueries();
  q.history.record({
    videoId: body.videoId,
    title: body.title,
    artist: body.artist,
    thumbnail: body.thumbnail ?? null,
  });
  return NextResponse.json({ ok: true });
}
