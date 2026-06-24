// app/api/history/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET() {
  const q = createQueries();
  return NextResponse.json({ history: q.history.list() });
}
