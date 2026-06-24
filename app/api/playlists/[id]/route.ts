// app/api/playlists/[id]/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = createQueries();
  const playlist = q.playlists.get(id);
  if (!playlist) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const tracks = q.playlists.getTracks(id);
  return NextResponse.json({ playlist, tracks });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (typeof body.name !== 'string') return NextResponse.json({ error: 'missing name' }, { status: 400 });
  const q = createQueries();
  q.playlists.rename(id, body.name);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = createQueries();
  q.playlists.remove(id);
  return NextResponse.json({ ok: true });
}
