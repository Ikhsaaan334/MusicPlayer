// app/api/stream/route.ts
import { NextResponse } from 'next/server';
import { extractAudioUrl } from '@/lib/yt/client';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: Request) {
  const videoId = new URL(req.url).searchParams.get('videoId')?.trim();
  if (!videoId) return NextResponse.json({ error: 'missing videoId' }, { status: 400 });

  let audioUrl: string;
  try {
    audioUrl = await extractAudioUrl(videoId);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
  }

  try {
    const upstream = await fetch(audioUrl);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
    }
    const headers = new Headers();
    const ct = upstream.headers.get('content-type');
    const cl = upstream.headers.get('content-length');
    const range = upstream.headers.get('content-range');
    if (ct) headers.set('content-type', ct);
    if (cl) headers.set('content-length', cl);
    if (range) headers.set('content-range', range);
    headers.set('accept-ranges', 'bytes');
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
