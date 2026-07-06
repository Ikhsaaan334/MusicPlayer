// app/api/search/route.ts
import { NextResponse } from 'next/server';
import { searchYouTube } from '@/lib/yt/client';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.trim();
  if (!q) return NextResponse.json({ error: 'missing q' }, { status: 400 });
  try {
    const results = await searchYouTube(q);
    return NextResponse.json({ results });
  } catch (e: any) {
    console.error("SEARCH ERROR:", e);
    return NextResponse.json({ 
      error: e?.message || String(e), 
      stack: e?.stack,
      stderr: e?.stderr
    }, { status: 500 });
  }
}
