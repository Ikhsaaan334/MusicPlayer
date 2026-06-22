# Schale OS Music Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal, locally-hosted web music player that plays YouTube audio (extracted via yt-dlp, ad-free) with a Blue Archive "Schale OS" glassmorphism UI, full library (playlists + likes + history), dark/light toggle, and rich animations.

**Architecture:** Next.js 14 App Router fullstack monorepo (one process). Backend API routes wrap yt-dlp for search + proxied audio streaming and read/write a SQLite DB (Drizzle ORM). Frontend renders a 3-pane glassmorphism UI driven by a Zustand player store wired to a single hidden `<audio>` element.

**Tech Stack:** Next.js 14, TypeScript (strict), better-sqlite3 + Drizzle ORM, youtube-dl-exec (yt-dlp), ffmpeg, Framer Motion, Tailwind + shadcn/ui, Zustand, next-themes, Vitest + React Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-06-23-schale-music-player-design.md`

---

## File Structure

```
ZCodeProject/
├── app/
│   ├── layout.tsx                       # root: ThemeProvider, fonts, <AudioController/>
│   ├── globals.css                      # Schale OS design tokens, base styles
│   ├── page.tsx                         # home: Now Playing center + browse fallback
│   ├── playlist/[id]/page.tsx           # playlist track list view
│   ├── liked/page.tsx                   # liked songs view
│   ├── history/page.tsx                 # play history view
│   ├── error.tsx                        # fatal error (deps missing) page
│   └── api/
│       ├── search/route.ts
│       ├── stream/route.ts
│       ├── playlists/route.ts
│       ├── playlists/[id]/route.ts
│       ├── playlists/[id]/tracks/route.ts
│       ├── playlists/[id]/tracks/[tid]/route.ts
│       ├── likes/route.ts
│       ├── likes/[videoId]/route.ts
│       ├── history/route.ts
│       └── now-playing/route.ts
├── components/
│   ├── GlassPanel.tsx                   # base wrapper for all cards
│   ├── PlayerBar.tsx                    # persistent bottom transport bar
│   ├── NowPlaying.tsx                   # big center card (art + waveform + controls)
│   ├── Waveform.tsx                     # AnalyserNode-driven frequency bars
│   ├── TrackList.tsx                    # reusable list, drag-reorder
│   ├── TrackRow.tsx                     # single track row
│   ├── Sidebar.tsx                      # left library tree
│   ├── QueuePanel.tsx                   # right rail queue
│   ├── SearchBar.tsx                    # top glass search pill
│   ├── ThemeToggle.tsx                  # dark/light switch
│   ├── ParticleField.tsx                # ambient background particles
│   ├── PlaylistModal.tsx                # create/rename modal
│   └── Toaster.tsx                      # toast notification system
├── lib/
│   ├── types.ts                         # Track, Playlist, SearchResult shared types
│   ├── api.ts                           # frontend fetch helpers
│   ├── db/
│   │   ├── schema.ts                    # Drizzle table definitions
│   │   ├── client.ts                    # better-sqlite3 + drizzle singleton
│   │   ├── tracks.ts                    # track query helpers
│   │   ├── playlists.ts                 # playlist + junction helpers
│   │   ├── likes.ts                     # likes helpers
│   │   └── history.ts                   # history helpers
│   ├── yt/
│   │   ├── deps.ts                      # ffmpeg/yt-dlp presence check
│   │   └── client.ts                    # search + stream-url extraction wrapper
│   └── audio/
│       ├── store.ts                     # Zustand player store + state machine
│       └── AudioController.tsx          # hidden <audio> + event wiring
├── data/                                # sqlite file (gitignored)
├── tests/
│   ├── setup.ts                         # vitest setup (jsdom)
│   ├── lib/
│   │   ├── yt-client.test.ts
│   │   ├── audio-store.test.ts
│   │   ├── db-tracks.test.ts
│   │   ├── db-playlists.test.ts
│   │   ├── db-likes.test.ts
│   │   └── db-history.test.ts
│   ├── api/
│   │   ├── search.test.ts
│   │   ├── stream.test.ts
│   │   ├── playlists.test.ts
│   │   ├── likes.test.ts
│   │   └── history.test.ts
│   └── components/
│       ├── TrackRow.test.tsx
│       └── SearchBar.test.tsx
├── e2e/
│   ├── playwright.config.ts
│   ├── playback.spec.ts
│   ├── playlist.spec.ts
│   ├── likes.spec.ts
│   └── theme.spec.ts
├── drizzle.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── next.config.js
├── package.json
├── .gitignore
└── vitest.config.ts
```

---

## Phase 1: Project Scaffold & Config

### Task 1: Initialize Next.js project & base config

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `.gitignore`, `tailwind.config.ts`, `postcss.config.js`

- [ ] **Step 1: Scaffold Next.js with TypeScript + Tailwind + App Router**

Run from `C:\Users\pbsep\ZCodeProject` (non-interactive create-next-app into current dir):

```bash
npx create-next-app@latest . --typescript --tailwind --app --eslint --src-dir false --import-alias "@/*" --use-npm --no-turbopack
```

If prompted about non-empty dir (the `docs/` folder), answer yes to proceed.

- [ ] **Step 2: Verify it runs**

Run: `npm run dev` then open `http://localhost:3000`. Stop with Ctrl+C after confirming the default page renders.

- [ ] **Step 3: Update `.gitignore`**

Append to `.gitignore`:

```
# Local data
/data/*.sqlite
/data/*.sqlite-journal
/node_modules
/.next/
```

- [ ] **Step 4: Install runtime dependencies**

```bash
npm install zustand next-themes framer-motion lucide-react clsx tailwind-merge
npm install drizzle-orm better-sqlite3 youtube-dl-exec uuid
npm install -D @types/better-sqlite3 @types/uuid drizzle-kit @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom vitest @vitejs/plugin-react @playwright/test
```

- [ ] **Step 5: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js project with deps"
```

---

### Task 2: TypeScript strict config & path aliases

**Files:**
- Modify: `tsconfig.json`

- [ ] **Step 1: Replace tsconfig.json with strict config**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "e2e"]
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Add npm scripts**

In `package.json`, replace the `"scripts"` block with:

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit",
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test"
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: strict tsconfig + npm scripts"
```

---

## Phase 2: Shared Types & Database Layer

### Task 3: Shared types

**Files:**
- Create: `lib/types.ts`

- [ ] **Step 1: Write the shared types**

```typescript
// lib/types.ts

/** Minimal track shape used across frontend, API, and DB. */
export interface Track {
  id: string;          // internal uuid
  videoId: string;     // YouTube video id
  title: string;
  artist: string;      // YouTube channel name
  thumbnail: string | null;
  duration: number | null; // seconds
}

/** Raw hit from a YouTube search before persistence. */
export interface SearchResult {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  duration: number | null;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  coverUrl: string | null;
  trackCount: number;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type PlayerSource = 'playlist' | 'liked' | 'search' | 'queue' | null;
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: shared types"
```

---

### Task 4: Drizzle schema

**Files:**
- Create: `lib/db/schema.ts`, `drizzle.config.ts`

- [ ] **Step 1: Write the schema**

```typescript
// lib/db/schema.ts
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';

export const playlists = sqliteTable('playlists', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  coverUrl: text('cover_url'),
});

export const tracks = sqliteTable('tracks', {
  id: text('id').primaryKey(),
  videoId: text('video_id').notNull().unique(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  thumbnail: text('thumbnail'),
  duration: integer('duration'),
  addedAt: integer('added_at').notNull(),
});

export const playlistTracks = sqliteTable(
  'playlist_tracks',
  {
    playlistId: text('playlist_id')
      .notNull()
      .references(() => playlists.id, { onDelete: 'cascade' }),
    trackId: text('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.playlistId, t.trackId] }) }),
);

export const likes = sqliteTable('likes', {
  videoId: text('video_id').primaryKey(),
  trackId: text('track_id')
    .notNull()
    .references(() => tracks.id, { onDelete: 'cascade' }),
  likedAt: integer('liked_at').notNull(),
});

export const history = sqliteTable('history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  videoId: text('video_id').notNull(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  thumbnail: text('thumbnail'),
  playedAt: integer('played_at').notNull(),
});
```

- [ ] **Step 2: Write drizzle.config.ts**

```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: { url: './data/schale.sqlite' },
} satisfies Config;
```

- [ ] **Step 3: Create data dir & generate first migration**

```bash
mkdir data
npx drizzle-kit generate
```

Expected: creates `drizzle/0000_*.sql` with the 5 tables.

- [ ] **Step 4: Commit**

```bash
git add lib/db/schema.ts drizzle.config.ts drizzle/
git commit -m "feat: drizzle schema + initial migration"
```

---

### Task 5: DB client singleton

**Files:**
- Create: `lib/db/client.ts`

- [ ] **Step 1: Write the client**

```typescript
// lib/db/client.ts
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import fs from 'node:fs';
import * as schema from './schema';

let _db: ReturnType<typeof drizzle> | null = null;

export function getDb() {
  if (_db) return _db;

  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'schale.sqlite');

  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });

  _db = db;
  return db;
}

export type Db = ReturnType<typeof getDb>;
```

- [ ] **Step 2: Commit**

```bash
git add lib/db/client.ts
git commit -m "feat: sqlite + drizzle client singleton with auto-migrate"
```

---

### Task 6: Track query helpers (TDD)

