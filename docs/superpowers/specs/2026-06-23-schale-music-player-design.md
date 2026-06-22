# Schale OS Music Player — Design Spec

**Date:** 2026-06-23
**Status:** Draft (awaiting user review)
**Author:** brainstorming session

## 1. Overview

A personal, locally-hosted web music player that plays audio sourced from YouTube (no Spotify involvement). The UI adopts the "Schale OS" aesthetic from *Blue Archive*: Aero-Glassmorphism panels, clean grid layout, sharp corners with thin borders, wireframe iconography, and a sky-blue + white color scheme. The app supports a dark/light theme toggle. Animations are rich (waveform visualizer, ambient particles, spring-physics drag-reorder) via Framer Motion.

### Core decisions

| Area | Decision |
|---|---|
| Audio source | **Pure YouTube** (no Spotify) |
| Audio engine | **Backend extraction via yt-dlp** (ad-free, pure audio) |
| Audience | **Personal / local** (no auth) |
| Discovery | **Search box** (title/artist via yt-dlp `ytsearch`) |
| Library | **Full**: multi-playlist + like + play history, persisted |
| Theme | **Schale OS** glassmorphism, grid, wireframe icons, sky blue |
| Mode | **Toggle dark/light** |
| Backend | **Node.js + TypeScript** |
| Frontend | **Next.js (fullstack)** — single repo, single process |
| Animation | **Rich**: waveform + particles + spring physics (Framer Motion) |
| Streaming | **On-demand proxy**, no disk cache |
| Storage | **SQLite** (Drizzle ORM) |

---

## 2. Architecture & Tech Stack

Single-process Next.js 14 (App Router) monorepo. Frontend and backend share the same TypeScript codebase.

### Project structure

```
ZCodeProject/
├── app/                      # Next.js App Router
│   ├── (routes)/             # pages: home, playlist/[id], liked, history
│   ├── api/                  # API route handlers (see §3)
│   ├── layout.tsx            # root layout (theme provider, fonts, <audio>)
│   └── globals.css           # design tokens, base styles
├── components/               # UI components (see §4)
├── lib/
│   ├── db/                   # Drizzle schema + queries (SQLite)
│   ├── yt/                   # yt-dlp wrapper
│   └── audio/                # player state manager (Zustand)
├── data/                     # SQLite file (gitignored)
├── public/                   # wireframe icons, svgs
└── package.json
```

### Stack

- **Next.js 14** (App Router) + **TypeScript** (strict mode)
- **better-sqlite3** + **Drizzle ORM** — type-safe queries, migrations
- **yt-dlp-exec** — Node wrapper to spawn the `yt-dlp` binary
- **yt-dlp** binary — bundled via npm or downloaded at first run
- **ffmpeg** — required system dependency (audio extraction/format conversion)
- **Framer Motion** — animations + spring physics
- **Tailwind CSS** + **shadcn/ui** — base components, overridden for Schale OS
- **Zustand** — player state (current track, queue, isPlaying, seek)
- **lucide-react** + custom SVGs — wireframe iconography
- **next-themes** — dark/light toggle persistence

### System prerequisites

- Node.js 20+ (LTS)
- **ffmpeg** on PATH (Windows: download from gyan.dev, add `bin/` to PATH)
- Python 3.8+ optional (only if using yt-dlp natively; binary bundle is the default)

---

## 3. Data Flow & API Design

### Playback flow

```
[User clicks play]
    ↓
[Frontend: <audio src="/api/stream?videoId=xxx">]
    ↓
[Backend route: yt-dlp -f bestaudio --get-url "https://youtu.be/xxx"]
    ↓ (resolves direct audio URL, ~200ms–2s)
[Backend: fetch the audio URL, pipe bytes → HTTP response]
    ↓
[Frontend: HTML5 <audio> streams proxied bytes → plays]
    ↓
[Waveform visualizer reads AnalyserNode from the audio element]
```

**Proxy approach** (chosen over redirect): the backend streams audio bytes itself. This bypasses CORS issues and avoids problems with Google CDN URLs that are IP-bound or short-lived. Trade-off: the backend carries the bandwidth. For a personal/local app this is acceptable.

### API routes (all under `app/api/`)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/search?q=` | GET | Search YouTube via `yt-dlp "ytsearch10:q"`. Returns `{title, videoId, channel, thumbnail, duration}[]`. Filters out `isLive` entries. |
| `/api/stream?videoId=` | GET | Proxy audio stream: yt-dlp extracts direct URL, backend fetches and pipes. |
| `/api/playlists` | GET / POST | List all playlists / create a new playlist. |
| `/api/playlists/[id]` | GET / PUT / DELETE | Read / rename / delete a playlist. |
| `/api/playlists/[id]/tracks` | POST | Add a track to a playlist (auto-creates track row if missing). |
| `/api/playlists/[id]/tracks/[tid]` | DELETE / PUT | Remove / reorder a track within a playlist. |
| `/api/likes` | GET / POST | List liked tracks / like a track. |
| `/api/likes/[videoId]` | DELETE | Unlike a track. |
| `/api/history` | GET | Return last 100 played tracks, newest first. |
| `/api/now-playing` | POST | Record a play event (for history). Dedupes within 30s. |

