// app/api/likes/[videoId]/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function DELETE(_req: Request, { params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  const q = createQueries();
  q.likes.unlike(videoId);
  return NextResponse.json({ ok: true });
}