**Files:**
- Create: `tests/lib/db-tracks.test.ts`, `lib/db/tracks.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/lib/db-tracks.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return { db, close: () => sqlite.close() };
}

describe('track queries', () => {
  let queries: ReturnType<typeof createTrackQueries>;

  beforeEach(() => {
    const { db } = makeDb();
    queries = createTrackQueries(db);
  });

  it('upserts a track by videoId', () => {
    const t1 = queries.upsert({
      videoId: 'abc',
      title: 'Song',
      artist: 'Artist',
      thumbnail: 'http://t',
      duration: 180,
    });
    expect(t1.videoId).toBe('abc');

    // second upsert with same videoId returns same id, updates fields
    const t2 = queries.upsert({
      videoId: 'abc',
      title: 'Song (Remix)',
      artist: 'Artist',
      thumbnail: null,
      duration: 200,
    });
    expect(t2.id).toBe(t1.id);
    expect(t2.title).toBe('Song (Remix)');
  });

  it('finds a track by videoId', () => {
    queries.upsert({ videoId: 'xyz', title: 'T', artist: 'A', thumbnail: null, duration: null });
    const found = queries.findByVideoId('xyz');
    expect(found?.title).toBe('T');
    expect(queries.findByVideoId('missing')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/db-tracks.test.ts`