### Database schema (Drizzle / SQLite)

```typescript
playlists: {
  id:          text primary key   // uuid
  name:        text not null
  createdAt:   integer (unix ms)
  updatedAt:   integer (unix ms)
  coverUrl:    text nullable
}

tracks: {
  id:          text primary key   // uuid
  videoId:     text not null      // YouTube video id; indexed
  title:       text not null
  artist:      text not null      // maps from YouTube channel
  thumbnail:   text nullable
  duration:    integer nullable   // seconds
  addedAt:     integer (unix ms)
}

playlistTracks: {                 // junction; enables one track in many playlists
  playlistId:  text references playlists(id)
  trackId:     text references tracks(id)
  position:    integer not null   // for drag-reorder ordering
  primary key (playlistId, trackId)
}

likes: {
  videoId:     text primary key
  trackId:     text references tracks(id)  // denormalized for fast lookup
  likedAt:     integer (unix ms)
}

history: {
  id:          integer primary key autoincrement
  videoId:     text not null
  title:       text not null       // snapshot at play time
  artist:      text not null
  thumbnail:   text nullable
  playedAt:    integer (unix ms)
}
```

`tracks` caches metadata so re-adding the same video to another playlist does not require a fresh yt-dlp lookup.

---

## 4. Schale OS Design System & Components

### Design tokens (CSS variables, theme-switchable)

```css
/* Light — Schale OS authentic */
--bg-base:        #eaf2fb;        /* sky-tinted white */
--bg-glass:       rgba(255,255,255,0.55);
--bg-glass-hover: rgba(255,255,255,0.75);
--border:         rgba(70,140,220,0.35);
--accent:         #3da9fc;        /* sky blue */
--accent-glow:    rgba(61,169,252,0.45);
--text:           #1a2a3a;
--text-muted:     #5a6a7a;
--radius:         6px;            /* sharp, not pill-rounded */
--blur:           18px;

/* Dark — Schale OS at night */
--bg-base:        #0a0e1a;
--bg-glass:       rgba(20,30,50,0.45);
--bg-glass-hover: rgba(40,60,90,0.6);
--border:         rgba(100,180,255,0.25);
--accent:         #5cc8ff;
--accent-glow:    rgba(92,200,255,0.5);
--text:           #e6f0ff;
--text-muted:     #8aa0bd;
```

### Glassmorphism card recipe

```css
.schale-panel {
  background: var(--bg-glass);
  backdrop-filter: blur(var(--blur)) saturate(140%);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 8px 32px rgba(0,0,0,0.18),
              inset 0 1px 0 rgba(255,255,255,0.1);
}
```

### Iconography

