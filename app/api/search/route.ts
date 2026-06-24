// app/api/search/route.ts
import { NextResponse } from 'next/server';
import { searchYouTube } from '@/lib/yt/client';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.trim();
  if (!q) return NextResponse.json({ error: 'missing q' }, { status: 400 });
  try {
    const results = await searchYouTube(q);
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
