// app/api/playlists/[id]/tracks/[tid]/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id, tid } = await params;
  const q = createQueries();
  q.playlists.removeTrack(id, tid);
  return NextResponse.json({ ok: true });
}