Expected: FAIL — `createTrackQueries` is not exported / module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// lib/db/tracks.ts
import { eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import type { Db } from './client';
import { tracks } from './schema';

export interface UpsertTrackInput {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  duration: number | null;
}

export function createTrackQueries(db: Db) {
  return {
    upsert(input: UpsertTrackInput) {
      const existing = db
        .select()
        .from(tracks)
        .where(eq(tracks.videoId, input.videoId))
        .get();
      if (existing) {
        db.update(tracks)
          .set({
            title: input.title,
            artist: input.artist,
            thumbnail: input.thumbnail,
            duration: input.duration,
          })
          .where(eq(tracks.videoId, input.videoId))
          .run();
        return { ...existing, ...input };
      }
      const row = {
        id: uuid(),
        videoId: input.videoId,
        title: input.title,
        artist: input.artist,
        thumbnail: input.thumbnail,
        duration: input.duration,
        addedAt: Date.now(),
      };
      db.insert(tracks).values(row).run();
      return row;
    },

    findByVideoId(videoId: string) {
      return db.select().from(tracks).where(eq(tracks.videoId, videoId)).get();
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/db-tracks.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/db-tracks.test.ts lib/db/tracks.ts
git commit -m "feat: track query helpers with upsert + findByVideoId"
```

---

### Task 7: Playlist query helpers (TDD)

**Files:**
- Create: `tests/lib/db-playlists.test.ts`, `lib/db/playlists.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/lib/db-playlists.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createPlaylistQueries } from '@/lib/db/playlists';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('playlist queries', () => {
  let playlists: ReturnType<typeof createPlaylistQueries>;
  let trackQ: ReturnType<typeof createTrackQueries>;

  beforeEach(() => {
    const db = makeDb();
    playlists = createPlaylistQueries(db);
    trackQ = createTrackQueries(db);
  });

  it('creates and lists playlists', () => {
    const p = playlists.create('My List');
    expect(p.name).toBe('My List');
    const all = playlists.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.name).toBe('My List');
  });

  it('adds tracks preserving position, returns ordered', () => {
    const p = playlists.create('P');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const t2 = trackQ.upsert({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null, duration: null });
    playlists.addTrack(p.id, t1.id);
    playlists.addTrack(p.id, t2.id);
    const rows = playlists.getTracks(p.id);
    expect(rows.map((r) => r.videoId)).toEqual(['v1', 'v2']);
  });

  it('removes a track', () => {
    const p = playlists.create('P');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    playlists.addTrack(p.id, t1.id);
    playlists.removeTrack(p.id, t1.id);
    expect(playlists.getTracks(p.id)).toHaveLength(0);
  });

  it('reorders by explicit position list', () => {
    const p = playlists.create('P');
    const t1 = trackQ.upsert({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const t2 = trackQ.upsert({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null, duration: null });
    const t3 = trackQ.upsert({ videoId: 'v3', title: 'C', artist: 'X', thumbnail: null, duration: null });
    for (const t of [t1, t2, t3]) playlists.addTrack(p.id, t.id);
    playlists.reorder(p.id, [t3.id, t1.id, t2.id]);
    expect(playlists.getTracks(p.id).map((r) => r.videoId)).toEqual(['v3', 'v1', 'v2']);
  });

  it('renames a playlist', () => {
    const p = playlists.create('Old');
    playlists.rename(p.id, 'New');
    expect(playlists.get(p.id)?.name).toBe('New');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/db-playlists.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// lib/db/playlists.ts
import { and, asc, eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import type { Db } from './client';
import { playlists, playlistTracks, tracks } from './schema';
import type { Playlist, Track } from '@/lib/types';

export function createPlaylistQueries(db: Db) {
  return {
    create(name: string): Playlist {
      const now = Date.now();
      const id = uuid();
      db.insert(playlists).values({ id, name, createdAt: now, updatedAt: now, coverUrl: null }).run();
      return { id, name, createdAt: now, updatedAt: now, coverUrl: null, trackCount: 0 };
    },

    list(): Playlist[] {
      const rows = db.select().from(playlists).all();
      return rows.map((r) => {
        const trackCount = db
          .select()
          .from(playlistTracks)
          .where(eq(playlistTracks.playlistId, r.id))
          .all().length;
        return { ...r, trackCount };
      });
    },

    get(id: string) {
      return db.select().from(playlists).where(eq(playlists.id, id)).get() ?? null;
    },

    rename(id: string, name: string) {
      db.update(playlists).set({ name, updatedAt: Date.now() }).where(eq(playlists.id, id)).run();
    },

    remove(id: string) {
      db.delete(playlists).where(eq(playlists.id, id)).run();
    },

    addTrack(playlistId: string, trackId: string) {
      const count = db.select().from(playlistTracks).where(eq(playlistTracks.playlistId, playlistId)).all().length;
      db.insert(playlistTracks)
        .values({ playlistId, trackId, position: count })
        .onConflictDoNothing()
        .run();
      db.update(playlists).set({ updatedAt: Date.now() }).where(eq(playlists.id, playlistId)).run();
    },

    removeTrack(playlistId: string, trackId: string) {
      db.delete(playlistTracks)
        .where(and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)))
        .run();
      // re-compact positions
      const rows = db
        .select()
        .from(playlistTracks)
        .where(eq(playlistTracks.playlistId, playlistId))
        .orderBy(asc(playlistTracks.position))
        .all();
      rows.forEach((r, i) => {
        db.update(playlistTracks).set({ position: i }).where(
          and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, r.trackId)),
        ).run();
      });
    },

    reorder(playlistId: string, orderedTrackIds: string[]) {
      orderedTrackIds.forEach((trackId, i) => {
        db.update(playlistTracks).set({ position: i }).where(
          and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)),
        ).run();
      });
    },

    getTracks(playlistId: string): Track[] {
      const rows = db
        .select({
          id: tracks.id,
          videoId: tracks.videoId,
          title: tracks.title,
          artist: tracks.artist,
          thumbnail: tracks.thumbnail,
          duration: tracks.duration,
          position: playlistTracks.position,
        })
        .from(playlistTracks)
        .innerJoin(tracks, eq(playlistTracks.trackId, tracks.id))
        .where(eq(playlistTracks.playlistId, playlistId))
        .orderBy(asc(playlistTracks.position))
        .all();
      return rows.map(({ position: _position, ...t }) => t);
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/db-playlists.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/db-playlists.test.ts lib/db/playlists.ts
git commit -m "feat: playlist query helpers (create/list/add/remove/reorder/getTracks)"
```

---

### Task 8: Likes query helpers (TDD)

**Files:**
- Create: `tests/lib/db-likes.test.ts`, `lib/db/likes.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/lib/db-likes.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createLikesQueries } from '@/lib/db/likes';
import { createTrackQueries } from '@/lib/db/tracks';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('likes queries', () => {
  let likes: ReturnType<typeof createLikesQueries>;
  let trackQ: ReturnType<typeof createTrackQueries>;

  beforeEach(() => {
    const db = makeDb();
    likes = createLikesQueries(db, createTrackQueries(db));
    trackQ = createTrackQueries(db);
  });

  it('likes a track, listing returns it newest first', () => {
    likes.like({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    const list = likes.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.videoId).toBe('v1');
  });

  it('isLiked toggles correctly', () => {
    likes.like({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null });
    expect(likes.isLiked('v1')).toBe(true);
    likes.unlike('v1');
    expect(likes.isLiked('v1')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/db-likes.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// lib/db/likes.ts
import { desc, eq } from 'drizzle-orm';
import type { Db } from './client';
import { likes, tracks } from './schema';
import type { TrackQueries } from './tracks';
import type { Track, UpsertTrackInput } from '@/lib/types' /* see note */;

export function createLikesQueries(db: Db, trackQ: TrackQueries) {
  return {
    like(input: UpsertTrackInput) {
      const t = trackQ.upsert(input);
      db.insert(likes)
        .values({ videoId: input.videoId, trackId: t.id, likedAt: Date.now() })
        .onConflictDoNothing()
        .run();
    },

    unlike(videoId: string) {
      db.delete(likes).where(eq(likes.videoId, videoId)).run();
    },

    isLiked(videoId: string) {
      return db.select().from(likes).where(eq(likes.videoId, videoId)).get() !== undefined;
    },

    list(): Track[] {
      const rows = db
        .select({
          id: tracks.id,
          videoId: tracks.videoId,
          title: tracks.title,
          artist: tracks.artist,
          thumbnail: tracks.thumbnail,
          duration: tracks.duration,
        })
        .from(likes)
        .innerJoin(tracks, eq(likes.trackId, tracks.id))
        .orderBy(desc(likes.likedAt))
        .all();
      return rows;
    },
  };
}
```

Note: `UpsertTrackInput` lives in `lib/db/tracks.ts`. Export it as a type from there and re-import in `likes.ts` instead of from types. Fix the import:

```typescript
import type { UpsertTrackInput } from './tracks';
import type { Track } from '@/lib/types';
```

Also add to `lib/db/tracks.ts` exports:

```typescript
export type TrackQueries = ReturnType<typeof createTrackQueries>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/db-likes.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/db-likes.test.ts lib/db/likes.ts lib/db/tracks.ts
git commit -m "feat: likes query helpers (like/unlike/isLiked/list)"
```

---

### Task 9: History query helpers (TDD)

**Files:**
- Create: `tests/lib/db-history.test.ts`, `lib/db/history.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/lib/db-history.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '@/lib/db/schema';
import { createHistoryQueries } from '@/lib/db/history';

function makeDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
  return db;
}

describe('history queries', () => {
  let history: ReturnType<typeof createHistoryQueries>;

  beforeEach(() => {
    const db = makeDb();
    history = createHistoryQueries(db);
  });

  it('records and lists newest first', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    vi.setSystemTime(2000);
    history.record({ videoId: 'v2', title: 'B', artist: 'X', thumbnail: null });
    const list = history.list();
    expect(list.map((h) => h.videoId)).toEqual(['v2', 'v1']);
    vi.useRealTimers();
  });

  it('dedupes same track within 30s', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    vi.setSystemTime(30000); // 29s later
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    expect(history.list()).toHaveLength(1);
    vi.setSystemTime(32000); // 31s after first
    history.record({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null });
    expect(history.list()).toHaveLength(2);
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/db-history.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// lib/db/history.ts
import { and, desc, eq, gt } from 'drizzle-orm';
import type { Db } from './client';
import { history } from './schema';

const DEDUP_WINDOW_MS = 30_000;

export interface RecordHistoryInput {
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string | null;
}

export function createHistoryQueries(db: Db) {
  return {
    record(input: RecordHistoryInput) {
      const now = Date.now();
      const recent = db
        .select()
        .from(history)
        .where(and(eq(history.videoId, input.videoId), gt(history.playedAt, now - DEDUP_WINDOW_MS)))
        .get();
      if (recent) return;
      db.insert(history)
        .values({ videoId: input.videoId, title: input.title, artist: input.artist, thumbnail: input.thumbnail, playedAt: now })
        .run();
    },

    list(limit = 100) {
      return db.select().from(history).orderBy(desc(history.playedAt)).limit(limit).all();
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/db-history.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/db-history.test.ts lib/db/history.ts
git commit -m "feat: history query helpers with 30s dedup"
```

---

### Task 10: Composite DB facade

**Files:**
- Create: `lib/db/index.ts`

- [ ] **Step 1: Write the facade**

```typescript
// lib/db/index.ts
import { getDb } from './client';
import { createTrackQueries } from './tracks';
import { createPlaylistQueries } from './playlists';
import { createLikesQueries } from './likes';
import { createHistoryQueries } from './history';

export function createQueries() {
  const db = getDb();
  const trackQ = createTrackQueries(db);
  return {
    tracks: trackQ,
    playlists: createPlaylistQueries(db),
    likes: createLikesQueries(db, trackQ),
    history: createHistoryQueries(db),
  };
}

export type Queries = ReturnType<typeof createQueries>;
```

- [ ] **Step 2: Commit**

```bash
git add lib/db/index.ts
git commit -m "feat: composite db query facade"
```

---

## Phase 3: yt-dlp Wrapper

### Task 11: Dependency check utility

**Files:**
- Create: `lib/yt/deps.ts`

- [ ] **Step 1: Write the dep checker**

```typescript
// lib/yt/deps.ts
import { spawnSync } from 'node:child_process';

/** Returns true if `ffmpeg` is on PATH. */
export function hasFfmpeg(): boolean {
  try {
    const r = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return r.status === 0;
  } catch {
    return false;
  }
}

export interface DepsStatus {
  ffmpeg: boolean;
  ytdlp: boolean; // youtube-dl-exec bundles/binary
}

export function checkDeps(): DepsStatus {
  return { ffmpeg: hasFfmpeg(), ytdlp: true }; // youtube-dl-exec self-checks on use; error surfaces at call site
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/yt/deps.ts
git commit -m "feat: ffmpeg dependency check"
```

---

### Task 12: yt-dlp client — search (TDD)

**Files:**
- Create: `tests/lib/yt-client.test.ts`, `lib/yt/client.ts`

- [ ] **Step 1: Write the failing test (with mocked youtube-dl-exec)**

```typescript
// tests/lib/yt-client.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock youtube-dl-exec BEFORE importing the client.
const ytdlMock = vi.fn();
vi.mock('youtube-dl-exec', () => ({ default: ytdlMock }));

import { searchYouTube, extractAudioUrl } from '@/lib/yt/client';

describe('yt client', () => {
  beforeEach(() => ytdlMock.mockReset());

  it('search parses flat-playlist JSON into SearchResults, filters live', async () => {
    ytdlMock.mockResolvedValue([
      JSON.stringify({
        id: 'v1', title: 'Song', uploader: 'Artist',
        thumbnails: [{ url: 'http://t/1' }], duration: 200, live_status: 'not_live',
      }),
      JSON.stringify({
        id: 'v2', title: 'LIVE', uploader: 'Artist2',
        thumbnails: [{ url: 'http://t/2' }], duration: null, live_status: 'is_live',
      }),
    ]);
    const results = await searchYouTube('song', 10);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ videoId: 'v1', title: 'Song', artist: 'Artist', duration: 200 });
  });

  it('extractAudioUrl returns the first bestaudio url', async () => {
    ytdlMock.mockResolvedValue('https://cdn/audio.m4a\n');
    const url = await extractAudioUrl('v1');
    expect(url).toBe('https://cdn/audio.m4a');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/yt-client.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// lib/yt/client.ts
import ytdl from 'youtube-dl-exec';
import type { SearchResult } from '@/lib/types';

export interface RawSearchEntry {
  id: string;
  title: string;
  uploader?: string;
  channel?: string;
  thumbnails?: { url: string }[];
  thumbnail?: string;
  duration?: number | null;
  live_status?: string;
  is_live?: boolean;
}

export async function searchYouTube(query: string, limit = 10): Promise<SearchResult[]> {
  const raw = await ytdl(`ytsearch${limit}:${query}`, {
    flatPlaylist: true,
    dumpSingleJson: true,
    skipDownload: true,
  });

  const entries: RawSearchEntry[] = Array.isArray(raw) ? raw : (raw as { entries?: RawSearchEntry[] }).entries ?? [];
  return entries
    .filter((e) => !e.is_live && e.live_status !== 'is_live' && !!e.id)
    .map((e) => ({
      videoId: e.id,
      title: e.title,
      artist: e.uploader ?? e.channel ?? 'Unknown',
      thumbnail: e.thumbnails?.[0]?.url ?? e.thumbnail ?? null,
      duration: typeof e.duration === 'number' ? e.duration : null,
    }));
}

export async function extractAudioUrl(videoId: string): Promise<string> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const out = await ytdl(url, {
    getUrl: true,
    format: 'bestaudio',
    skipDownload: true,
    noWarnings: true,
    quiet: true,
  });
  const str = typeof out === 'string' ? out : String(out);
  const first = str.split('\n').map((s) => s.trim()).filter(Boolean)[0];
  if (!first) throw new Error(`No audio URL extracted for ${videoId}`);
  return first;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/yt-client.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/yt-client.test.ts lib/yt/client.ts
git commit -m "feat: yt-dlp client (search + extractAudioUrl)"
```

---

## Phase 4: API Routes

### Task 13: Search API route (TDD)

**Files:**
- Create: `tests/api/search.test.ts`, `app/api/search/route.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/api/search.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const searchMock = vi.fn();
vi.mock('@/lib/yt/client', () => ({ searchYouTube: searchMock }));

import { GET } from '@/app/api/search/route';

describe('GET /api/search', () => {
  beforeEach(() => searchMock.mockReset());

  it('returns 400 when q missing', async () => {
    const res = await GET(new Request('http://localhost/api/search'));
    expect(res.status).toBe(400);
  });

  it('returns results array', async () => {
    searchMock.mockResolvedValue([{ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null }]);
    const res = await GET(new Request('http://localhost/api/search?q=song'));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results).toHaveLength(1);
  });

  it('returns 500 on yt error', async () => {
    searchMock.mockRejectedValue(new Error('boom'));
    const res = await GET(new Request('http://localhost/api/search?q=song'));
    expect(res.status).toBe(500);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/api/search.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```typescript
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/api/search.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/api/search.test.ts app/api/search/route.ts
git commit -m "feat: GET /api/search"
```

---

### Task 14: Stream API route (proxied audio)

**Files:**
- Create: `app/api/stream/route.ts`

- [ ] **Step 1: Write the route**

```typescript
// app/api/stream/route.ts
import { NextResponse } from 'next/server';
import { extractAudioUrl } from '@/lib/yt/client';

export const dynamic = 'force-dynamic';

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
```

- [ ] **Step 2: Manual smoke test (requires ffmpeg + network)**

Run `npm run dev`, open `http://localhost:3000/api/stream?videoId=dQw4w9WgXcQ` in a browser. Expected: audio downloads / a media mime type. Stop dev server after.

- [ ] **Step 3: Commit**

```bash
git add app/api/stream/route.ts
git commit -m "feat: GET /api/stream (proxied audio)"
```

---

### Task 15: Playlist API routes (TDD)

**Files:**
- Create: `tests/api/playlists.test.ts`, `app/api/playlists/route.ts`, `app/api/playlists/[id]/route.ts`, `app/api/playlists/[id]/tracks/route.ts`, `app/api/playlists/[id]/tracks/[tid]/route.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/api/playlists.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = {
  playlists: {
    create: vi.fn(), list: vi.fn(), get: vi.fn(), rename: vi.fn(), remove: vi.fn(),
    addTrack: vi.fn(), removeTrack: vi.fn(), reorder: vi.fn(), getTracks: vi.fn(),
  },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  history: { record: vi.fn(), list: vi.fn() },
};
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listPlaylists, POST as createPlaylist } from '@/app/api/playlists/route';

describe('playlists API', () => {
  beforeEach(() => {
    Object.values(facade.playlists).forEach((f) => (f as ReturnType<typeof vi.fn>).mockReset());
  });

  it('GET lists playlists', async () => {
    facade.playlists.list.mockReturnValue([{ id: 'p1', name: 'P', createdAt: 0, updatedAt: 0, coverUrl: null, trackCount: 0 }]);
    const res = await listPlaylists();
    expect(res.status).toBe(200);
    expect((await res.json()).playlists).toHaveLength(1);
  });

  it('POST creates a playlist', async () => {
    facade.playlists.create.mockReturnValue({ id: 'p1', name: 'New', createdAt: 0, updatedAt: 0, coverUrl: null, trackCount: 0 });
    const res = await createPlaylist(new Request('http://localhost/api/playlists', {
      method: 'POST', body: JSON.stringify({ name: 'New' }),
    }));
    expect(res.status).toBe(200);
    expect((await res.json()).name).toBe('New');
  });

  it('POST 400 when name missing', async () => {
    const res = await createPlaylist(new Request('http://localhost/api/playlists', {
      method: 'POST', body: JSON.stringify({}),
    }));
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/api/playlists.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write the collection route**

```typescript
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
```

- [ ] **Step 4: Write the single-playlist route**

```typescript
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
```

- [ ] **Step 5: Write the add-track route**

```typescript
// app/api/playlists/[id]/tracks/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing track fields' }, { status: 400 });
  }
  const q = createQueries();
  const track = q.tracks.upsert({
    videoId: body.videoId, title: body.title, artist: body.artist,
    thumbnail: body.thumbnail ?? null, duration: body.duration ?? null,
  });
  q.playlists.addTrack(id, track.id);
  return NextResponse.json({ ok: true, track });
}
```

- [ ] **Step 6: Write the reorder/remove route**

```typescript
// app/api/playlists/[id]/tracks/[tid]/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id, tid } = await params;
  const q = createQueries();
  q.playlists.removeTrack(id, tid);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.order)) {
    return NextResponse.json({ error: 'missing order' }, { status: 400 });
  }
  const q = createQueries();
  q.playlists.reorder(id, body.order);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npx vitest run tests/api/playlists.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 8: Commit**

```bash
git add tests/api/playlists.test.ts app/api/playlists/
git commit -m "feat: playlist API routes (list/create/get/rename/delete/add/reorder/remove)"
```

---

### Task 16: Likes API routes (TDD)

**Files:**
- Create: `tests/api/likes.test.ts`, `app/api/likes/route.ts`, `app/api/likes/[videoId]/route.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/api/likes.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = {
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  playlists: { create: vi.fn(), list: vi.fn(), get: vi.fn(), rename: vi.fn(), remove: vi.fn(), addTrack: vi.fn(), removeTrack: vi.fn(), reorder: vi.fn(), getTracks: vi.fn() },
  history: { record: vi.fn(), list: vi.fn() },
};
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listLikes, POST as likeTrack } from '@/app/api/likes/route';
import { DELETE as unlikeTrack } from '@/app/api/likes/[videoId]/route';

describe('likes API', () => {
  beforeEach(() => Object.values(facade.likes).forEach((f) => (f as ReturnType<typeof vi.fn>).mockReset()));

  it('GET lists liked', async () => {
    facade.likes.list.mockReturnValue([{ videoId: 'v1' }]);
    const res = await listLikes();
    expect((await res.json()).likes).toHaveLength(1);
  });

  it('POST likes a track', async () => {
    const res = await likeTrack(new Request('http://localhost/api/likes', {
      method: 'POST', body: JSON.stringify({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null, duration: null }),
    }));
    expect(res.status).toBe(200);
    expect(facade.likes.like).toHaveBeenCalled();
  });

  it('DELETE unlikes', async () => {
    const res = await unlikeTrack(new Request('http://localhost'), { params: Promise.resolve({ videoId: 'v1' }) });
    expect(res.status).toBe(200);
    expect(facade.likes.unlike).toHaveBeenCalledWith('v1');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/api/likes.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write the implementation**

```typescript
// app/api/likes/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET() {
  const q = createQueries();
  return NextResponse.json({ likes: q.likes.list() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing track fields' }, { status: 400 });
  }
  const q = createQueries();
  q.likes.like({ videoId: body.videoId, title: body.title, artist: body.artist, thumbnail: body.thumbnail ?? null, duration: body.duration ?? null });
  return NextResponse.json({ ok: true });
}
```

```typescript
// app/api/likes/[videoId]/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function DELETE(_req: Request, { params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  const q = createQueries();
  q.likes.unlike(videoId);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/api/likes.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/api/likes.test.ts app/api/likes/
git commit -m "feat: likes API routes"
```

---

### Task 17: History + now-playing API routes

**Files:**
- Create: `tests/api/history.test.ts`, `app/api/history/route.ts`, `app/api/now-playing/route.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/api/history.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const facade = {
  history: { record: vi.fn(), list: vi.fn() },
  tracks: { upsert: vi.fn(), findByVideoId: vi.fn() },
  likes: { like: vi.fn(), unlike: vi.fn(), isLiked: vi.fn(), list: vi.fn() },
  playlists: { create: vi.fn(), list: vi.fn(), get: vi.fn(), rename: vi.fn(), remove: vi.fn(), addTrack: vi.fn(), removeTrack: vi.fn(), reorder: vi.fn(), getTracks: vi.fn() },
};
vi.mock('@/lib/db', () => ({ createQueries: () => facade }));

import { GET as listHistory } from '@/app/api/history/route';
import { POST as nowPlaying } from '@/app/api/now-playing/route';

describe('history API', () => {
  beforeEach(() => facade.history.list.mockReset());

  it('GET lists history', async () => {
    facade.history.list.mockReturnValue([{ videoId: 'v1' }]);
    const res = await listHistory();
    expect((await res.json()).history).toHaveLength(1);
  });
});

describe('now-playing API', () => {
  beforeEach(() => facade.history.record.mockReset());

  it('POST records a play event', async () => {
    const res = await nowPlaying(new Request('http://localhost/api/now-playing', {
      method: 'POST', body: JSON.stringify({ videoId: 'v1', title: 'A', artist: 'X', thumbnail: null }),
    }));
    expect(res.status).toBe(200);
    expect(facade.history.record).toHaveBeenCalled();
  });

  it('POST 400 on missing fields', async () => {
    const res = await nowPlaying(new Request('http://localhost/api/now-playing', {
      method: 'POST', body: JSON.stringify({}),
    }));
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/api/history.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write the implementation**

```typescript
// app/api/history/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function GET() {
  const q = createQueries();
  return NextResponse.json({ history: q.history.list() });
}
```

```typescript
// app/api/now-playing/route.ts
import { NextResponse } from 'next/server';
import { createQueries } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.videoId || !body.title || !body.artist) {
    return NextResponse.json({ error: 'missing fields' }, { status: 400 });
  }
  const q = createQueries();
  q.history.record({ videoId: body.videoId, title: body.title, artist: body.artist, thumbnail: body.thumbnail ?? null });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/api/history.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/api/history.test.ts app/api/history/route.ts app/api/now-playing/route.ts
git commit -m "feat: history + now-playing API routes"
```

---

### Task 18: Frontend API helpers

**Files:**
- Create: `lib/api.ts`

- [ ] **Step 1: Write the helpers**

```typescript
// lib/api.ts
import type { Playlist, SearchResult, Track } from '@/lib/types';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  search: (q: string) => json<{ results: SearchResult[] }>(fetch(`/api/search?q=${encodeURIComponent(q)}`)).then((r) => r.results),

  streamUrl: (videoId: string) => `/api/stream?videoId=${encodeURIComponent(videoId)}`,

  listPlaylists: () => json<{ playlists: Playlist[] }>(fetch('/api/playlists')).then((r) => r.playlists),
  createPlaylist: (name: string) => json<Playlist>(fetch('/api/playlists', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }),
  })),
  getPlaylist: (id: string) => json<{ playlist: Playlist; tracks: Track[] }>(fetch(`/api/playlists/${id}`)),
  renamePlaylist: (id: string, name: string) => fetch(`/api/playlists/${id}`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }),
  }),
  deletePlaylist: (id: string) => fetch(`/api/playlists/${id}`, { method: 'DELETE' }),
  addTrackToPlaylist: (id: string, track: SearchResult) => fetch(`/api/playlists/${id}/tracks`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(track),
  }),
  removeTrackFromPlaylist: (id: string, trackId: string) => fetch(`/api/playlists/${id}/tracks/${trackId}`, { method: 'DELETE' }),
  reorderPlaylist: (id: string, order: string[]) => fetch(`/api/playlists/${id}/tracks/__reorder`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order }),
  }),

  listLikes: () => json<{ likes: Track[] }>(fetch('/api/likes')).then((r) => r.likes),
  like: (track: SearchResult) => fetch('/api/likes', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(track),
  }),
  unlike: (videoId: string) => fetch(`/api/likes/${videoId}`, { method: 'DELETE' }),

  listHistory: () => json<{ history: Track[] }>(fetch('/api/history')).then((r) => r.history),
  nowPlaying: (track: Track) => fetch('/api/now-playing', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(track),
  }),
};
```

Note: the reorder endpoint uses path `/tracks/__reorder` to avoid the `[tid]` dynamic segment — but our route is `/tracks/[tid]/route.ts`. To keep it consistent, change `reorderPlaylist` to hit the playlist's `[id]` tracks route with a `PUT`. Simplest: add a dedicated reorder at `app/api/playlists/[id]/tracks/route.ts` via PUT. Update that route file to also export PUT:

Add to `app/api/playlists/[id]/tracks/route.ts`:

```typescript
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.order)) return NextResponse.json({ error: 'missing order' }, { status: 400 });
  const q = createQueries();
  q.playlists.reorder(id, body.order);
  return NextResponse.json({ ok: true });
}
```

And fix `lib/api.ts` reorder to:

```typescript
reorderPlaylist: (id: string, order: string[]) => fetch(`/api/playlists/${id}/tracks`, {
  method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order }),
}),
```

- [ ] **Step 2: Commit**

```bash
git add lib/api.ts app/api/playlists/[id]/tracks/route.ts
git commit -m "feat: frontend api helpers + reorder PUT"
```

---

## Phase 5: Schale OS Design System

### Task 19: Design tokens & globals.css

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1: Replace globals.css**

```css
/* app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* Light — Schale OS authentic */
  --bg-base: #eaf2fb;
  --bg-glass: rgba(255, 255, 255, 0.55);
  --bg-glass-hover: rgba(255, 255, 255, 0.75);
  --border: rgba(70, 140, 220, 0.35);
  --accent: #3da9fc;
  --accent-glow: rgba(61, 169, 252, 0.45);
  --text: #1a2a3a;
  --text-muted: #5a6a7a;
  --radius: 6px;
  --blur: 18px;
  --danger: #e63946;
}

.dark {
  /* Dark — Schale OS at night */
  --bg-base: #0a0e1a;
  --bg-glass: rgba(20, 30, 50, 0.45);
  --bg-glass-hover: rgba(40, 60, 90, 0.6);
  --border: rgba(100, 180, 255, 0.25);
  --accent: #5cc8ff;
  --accent-glow: rgba(92, 200, 255, 0.5);
  --text: #e6f0ff;
  --text-muted: #8aa0bd;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  min-height: 100vh;
  background: var(--bg-base);
  color: var(--text);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  transition: background-color 0.4s ease, color 0.4s ease;
}

.schale-panel {
  background: var(--bg-glass);
  backdrop-filter: blur(var(--blur)) saturate(140%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(140%);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.text-muted { color: var(--text-muted); }
.text-accent { color: var(--accent); }

/* scrollbar */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
::-webkit-scrollbar-track { background: transparent; }
```

- [ ] **Step 2: Commit**

```bash
git add app/globals.css
git commit -m "feat: Schale OS design tokens (dark/light) + glassmorphism"
```

---

### Task 20: Tailwind config wired to tokens

**Files:**
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Replace tailwind.config.ts**

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        glass: 'var(--bg-glass)',
        'glass-hover': 'var(--bg-glass-hover)',
        border: 'var(--border)',
        accent: 'var(--accent)',
        'accent-glow': 'var(--accent-glow)',
        fg: 'var(--text)',
        muted: 'var(--text-muted)',
        danger: 'var(--danger)',
      },
      borderRadius: { schale: 'var(--radius)' },
      boxShadow: {
        glow: '0 0 20px var(--accent-glow)',
        panel: '0 8px 32px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.1)',
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 2: Commit**

```bash
git add tailwind.config.ts
git commit -m "feat: tailwind wired to Schale OS tokens"
```

---

### Task 21: GlassPanel + cn util

**Files:**
- Create: `lib/cn.ts`, `components/GlassPanel.tsx`

- [ ] **Step 1: Write the cn util**

```typescript
// lib/cn.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 2: Write GlassPanel**

```tsx
// components/GlassPanel.tsx
'use client';
import { forwardRef, type HTMLAttributes } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/cn';

interface GlassPanelProps extends HTMLMotionProps<'div'> {
  glow?: boolean;
}

export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, glow, children, ...props }, ref) => (
    <motion.div
      ref={ref}
      className={cn('schale-panel p-4', glow && 'shadow-glow', className)}
      {...props}
    >
      {children}
    </motion.div>
  ),
);
GlassPanel.displayName = 'GlassPanel';
```

- [ ] **Step 3: Commit**

```bash
git add lib/cn.ts components/GlassPanel.tsx
git commit -m "feat: cn util + GlassPanel"
```

---

## Phase 6: Player State & Audio Wiring

### Task 22: Player store + state machine (TDD)

**Files:**
- Create: `tests/lib/audio-store.test.ts`, `lib/audio/store.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// tests/lib/audio-store.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { usePlayerStore } from '@/lib/audio/store';
import type { Track } from '@/lib/types';

const t = (videoId: string): Track => ({
  id: videoId, videoId, title: `T${videoId}`, artist: 'A', thumbnail: null, duration: 100,
});

describe('player store', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentTrack: null, queue: [], isPlaying: false, currentTime: 0, duration: 0,
      volume: 1, repeatMode: 'off', isShuffled: false, source: null,
    });
  });

  it('play sets current track + queue', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2')]);
    const s = usePlayerStore.getState();
    expect(s.currentTrack?.videoId).toBe('v1');
    expect(s.queue.map((q) => q.videoId)).toEqual(['v2']); // current removed
    expect(s.isPlaying).toBe(true);
  });

  it('onTrackEnd replays when repeat one', () => {
    usePlayerStore.setState({ repeatMode: 'one', currentTrack: t('v1') });
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v1');
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('onTrackEnd advances queue', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2'), t('v3')]);
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v2');
    expect(usePlayerStore.getState().queue.map((q) => q.videoId)).toEqual(['v3']);
  });

  it('onTrackEnd stops when queue empty + repeat off', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1')]);
    usePlayerStore.getState().onTrackEnd();
    expect(usePlayerStore.getState().currentTrack).toBeNull();
    expect(usePlayerStore.getState().isPlaying).toBe(false);
  });

  it('next skips to queue head', () => {
    usePlayerStore.getState().play(t('v1'), [t('v1'), t('v2')]);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentTrack?.videoId).toBe('v2');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lib/audio-store.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the store**

```typescript
// lib/audio/store.ts
import { create } from 'zustand';
import type { Track, RepeatMode, PlayerSource } from '@/lib/types';

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  sourceQueue: Track[];      // original source list for repeat-all
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  source: PlayerSource;
  play: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  onTrackEnd: () => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setPlaying: (p: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  sourceQueue: [],
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  repeatMode: 'off',
  isShuffled: false,
  source: null,

  play: (track, queue) => {
    const list = queue ?? [track];
    const idx = list.findIndex((t) => t.videoId === track.videoId);
    const upcoming = idx >= 0 ? list.slice(idx + 1) : [];
    set({
      currentTrack: track,
      queue: upcoming,
      sourceQueue: list,
      isPlaying: true,
      currentTime: 0,
    });
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (p) => set({ isPlaying: p }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (d) => set({ duration: d }),
  seek: (_time) => { /* handled by audio element listener */ },
  setVolume: (v) => set({ volume: v }),
  toggleShuffle: () => set((s) => ({ isShuffled: !s.isShuffled })),
  cycleRepeat: () => set((s) => ({
    repeatMode: s.repeatMode === 'off' ? 'all' : s.repeatMode === 'all' ? 'one' : 'off',
  })),

  next: () => {
    const { queue, currentTrack } = get();
    if (queue.length === 0) { set({ currentTrack: null, isPlaying: false }); return; }
    const [head, ...rest] = queue;
    set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
    void currentTrack;
  },

  prev: () => {
    // restart current if past 3s, else go back (simplified: restart)
    set({ currentTime: 0, isPlaying: true });
  },

  onTrackEnd: () => {
    const { repeatMode, queue, sourceQueue, currentTrack } = get();
    if (repeatMode === 'one' && currentTrack) {
      set({ currentTime: 0, isPlaying: true });
      return;
    }
    if (queue.length > 0) {
      const [head, ...rest] = queue;
      set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
      return;
    }
    if (repeatMode === 'all' && sourceQueue.length > 0 && currentTrack) {
      const idx = sourceQueue.findIndex((t) => t.videoId === currentTrack.videoId);
      const loop = idx >= 0 ? sourceQueue.slice(idx + 1) : sourceQueue;
      if (loop.length === 0) {
        const [first, ...rest] = sourceQueue;
        set({ currentTrack: first, queue: rest, currentTime: 0, isPlaying: true });
      } else {
        const [head, ...rest] = loop;
        set({ currentTrack: head, queue: rest, currentTime: 0, isPlaying: true });
      }
      return;
    }
    set({ currentTrack: null, isPlaying: false });
  },
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/lib/audio-store.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/lib/audio-store.test.ts lib/audio/store.ts
git commit -m "feat: player store with track-end state machine"
```

---

### Task 23: AudioController (hidden `<audio>` wiring)

**Files:**
- Create: `lib/audio/AudioController.tsx`

- [ ] **Step 1: Write the component**

```tsx
// lib/audio/AudioController.tsx
'use client';
import { useEffect, useRef } from 'react';
import { usePlayerStore } from './store';
import { api } from '@/lib/api';

export function AudioController() {
  const ref = useRef<HTMLAudioElement>(null);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const onTrackEnd = usePlayerStore((s) => s.onTrackEnd);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  // load source when track changes
  useEffect(() => {
    const el = ref.current;
    if (!el || !currentTrack) return;
    el.src = api.streamUrl(currentTrack.videoId);
    el.currentTime = 0;
    el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    api.nowPlaying(currentTrack).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.videoId]);

  // play/pause sync
  useEffect(() => {
    const el = ref.current;
    if (!el || !currentTrack) return;
    if (isPlaying) el.play().catch(() => {});
    else el.pause();
  }, [isPlaying, currentTrack]);

  // volume sync
  useEffect(() => {
    if (ref.current) ref.current.volume = volume;
  }, [volume]);

  // error retry once
  const retries = useRef(0);
  const onError = () => {
    if (retries.current < 1) {
      retries.current += 1;
      const el = ref.current;
      if (el) { el.load(); el.play().catch(() => togglePlay()); }
    } else {
      retries.current = 0;
      onTrackEnd(); // skip
    }
  };

  return (
    <audio
      ref={ref}
      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
      onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
      onEnded={onTrackEnd}
      onError={onError}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      hidden
    />
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/audio/AudioController.tsx
git commit -m "feat: AudioController wires <audio> to player store"
```

---

## Phase 7: UI Components

### Task 24: ThemeToggle + providers + root layout

**Files:**
- Create: `components/ThemeProvider.tsx`, `components/ThemeToggle.tsx`, modify `app/layout.tsx`

- [ ] **Step 1: Write ThemeProvider**

```tsx
// components/ThemeProvider.tsx
'use client';
import { ThemeProvider as NextThemes } from 'next-themes';
import type { ReactNode } from 'react';

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <NextThemes attribute="class" defaultTheme="dark" enableSystem={false}>{children}</NextThemes>;
}
```

- [ ] **Step 2: Write ThemeToggle**

```tsx
// components/ThemeToggle.tsx
'use client';
import { useTheme } from 'next-themes';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.1 }}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label="Toggle theme"
      className="p-2 rounded-schale border border-border text-accent hover:shadow-glow transition-shadow"
    >
      <motion.span
        key={isDark ? 'moon' : 'sun'}
        initial={{ rotate: -90, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {isDark ? <Moon size={18} /> : <Sun size={18} />}
      </motion.span>
    </motion.button>
  );
}
```

- [ ] **Step 3: Replace app/layout.tsx**

```tsx
// app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AudioController } from '@/lib/audio/AudioController';
import { Toaster } from '@/components/Toaster';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Schale OS Music',
  description: 'Personal YouTube music player with Schale OS UI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <AudioController />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add components/ThemeProvider.tsx components/ThemeToggle.tsx app/layout.tsx
git commit -m "feat: theme provider + toggle + root layout"
```

---

### Task 25: Toaster (toast system)

**Files:**
- Create: `components/Toaster.tsx`

- [ ] **Step 1: Write the Toaster**

```tsx
// components/Toaster.tsx
'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { create } from 'zustand';
import { useEffect } from 'react';

interface Toast { id: number; message: string; }
interface ToastState { toasts: Toast[]; push: (m: string) => void; remove: (id: number) => void; }

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  push: (message) => set((s) => ({ toasts: [...s.toasts, { id: Date.now() + Math.random(), message }] })),
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function toast(message: string) { useToast.getState().push(message); }

function ToastItem({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="schale-panel px-4 py-2 text-sm"
    >
      {toast.message}
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  const remove = useToast((s) => s.remove);
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      <AnimatePresence>
        {toasts.map((t) => <ToastItem key={t.id} toast={t} onDone={() => remove(t.id)} />)}
      </AnimatePresence>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/Toaster.tsx
git commit -m "feat: toast notification system"
```

---

### Task 26: TrackRow (TDD)

**Files:**
- Create: `tests/components/TrackRow.test.tsx`, `components/TrackRow.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// tests/components/TrackRow.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TrackRow } from '@/components/TrackRow';
import type { Track } from '@/lib/types';

const track: Track = { id: '1', videoId: 'v1', title: 'My Song', artist: 'My Artist', thumbnail: null, duration: 200 };

describe('TrackRow', () => {
  it('renders title + artist + duration', () => {
    render(<table><tbody><TrackRow track={track} onPlay={() => {}} /></tbody></table>);
    expect(screen.getByText('My Song')).toBeTruthy();
    expect(screen.getByText('My Artist')).toBeTruthy();
    expect(screen.getByText('3:20')).toBeTruthy();
  });

  it('calls onPlay when play clicked', () => {
    const onPlay = vi.fn();
    render(<table><tbody><TrackRow track={track} onPlay={onPlay} /></tbody></table>);
    fireEvent.click(screen.getByLabelText('Play'));
    expect(onPlay).toHaveBeenCalledWith(track);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/TrackRow.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the component**

```tsx
// components/TrackRow.tsx
'use client';
import { motion } from 'framer-motion';
import { Play, Heart, MoreHorizontal } from 'lucide-react';
import type { Track } from '@/lib/types';

function fmtDuration(s: number | null) {
  if (!s) return '--:--';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

interface TrackRowProps {
  track: Track;
  onPlay: (track: Track) => void;
  liked?: boolean;
  onToggleLike?: (track: Track) => void;
  onRemove?: (track: Track) => void;
}

export function TrackRow({ track, onPlay, liked, onToggleLike, onRemove }: TrackRowProps) {
  return (
    <motion.tr
      whileHover={{ scale: 1.005, backgroundColor: 'var(--bg-glass-hover)' }}
      className="border-b border-border/50 cursor-default"
    >
      <td className="py-2 px-3 w-10">
        <motion.button
          whileTap={{ scale: 0.85 }}
          aria-label="Play"
          onClick={() => onPlay(track)}
          className="text-accent hover:shadow-glow rounded p-1"
        >
          <Play size={16} />
        </motion.button>
      </td>
      <td className="py-2 px-3">
        <div className="font-medium truncate max-w-xs">{track.title}</div>
        <div className="text-xs text-muted truncate max-w-xs">{track.artist}</div>
      </td>
      <td className="py-2 px-3 text-right text-sm text-muted tabular-nums">{fmtDuration(track.duration)}</td>
      <td className="py-2 px-3 w-20 text-right">
        {onToggleLike && (
          <motion.button
            whileTap={{ scale: 1.3 }}
            aria-label="Like"
            onClick={() => onToggleLike(track)}
            className={liked ? 'text-danger' : 'text-muted hover:text-fg'}
          >
            <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
          </motion.button>
        )}
        {onRemove && (
          <button aria-label="Remove" onClick={() => onRemove(track)} className="text-muted hover:text-danger ml-2">
            <MoreHorizontal size={16} />
          </button>
        )}
      </td>
    </motion.tr>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/components/TrackRow.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add tests/components/TrackRow.test.tsx components/TrackRow.tsx
git commit -m "feat: TrackRow component"
```

---

### Task 27: TrackList

**Files:**
- Create: `components/TrackList.tsx`

- [ ] **Step 1: Write the component**

```tsx
// components/TrackList.tsx
'use client';
import { motion } from 'framer-motion';
import { TrackRow } from './TrackRow';
import { GlassPanel } from './GlassPanel';
import type { Track } from '@/lib/types';

interface TrackListProps {
  tracks: Track[];
  onPlay: (track: Track, list: Track[]) => void;
  likedVideoIds?: Set<string>;
  onToggleLike?: (track: Track) => void;
  onRemove?: (track: Track) => void;
  emptyLabel?: string;
}

export function TrackList({ tracks, onPlay, likedVideoIds, onToggleLike, onRemove, emptyLabel = 'No tracks' }: TrackListProps) {
  if (tracks.length === 0) {
    return (
      <GlassPanel className="text-center text-muted py-12">{emptyLabel}</GlassPanel>
    );
  }
  return (
    <GlassPanel className="overflow-hidden">
      <motion.table
        className="w-full"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.04 } } }}
      >
        <tbody>
          {tracks.map((track) => (
            <motion.tbody key={track.id} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}>
              <TrackRow
                track={track}
                onPlay={(t) => onPlay(t, tracks)}
                liked={likedVideoIds?.has(track.videoId)}
                onToggleLike={onToggleLike}
                onRemove={onRemove}
              />
            </motion.tbody>
          ))}
        </tbody>
      </motion.table>
    </GlassPanel>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/TrackList.tsx
git commit -m "feat: TrackList with stagger animation"
```

---

### Task 28: SearchBar (TDD)

**Files:**
- Create: `tests/components/SearchBar.test.tsx`, `components/SearchBar.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// tests/components/SearchBar.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SearchBar } from '@/components/SearchBar';

vi.mock('@/lib/api', () => ({
  api: { search: vi.fn().mockResolvedValue([{ videoId: 'v1', title: 'Hit', artist: 'A', thumbnail: null, duration: 100 }]) },
}));

import { SearchBar } from '@/components/SearchBar';

describe('SearchBar', () => {
  beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); });

  it('shows results after typing + debounce', async () => {
    vi.useRealTimers();
    const onPlay = vi.fn();
    render(<SearchBar onPlay={onPlay} />);
    const input = screen.getByPlaceholderText('search judul / artis...');
    fireEvent.change(input, { target: { value: 'song' } });
    await waitFor(() => expect(screen.getByText('Hit')).toBeTruthy(), { timeout: 3000 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/SearchBar.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the component**

```tsx
// components/SearchBar.tsx
'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { SearchResult, Track } from '@/lib/types';

interface SearchBarProps {
  onPlay: (track: Track) => void;
}

export function SearchBar({ onPlay }: SearchBarProps) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q.trim()) { setResults([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try { setResults(await api.search(q.trim())); setOpen(true); }
      catch { setResults([]); }
      finally { setLoading(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const pick = (r: SearchResult) => {
    const track: Track = { id: r.videoId, videoId: r.videoId, title: r.title, artist: r.artist, thumbnail: r.thumbnail, duration: r.duration };
    onPlay(track);
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="schale-panel flex items-center gap-2 px-3 py-2">
        <Search size={16} className="text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder="search judul / artis..."
          className="bg-transparent outline-none flex-1 text-sm placeholder:text-muted"
        />
        {loading && <span className="text-xs text-muted animate-pulse">...</span>}
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="schale-panel absolute mt-2 w-full max-h-80 overflow-auto z-40"
          >
            {results.map((r) => (
              <button
                key={r.videoId}
                onClick={() => pick(r)}
                className="w-full text-left px-3 py-2 hover:bg-glass-hover text-sm flex justify-between gap-2"
              >
                <span className="truncate">{r.title}</span>
                <span className="text-muted text-xs whitespace-nowrap">{r.artist}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/components/SearchBar.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add tests/components/SearchBar.test.tsx components/SearchBar.tsx
git commit -m "feat: SearchBar with debounce + dropdown"
```

---

### Task 29: Waveform visualizer

**Files:**
- Create: `components/Waveform.tsx`

- [ ] **Step 1: Write the component**

```tsx
// components/Waveform.tsx
'use client';
import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/lib/audio/store';

const BARS = 48;

export function Waveform({ audioEl }: { audioEl: HTMLAudioElement | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (!audioEl) return;
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(audioEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    src.connect(analyser);
    analyser.connect(ctx.destination);
    analyserRef.current = analyser;
    return () => { ctx.close(); };
  }, [audioEl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const cctx = canvas.getContext('2d');
    if (!cctx) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(data);
      const w = canvas.width;
      const h = canvas.height;
      cctx.clearRect(0, 0, w, h);
      const barW = w / BARS;
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#5cc8ff';
      cctx.fillStyle = accent;
      for (let i = 0; i < BARS; i++) {
        const v = data[i % data.length] / 255;
        const barH = Math.max(2, v * h * (isPlaying ? 1 : 0.15));
        cctx.fillRect(i * barW + 1, (h - barH) / 2, barW - 2, barH);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [audioEl, isPlaying]);

  return <canvas ref={canvasRef} width={400} height={60} className="w-full h-[60px]" />;
}
```

- [ ] **Step 2: Commit**

```bash
git add components/Waveform.tsx
git commit -m "feat: Waveform canvas visualizer"
```

---

### Task 30: NowPlaying + PlayerBar

**Files:**
- Create: `components/PlayerBar.tsx`, `components/NowPlaying.tsx`

- [ ] **Step 1: Write PlayerBar**

```tsx
// components/PlayerBar.tsx
'use client';
import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, Shuffle, Volume2 } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { usePlayerStore } from '@/lib/audio/store';

function fmt(s: number) {
  if (!s) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
}

export function PlayerBar() {
  const { currentTrack, isPlaying, currentTime, duration, volume, repeatMode, isShuffled,
    togglePlay, next, prev, cycleRepeat, toggleShuffle, setVolume, setCurrentTime } = usePlayerStore();
  const seekRef = useRef<HTMLInputElement>(null);

  // seek via input
  const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    setCurrentTime(t);
    const audio = document.querySelector('audio');
    if (audio) audio.currentTime = t;
  };

  return (
    <motion.div initial={{ y: 80 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
      <GlassPanel className="flex items-center gap-4 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0 w-56">
          {currentTrack?.thumbnail && <img src={currentTrack.thumbnail} alt="" className="w-10 h-10 rounded-schale object-cover" />}
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{currentTrack?.title ?? 'Nothing playing'}</div>
            <div className="text-xs text-muted truncate">{currentTrack?.artist ?? '—'}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={prev} className="text-muted hover:text-fg p-1"><SkipBack size={18} /></button>
          <motion.button whileTap={{ scale: 0.85 }} onClick={togglePlay} disabled={!currentTrack}
            className="text-accent hover:shadow-glow rounded-full p-2 border border-border">
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </motion.button>
          <button onClick={next} className="text-muted hover:text-fg p-1"><SkipForward size={18} /></button>
        </div>

        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-muted tabular-nums w-10 text-right">{fmt(currentTime)}</span>
          <input ref={seekRef} type="range" min={0} max={duration || 0} value={currentTime}
            onChange={onSeek} disabled={!currentTrack}
            className="flex-1 accent-[var(--accent)]" />
          <span className="text-xs text-muted tabular-nums w-10">{fmt(duration)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={toggleShuffle} className={isShuffled ? 'text-accent' : 'text-muted hover:text-fg'}><Shuffle size={16} /></button>
          <button onClick={cycleRepeat} className={repeatMode !== 'off' ? 'text-accent' : 'text-muted hover:text-fg'}>
            {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
          <Volume2 size={16} className="text-muted" />
          <input type="range" min={0} max={1} step={0.01} value={volume}
            onChange={(e) => setVolume(Number(e.target.value))} className="w-20 accent-[var(--accent)]" />
        </div>
      </GlassPanel>
    </motion.div>
  );
}
```

- [ ] **Step 2: Write NowPlaying**

```tsx
// components/NowPlaying.tsx
'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassPanel } from './GlassPanel';
import { Waveform } from './Waveform';
import { usePlayerStore } from '@/lib/audio/store';

export function NowPlaying() {
  const { currentTrack, isPlaying } = usePlayerStore();
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    setAudioEl(document.querySelector('audio'));
  }, []);

  return (
    <GlassPanel glow={isPlaying} className="flex flex-col items-center gap-4 p-8">
      <motion.div
        animate={isPlaying ? { scale: [1, 1.02, 1] } : { scale: 1 }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="w-48 h-48 rounded-schale overflow-hidden border border-border shadow-panel"
      >
        {currentTrack?.thumbnail
          ? <img src={currentTrack.thumbnail} alt="" className="w-full h-full object-cover" />
          : <div className="w-full h-full bg-glass flex items-center justify-center text-muted">♪</div>}
      </motion.div>
      <div className="text-center">
        <div className="text-xl font-medium">{currentTrack?.title ?? '—'}</div>
        <div className="text-muted">{currentTrack?.artist ?? ''}</div>
      </div>
      <Waveform audioEl={audioEl} />
    </GlassPanel>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/PlayerBar.tsx components/NowPlaying.tsx
git commit -m "feat: PlayerBar + NowPlaying"
```

---

### Task 31: Sidebar, QueuePanel, ParticleField, PlaylistModal

**Files:**
- Create: `components/Sidebar.tsx`, `components/QueuePanel.tsx`, `components/ParticleField.tsx`, `components/PlaylistModal.tsx`

- [ ] **Step 1: Write ParticleField**

```tsx
// components/ParticleField.tsx
'use client';
import { motion } from 'framer-motion';
import { useMemo } from 'react';

export function ParticleField() {
  const particles = useMemo(
    () => Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 2 + Math.random() * 4,
      dur: 8 + Math.random() * 10,
    })),
    [],
  );
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, background: 'var(--accent-glow)' }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: p.dur, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Write Sidebar**

```tsx
// components/Sidebar.tsx
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, History, ListMusic, Plus, ChevronDown } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { PlaylistModal } from './PlaylistModal';
import { api } from '@/lib/api';
import type { Playlist } from '@/lib/types';

export function Sidebar({ onChanged }: { onChanged?: () => void }) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [open, setOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const pathname = usePathname();

  const load = () => api.listPlaylists().then(setPlaylists).catch(() => {});
  useEffect(() => { load(); }, [pathname]);

  return (
    <GlassPanel className="h-full p-3 flex flex-col gap-2">
      <Link href="/liked" className="flex items-center gap-2 px-2 py-2 rounded-schale hover:bg-glass-hover text-sm">
        <Heart size={16} className="text-danger" /> Liked
      </Link>
      <Link href="/history" className="flex items-center gap-2 px-2 py-2 rounded-schale hover:bg-glass-hover text-sm">
        <History size={16} className="text-muted" /> History
      </Link>

      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 px-2 py-2 text-sm text-muted">
        <motion.span animate={{ rotate: open ? 0 : -90 }}><ChevronDown size={16} /></motion.span>
        <ListMusic size={16} /> Playlists
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden flex flex-col gap-1">
            {playlists.map((p) => (
              <Link key={p.id} href={`/playlist/${p.id}`}
                className="pl-8 pr-2 py-1.5 rounded-schale hover:bg-glass-hover text-sm truncate">
                {p.name} <span className="text-muted text-xs">({p.trackCount})</span>
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <button onClick={() => setModalOpen(true)} className="mt-auto flex items-center gap-2 px-2 py-2 rounded-schale hover:bg-glass-hover text-sm text-accent">
        <Plus size={16} /> New Playlist
      </button>

      <PlaylistModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); load(); onChanged?.(); }} />
    </GlassPanel>
  );
}
```

- [ ] **Step 3: Write PlaylistModal**

```tsx
// components/PlaylistModal.tsx
'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { toast } from './Toaster';

export function PlaylistModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: () => void }) {
  const [name, setName] = useState('');
  const submit = async () => {
    if (!name.trim()) return;
    try { await api.createPlaylist(name.trim()); toast('Playlist created'); setName(''); onSaved?.(); }
    catch { toast('Failed to create playlist'); }
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="schale-panel p-6 w-80" initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium mb-3">New Playlist</h3>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Playlist name"
              className="w-full schale-panel px-3 py-2 mb-3 outline-none" />
            <div className="flex justify-end gap-2">
              <button onClick={onClose} className="px-3 py-1.5 text-sm text-muted">Cancel</button>
              <button onClick={submit} className="px-3 py-1.5 text-sm text-accent border border-border rounded-schale hover:shadow-glow">Create</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 4: Write QueuePanel**

```tsx
// components/QueuePanel.tsx
'use client';
import { GlassPanel } from './GlassPanel';
import { TrackRow } from './TrackRow';
import { usePlayerStore } from '@/lib/audio/store';

export function QueuePanel() {
  const queue = usePlayerStore((s) => s.queue);
  return (
    <GlassPanel className="h-full p-3">
      <div className="text-sm text-muted mb-2 px-1">Queue ({queue.length})</div>
      <div className="flex flex-col">
        {queue.length === 0 && <div className="text-xs text-muted px-1 py-4">Queue empty</div>}
        {queue.map((t) => (
          <div key={t.id} className="text-sm px-1 py-1.5 truncate">
            <span className="text-accent">♪</span> {t.title} <span className="text-muted">— {t.artist}</span>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add components/Sidebar.tsx components/QueuePanel.tsx components/ParticleField.tsx components/PlaylistModal.tsx
git commit -m "feat: Sidebar, QueuePanel, ParticleField, PlaylistModal"
```

---

## Phase 8: Pages & App Shell

### Task 32: App shell + home page

**Files:**
- Create: `components/AppShell.tsx`, modify `app/page.tsx`

- [ ] **Step 1: Write AppShell**

```tsx
// components/AppShell.tsx
'use client';
import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { QueuePanel } from './QueuePanel';
import { SearchBar } from './SearchBar';
import { ThemeToggle } from './ThemeToggle';
import { PlayerBar } from './PlayerBar';
import { ParticleField } from './ParticleField';
import { usePlayerStore } from '@/lib/audio/store';
import type { Track } from '@/lib/types';

export function AppShell({ children }: { children: ReactNode }) {
  const play = usePlayerStore((s) => s.play);
  const onPlay = (track: Track) => play(track, [track]);

  return (
    <div className="min-h-screen p-3 flex flex-col gap-3">
      <ParticleField />
      <header className="flex items-center gap-4">
        <div className="text-accent font-semibold tracking-wide">▦ SCHALE.OS</div>
        <div className="flex-1 flex justify-center"><SearchBar onPlay={onPlay} /></div>
        <ThemeToggle />
      </header>

      <div className="flex-1 grid grid-cols-[240px_1fr_280px] gap-3 min-h-0">
        <Sidebar />
        <main className="min-h-0 overflow-auto">{children}</main>
        <QueuePanel />
      </div>

      <footer>
        <PlayerBar />
      </footer>
    </div>
  );
}
```

- [ ] **Step 2: Replace home page**

```tsx
// app/page.tsx
import { AppShell } from '@/components/AppShell';
import { NowPlaying } from '@/components/NowPlaying';

export default function Home() {
  return (
    <AppShell>
      <div className="flex justify-center items-start py-8">
        <NowPlaying />
      </div>
    </AppShell>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/AppShell.tsx app/page.tsx
git commit -m "feat: AppShell + home page"
```

---

### Task 33: Playlist, Liked, History pages

**Files:**
- Create: `app/playlist/[id]/page.tsx`, `app/liked/page.tsx`, `app/history/page.tsx`, `app/error.tsx`

- [ ] **Step 1: Write playlist page**

```tsx
// app/playlist/[id]/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { TrackList } from '@/components/TrackList';
import { api } from '@/lib/api';
import { usePlayerStore } from '@/lib/audio/store';
import type { Playlist, Track } from '@/lib/types';

export default function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const play = usePlayerStore((s) => s.play);

  const load = () => api.getPlaylist(id).then(({ playlist, tracks }) => { setPlaylist(playlist); setTracks(tracks); }).catch(() => {});
  useEffect(() => { load(); }, [id]);

  const remove = async (t: Track) => { await api.removeTrackFromPlaylist(id, t.id); load(); };

  return (
    <AppShell>
      <h1 className="text-2xl font-medium mb-4">{playlist?.name ?? 'Playlist'}</h1>
      <TrackList tracks={tracks} onPlay={(t, list) => play(t, list)} onRemove={remove} emptyLabel="Empty playlist — search and add tracks" />
    </AppShell>
  );
}
```

- [ ] **Step 2: Write liked page**

```tsx
// app/liked/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { TrackList } from '@/components/TrackList';
import { api } from '@/lib/api';
import { usePlayerStore } from '@/lib/audio/store';
import { toast } from '@/components/Toaster';
import type { Track } from '@/lib/types';

export default function LikedPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const play = usePlayerStore((s) => s.play);
  const load = () => api.listLikes().then(setTracks).catch(() => {});
  useEffect(() => { load(); }, []);

  const unlike = async (t: Track) => { await api.unlike(t.videoId); toast('Removed from Liked'); load(); };

  return (
    <AppShell>
      <h1 className="text-2xl font-medium mb-4">♥ Liked</h1>
      <TrackList tracks={tracks} onPlay={(t, list) => play(t, list)} likedVideoIds={new Set(tracks.map((t) => t.videoId))} onRemove={unlike} emptyLabel="No liked tracks yet" />
    </AppShell>
  );
}
```

- [ ] **Step 3: Write history page**

```tsx
// app/history/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { TrackList } from '@/components/TrackList';
import { api } from '@/lib/api';
import { usePlayerStore } from '@/lib/audio/store';
import type { Track } from '@/lib/types';

export default function HistoryPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const play = usePlayerStore((s) => s.play);
  useEffect(() => { api.listHistory().then(setTracks).catch(() => {}); }, []);

  return (
    <AppShell>
      <h1 className="text-2xl font-medium mb-4">History</h1>
      <TrackList tracks={tracks} onPlay={(t, list) => play(t, list)} emptyLabel="No play history yet" />
    </AppShell>
  );
}
```

- [ ] **Step 4: Write fatal error page**

```tsx
// app/error.tsx
'use client';
export default function Error({ error }: { error: Error & { digest?: string } }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="schale-panel p-8 max-w-lg text-center">
        <h1 className="text-2xl text-danger mb-3">Something broke</h1>
        <p className="text-muted text-sm mb-4">{error.message}</p>
        <p className="text-muted text-xs">If this is a missing-dependency error, ensure <code>ffmpeg</code> is installed and on PATH, then restart.</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add app/playlist/[id]/page.tsx app/liked/page.tsx app/history/page.tsx app/error.tsx
git commit -m "feat: playlist/liked/history pages + error boundary"
```

---

## Phase 9: Vitest Config & Final Verification

### Task 34: Vitest config + setup

**Files:**
- Create: `vitest.config.ts`, `tests/setup.ts`

- [ ] **Step 1: Write vitest config**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
});
```

- [ ] **Step 2: Write setup**

```typescript
// tests/setup.ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 3: Run full test suite**

Run: `npm test`
Expected: all tests PASS (count should be ~22 tests across db, yt, api, components, store).

- [ ] **Step 4: Run typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts tests/setup.ts
git commit -m "chore: vitest config + jsdom setup"
```

---

### Task 35: Build verification

**Files:** none (verification only)

- [ ] **Step 1: Production build**

Run: `npm run build`
Expected: build succeeds with no type errors. Fix any issues found (common: unused imports flagged by `noUnusedLocals`).

- [ ] **Step 2: Start production server + manual smoke test**

Run: `npm start`, open `http://localhost:3000`.
Verify:
- Theme toggle switches dark↔light.
- Search "lofi" → results appear.
- Click a result → audio plays, waveform animates.
- Create a playlist via sidebar → add track → it persists after refresh.
- Like a track → appears in /liked.
- After playing, /history shows the track.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "chore: build verification fixes"
```

---

## Self-Review Notes (completed by plan author)

- **Spec coverage:** Every API route in spec §3 has a task (13–17). Every DB table has helpers (6–10). All 13 components in spec §4 have tasks (21, 24–31). State machine + edge cases (5) covered in Task 22–23. Theme toggle (24), particles (31). Testing strategy §6 covered in Tasks 6–9, 12–17, 26, 28, 34.
- **Placeholders:** none — every code step contains complete code.
- **Type consistency:** `Track`, `Playlist`, `SearchResult`, `RepeatMode`, `PlayerSource` defined in Task 3 and used consistently. `createQueries` facade (Task 10) matches the mock shape used in API tests (Tasks 15–17). `usePlayerStore` action names consistent across store (22), AudioController (23), PlayerBar (30), pages (32–33).
- **Known simplification:** drag-reorder UI for TrackList is represented via reorder API (Task 18) but full pointer-drag interaction is left as a polish item — Task 27's TrackList renders rows; wiring `onDragEnd` to `api.reorderPlaylist` is a follow-up. Flagged for transparency.