Wireframe, geometric — stroke 1.5px, square/line/triangle-based (evoking Schale's tactical UI). Sourced from a curated subset of `lucide-react` (`Square`, `Triangle`, `Hexagon`, `Minus`, `Plus`, `ChevronUp/Down`) plus custom SVGs for an authentic feel.

### Layout (3-pane responsive grid)

- **Left rail (240px):** Library tree — Liked, Playlists (collapsible), History, "+ New Playlist" button.
- **Center (flex 1):** When playing → large Now Playing card (album art + waveform + controls). When browsing → track list of the selected playlist.
- **Right rail (280px):** Queue (upcoming tracks) on top, collapsible History below.

### Component inventory (`components/`)

| Component | Responsibility | Animation |
|---|---|---|
| `<PlayerBar>` | Persistent bottom bar: track info + transport controls + mini waveform | slide-up on mount |
| `<NowPlaying>` | Large center card: art, waveform, full controls | scale + glow on play |
| `<Waveform>` | Real-time frequency bars from AnalyserNode | Framer Motion spring per bar |
| `<TrackList>` | Reusable list; supports drag-handle reorder | stagger on load, layout animation on reorder |
| `<TrackRow>` | Single track: thumbnail, title, artist, duration, actions (▶ ♡ ⋯) | hover scale, like heart pop |
| `<Sidebar>` | Library tree with collapsible sections | height auto-animate |
| `<QueuePanel>` | Right rail, drag-reorder | layout spring |
| `<SearchBar>` | Top glass pill, autocomplete dropdown | results slide-in |
| `<GlassPanel>` | Base wrapper for all cards | (optionally subtle parallax on mouse move) |
| `<WireIcon>` | Reusable wireframe SVG icon set | — |
| `<ThemeToggle>` | Sun/moon toggle | rotate + color tween |
| `<ParticleField>` | Optional ambient background particles (count ≤ 50 for perf) | Framer Motion loop |
| `<PlaylistModal>` | Create / rename playlist modal | backdrop blur + scale-in |

### Animation principles

- Spring physics (stiffness ~300, damping ~30) for drag-reorder and like-pop.
- Stagger (0.04s per item) for list load-in.
- Framer `layoutId` for smooth reordering transitions.
- Page transitions: fade + slight Y-translate, 0.2s ease-out.
- Glass panels: optional subtle parallax on mouse move.

---

## 5. Player State Machine & Edge Cases

### Player state (Zustand store)

```typescript
interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];                    // upcoming tracks
  isPlaying: boolean;
  currentTime: number;               // seconds
  duration: number;
  volume: number;                    // 0–1
  repeatMode: 'off' | 'all' | 'one';
  isShuffled: boolean;
  source: 'playlist' | 'liked' | 'search' | 'queue' | null;

  play(track: Track, queue?: Track[]): void;
  togglePlay(): void;
  next(): void;
  prev(): void;
  seek(time: number): void;
  setVolume(v: number): void;
  toggleShuffle(): void;
  cycleRepeat(): void;
  onTrackEnd(): void;                // invoked by <audio> 'ended' event
}
```

### Track-end state machine

```
[track ends]
    ↓
repeatMode === 'one'  ──yes──→  replay current
    ↓ no
queue.length > 0      ──yes──→  play queue[0]; shift queue
    ↓ no
repeatMode === 'all'  ──yes──→  loop back to source list start
    ↓ no
                          →  stop; currentTrack cleared (or highlighted as finished)
```

### `<audio>` integration

A single hidden `<audio>` element lives in the root layout. The Zustand store holds its ref and subscribes to its `timeupdate`, `ended`, `play`, `pause`, and `error` events, syncing them into state. Transport actions (`togglePlay`, `seek`, `setVolume`) manipulate the element directly.

### Edge cases

| Scenario | Handling |
|---|---|
| yt-dlp fails to extract (video unavailable / private / region-blocked) | API returns 404 with reason. Player auto-skips to next track; toast: "Track unavailable, skipped." |
| Stream breaks mid-playback (network drop) | `<audio>` `error` event → retry once → on second failure skip to next. |
| yt-dlp or ffmpeg not installed | Backend startup check; if missing, render a fatal error page with install instructions. |
| Direct audio URL expired mid-session | `/api/stream` re-extracts on demand per request. |
| Currently-playing track deleted from its playlist | `currentTrack` references by `trackId`, not index, so playback continues unaffected. |
| Search returns zero results | Empty-state illustration with suggested queries. |
| Live-stream video appears in results | Filtered out (`isLive === true`). |
| Liking a track not yet in DB | Auto-insert into `tracks`, then insert into `likes`. |
| Reordering a playlist while a track from it is playing | `currentTrack` keyed by `trackId` — unaffected by index changes. |

### History recording

On each track *start* (not resume), POST to `/api/now-playing`. Backend inserts into `history`. Dedupe: if the same track was played within the last 30 seconds, no new row is inserted.

### Error UX

- Non-fatal errors → toast (glass panel, slide-in from top-right, auto-dismiss after 4s).
- Fatal errors (yt-dlp / ffmpeg missing) → full-screen error page with install instructions.

---

## 6. Setup, Run & Testing

### Setup

```bash
# 1. Install dependencies
npm install

# 2. yt-dlp binary auto-downloads on first run (via yt-dlp-exec)

# 3. SQLite DB auto-created on first server start (Drizzle migrations run)

# 4. Run dev server (frontend + backend in one process)
npm run dev
# → http://localhost:3000
```

`data/` (SQLite file), `node_modules/`, and `.next/` are gitignored.

### Scripts (`package.json`)

```json
{
  "dev":          "next dev",
  "build":        "next build",
  "start":        "next start",
  "lint":         "next lint",
  "typecheck":    "tsc --noEmit",
  "db:generate":  "drizzle-kit generate",
  "db:migrate":   "drizzle-kit migrate",
  "test":         "vitest",
  "test:e2e":     "playwright test"
}
```

### Testing strategy

| Layer | Tool | Coverage |
|---|---|---|
| Unit (logic) | Vitest | yt-dlp wrapper parsing; player state machine transitions; playlist reorder logic; history dedup |
| Component | Vitest + React Testing Library | `TrackRow` render, `SearchBar` dropdown, `LikeButton` toggle |
| API integration | Vitest (route handlers directly) | `/api/search` with mocked yt-dlp; `/api/playlists` CRUD; `/api/likes` toggle |
| E2E (critical flows) | Playwright | Search → add to playlist → play → next; like flow; theme toggle persistence; create playlist |
| Visual regression (optional) | Playwright screenshots | Schale OS panel rendering; dark/light parity |

**Mock strategy:** yt-dlp is mocked in tests (no live YouTube calls) for speed and connection independence. A small number of real integration tests (1–2) may verify the wrapper end-to-end.

### Performance budget

- Initial page load: < 2s (local).
- Search response: < 3s (bound by YouTube).
- Stream start delay: < 2s.
- Animations: 60fps (ParticleField count ≤ 50).

---

## 7. Out of Scope (explicitly not built)

- Authentication / multi-user support.
- Lyrics display.
- Equalizer / audio effects.
- Native mobile app (responsive web only).
- Public deployment / hosting configuration.
- Offline download / MP3 export.
- External sync (Spotify, Last.fm, etc.).

---

## 8. Open Questions

None at design time. All decisions captured above were confirmed during the brainstorming session.
