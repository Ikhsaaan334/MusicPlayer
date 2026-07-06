// app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import fs from 'node:fs/promises';
import formidable from 'formidable';
import { parse } from 'node:path';

const PUBLIC_DIR = process.cwd() + '/public';
const DOWNLOAD_DIR = PUBLIC_DIR + '/downloads';

// Ensure download directory exists
mkdirSync(DOWNLOAD_DIR, { recursive: true });

// Disable body parsing for formidable
export const api = {
  bodyParser: false,
};

export async function POST(req: Request) {
  try {
    const form = formidable({});
    const [_fields, files] = await new Promise<[any, any]>((resolve, reject) => {
      form.parse(req as any, (err, _fields, files) => {
        if (err) reject(err);
        else resolve([_fields, files]);
      });
    });

    // Expect a single file upload with field name 'file'
    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const originalFilename = file.originalFilename ?? 'upload';
    const sanitizedFilename = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const targetPath = join(DOWNLOAD_DIR, sanitizedFilename);

    // Move file to target
    await fs.rename(file.filepath, targetPath);

    // Extract metadata from filename (without extension)
    const nameWithoutExt = parse(sanitizedFilename).name;
    let title = nameWithoutExt;
    let artist = 'Unknown Artist';
    const dashIndex = nameWithoutExt.indexOf(' - ');
    if (dashIndex > 0) {
      artist = nameWithoutExt.slice(0, dashIndex).trim();
      title = nameWithoutExt.slice(dashIndex + 3).trim();
    }

    // Generate a pseudo videoId for local file
    const videoId = `local-${uuidv4()}`;

    const q = createQueries();

    // Upsert track (using videoId as unique)
    const track = q.tracks.upsert({
      videoId,
      title,
      artist,
      thumbnail: null, // no thumbnail for local file
      duration: null, // we don't have duration; could be extracted via metadata lib but skip
      local_path: `/downloads/${sanitizedFilename}`,
      is_downloaded: true,
    });

    return NextResponse.json({ track });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message ?? 'Failed to upload file' },
      { status: 500 }
    );
  }
}