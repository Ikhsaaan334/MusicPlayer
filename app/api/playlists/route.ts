// app/api/playlists/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET() {
  const q = createQueries();
  return NextResponse.json({ playlists: q.playlists.list() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return NextResponse.json({ error: 'missing name' }, { status: 400 });
  const q = createQueries();
  return NextResponse.json(q.playlists.create(name));
}
