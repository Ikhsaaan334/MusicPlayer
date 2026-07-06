# Enhanced Music Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement five enhanced music features for a Native Windows Next.js app: YouTube metadata extraction with schema updates, playlist genre detection, time-based daily playlists, local audio downloads, and local file import functionality.

**Architecture:** Modular feature implementation following the existing codebase patterns. Each feature builds upon the core audio extraction workflow using yt-dlp-exec, extends the Drizzle ORM SQLite schema, utilizes Zustand for state management, and integrates with Next.js API routes and UI components. Features are designed to be independently testable while sharing common utilities and database interactions.

**Tech Stack:** Next.js, TypeScript, Drizzle ORM, SQLite, Zustand, yt-dlp-exec, Node.js fs/path modules

## Global Constraints
- Native Windows environment (use Node.js path module for cross-platform path handling)
- Next.js app router structure
- Drizzle ORM for SQLite database interactions
- Zustand for state management
- yt-dlp-exec for YouTube/audio processing
- All code must be TypeScript with proper typings
- Follow existing code patterns and conventions
- Features must work independently and together
- No breaking changes to existing functionality

---

## File Structure Overview

### New Files to Create:
- `lib/metadata-utils.ts` - YouTube metadata extraction utilities
- `lib/genre-detection.ts` - Playlist genre frequency counting utility
- `lib/daily-playlist.ts` - Time-based daily playlist logic
- `lib/download-manager.ts` - Local audio download functionality
- `lib/import-manager.ts` - Local file import and metadata extraction
- `components/ui/PlaylistBadge.tsx` - Elegant badge component for genre display
- `components/ui/DailyPlaylistSection.tsx` - Daily playlist rendering component
- `components/ui/DownloadedSongsSection.tsx` - Downloaded songs list component
- `components/ui/FileUploader.tsx` - Drag-and-drop file upload component
- `app/api/download/route.ts` - Next.js API route for downloads
- `app/api/upload/route.ts` - Next.js API route for file uploads
- `lib/db/schema.ts` - Updated Drizzle ORM schema with new columns
- `tests/unit/metadata-utils.test.ts` - Unit tests for metadata extraction
- `tests/unit/genre-detection.test.ts` - Unit tests for genre detection
- `tests/unit/daily-playlist.test.ts` - Unit tests for daily playlist logic
- `tests/unit/download-manager.test.ts` - Unit tests for download manager
- `tests/unit/import-manager.test.ts` - Unit tests for import manager
- `tests/integration/download-flow.test.ts` - Integration test for download feature
- `tests/integration/upload-flow.test.ts` - Integration test for import feature
- `data/downloads/` - Directory for locally downloaded audio files (created at runtime)

### Existing Files to Modify:
- `lib/db/schema.ts` - Update tracks table schema to add tags, is_downloaded, and local_path columns
- `lib/db/history.ts` - Update history to include tags
- `components/playlist/PlaylistCard.tsx` - Add genre badge display
- `app/page.tsx` - Add daily playlist section to home page
- `lib/audio/store.ts` - Update Zustand player to handle local file paths
- `app/layout.tsx` - Ensure downloads directory is accessible
- `lib/yt/client.ts` - Enhance to return metadata and handle downloads

## To-Do List (Initial Status Update)
- [ ] Initialize plan and create file structure overview
- [ ] Set up development environment and verify current state
- [ ] Begin with database schema modifications
- [ ] Implement metadata extraction feature
- [ ] Build playlist genre detection utility
- [ ] Create time-based daily playlist logic
- [ ] Develop local audio download functionality
- [ ] Implement local file import feature
- [ ] Create UI components for new features
- [ ] Integrate features with existing app flow
- [ ] Write and run unit tests for all new functionality
- [ ] Perform integration testing
- [ ] Manual QA and validation
- [ ] Final status update and cleanup

---

## Feature 1: Metadata Extraction and Database Schema Update

### Task 1: Update Database Schema for Tags Column

**Files:**
- Modify: `lib/db/schema.ts`
- Create: `tests/unit/schema-update.test.ts`

**Interfaces:**
- Consumes: Current tracks table schema
- Produces: Updated tracks table with tags column

- [ ] **Step 1: Write failing test for tags column existence**

```typescript
import { tracksTable } from '@/lib/db/schema';

describe('Tracks Table Schema', () => {
  test('should have tags column', () => {
    expect(tracksTable.tags).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/schema-update.test.ts`
Expected: FAIL with "Cannot find module" or "tags is undefined"

- [ ] **Step 3: Update Drizzle schema to add tags column**

```typescript
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const tracksTable = sqliteTable('tracks', {
  id: text('id').primaryKey(),
  videoId: text('video_id').notNull().unique(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  thumbnail: text('thumbnail'),
  duration: integer('duration'),
  addedAt: integer('added_at').notNull(),
  // NEW COLUMNS:
  tags: text('tags'), // Comma-separated tags or JSON string
  is_downloaded: integer('is_downloaded', { mode: 'boolean' }).default(false),
  local_path: text('local_path'),
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/schema-update.test.ts`
Expected: PASS

- [ ] **Step 5: Commit schema changes**

```bash
git add lib/db/schema.ts tests/unit/schema-update.test.ts
git commit -m "feat: add tags and downloaded columns to tracks table"
```

### Task 2: Enhance YouTube Metadata Extraction

**Files:**
- Create: `lib/metadata-utils.ts`
- Modify: `lib/yt/client.ts`
- Create: `tests/unit/metadata-utils.test.ts`

**Interfaces:**
- Consumes: YouTube video ID or URL
- Produces: Object with title, artist, and tags (array or comma-separated string)

- [ ] **Step 1: Write failing test for metadata extraction**

```typescript
import { extractYouTubeMetadata } from '@/lib/metadata-utils';

describe('YouTube Metadata Extraction', () => {
  test('should extract tags from YouTube video', async () => {
    const metadata = await extractYouTubeMetadata('test-video-id');
    expect(metadata).toHaveProperty('tags');
    expect(Array.isArray(metadata.tags) || typeof metadata.tags === 'string').toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/metadata-utils.test.ts`
Expected: FAIL with "Cannot find module" or "function not defined"

- [ ] **Step 3: Implement metadata extraction utility**

```typescript
import { exec } from 'yt-dlp-exec';

export interface YouTubeMetadata {
  title: string;
  artist: string;
  tags: string[] | string;
}

export async function extractYouTubeMetadata(videoIdOrUrl: string): Promise<YouTubeMetadata> {
  try {
    // Extract both audio info and metadata
    const output = await exec(videoIdOrUrl, {
      dumpJson: true,
      skipDownload: true,
    });

    const info = JSON.parse(output.stdout);
    
    // Extract tags from info.tags or info.categories
    const tags = info.tags || info.categories || [];
    
    return {
      title: info.title || '',
      artist: info.uploader || info.creator || '',
      tags: Array.isArray(tags) ? tags : [tags],
    };
  } catch (error) {
    console.error('Failed to extract YouTube metadata:', error);
    // Return fallback metadata
    return {
      title: 'Unknown Title',
      artist: 'Unknown Artist',
      tags: [],
    };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/metadata-utils.test.ts`
Expected: PASS

- [ ] **Step 5: Update yt-dlp-exec wrapper to use metadata extraction**

```typescript
// lib/yt/client.ts
import { extractYouTubeMetadata } from '@/lib/metadata-utils';

// ... existing code ...

export async function extractAudioUrlWithMetadata(videoId: string): Promise<{
  audioUrl: string;
  metadata: YouTubeMetadata;
}> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  
  // Extract metadata first
  const metadata = await extractYouTubeMetadata(videoId);
  
  // Then get audio URL
  const audioUrl = await extractAudioUrl(videoId); // existing function
  
  return { audioUrl, metadata };
}

// Update extractAudioUrl to use the new function if needed, or create a new endpoint
```

- [ ] **Step 6: Run test to verify wrapper works**

Run: `npm test -- src/unit/metadata-utils.test.ts`
Expected: PASS

- [ ] **Step 7: Commit metadata extraction implementation**

```bash
git add lib/metadata-utils.ts lib/yt/client.ts tests/unit/metadata-utils.test.ts
git commit -m "feat: implement YouTube metadata extraction with tags"
```

### Task 3: Update Track Saving Logic to Store Tags

**Files:**
- Modify: `lib/db/index.ts` (where track insertion happens)
- Modify: `lib/db/history.ts`
- Create: `tests/unit/tracks-repository.test.ts`

**Interfaces:**
- Consumes: Track data including tags
- Produces: Saved track record in database

- [ ] **Step 1: Write failing test for saving track with tags**

```typescript
import { addTrack } from '@/lib/db';

describe('Tracks Repository', () => {
  test('should save track with tags metadata', async () => {
    const trackData = {
      videoId: 'test123',
      title: 'Test Song',
      artist: 'Test Artist',
      tags: ['lofi', 'chill', 'acoustic'],
    };
    
    const savedTrack = await addTrack(trackData);
    expect(savedTrack.tags).toContain('lofi');
    expect(savedTrack.tags).toContain('chill');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/tracks-repository.test.ts`
Expected: FAIL with "Cannot find module" or function not implemented

- [ ] **Step 3: Update track repository to handle tags**

```typescript
// lib/db/index.ts
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';

export async function addTrack(trackData: {
  videoId: string;
  title: string;
  artist: string;
  thumbnail?: string | null;
  duration?: number | null;
  tags?: string[] | string;
}) {
  // Convert tags array to comma-separated string for storage
  const tagsString = Array.isArray(trackData.tags)
    ? trackData.tags.join(',')
    : trackData.tags || '';

  const [result] = await db
    .insert(tracksTable)
    .values({
      id: trackData.videoId, // Using videoId as ID for simplicity
      videoId: trackData.videoId,
      title: trackData.title,
      artist: trackData.artist,
      thumbnail: trackData.thumbnail,
      duration: trackData.duration,
      addedAt: Date.now(),
      tags: tagsString,
    })
    .returning();

  return result;
}

// Update history tracking similarly
export async function addToHistory(trackData: {
  videoId: string;
  title: string;
  artist: string;
  thumbnail?: string | null;
  tags?: string[] | string;
}) {
  const tagsString = Array.isArray(trackData.tags)
    ? trackData.tags.join(',')
    : trackData.tags || '';

  const [result] = await db
    .insert(historyTable)
    .values({
      videoId: trackData.videoId,
      title: trackData.title,
      artist: trackData.artist,
      thumbnail: trackData.thumbnail,
      playedAt: Date.now(),
      tags: tagsString, // Added tags to history
    })
    .returning();

  return result;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/tracks-repository.test.ts`
Expected: PASS

- [ ] **Step 5: Commit repository updates**

```bash
git add lib/db/index.ts lib/db/history.ts tests/unit/tracks-repository.test.ts
git commit -m "feat: update tracks and history repositories to store tags"
```

---

## Feature 2: Playlist Genre Detection System

### Task 4: Create Genre Detection Utility

**Files:**
- Create: `lib/genre-detection.ts`
- Create: `tests/unit/genre-detection.test.ts`

**Interfaces:**
- Consumes: Array of tag strings from playlist tracks
- Produces: Top 1-2 most frequent tags

- [ ] **Step 1: Write failing test for genre detection**

```typescript
import { getTopTags } from '@/lib/genre-detection';

describe('Genre Detection', () => {
  test('should return top 2 tags by frequency', () => {
    const tags = ['lofi', 'chill', 'lofi', 'jazz', 'lofi', 'chill'];
    const topTags = getTopTags(tags, 2);
    expect(topTags).toEqual(['lofi', 'chill']);
  });

  test('should return single tag when only one exists', () => {
    const tags = ['rock', 'rock', 'rock'];
    const topTags = getTopTags(tags, 2);
    expect(topTags).toEqual(['rock']);
  });

  test('should handle empty array', () => {
    const tags: string[] = [];
    const topTags = getTopTags(tags, 2);
    expect(topTags).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/genre-detection.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement genre detection utility**

```typescript
export function getTopTags(tagsArray: string[], limit: number = 2): string[] {
  if (!tagsArray || tagsArray.length === 0) return [];

  // Flatten and clean tags (handle comma-separated strings)
  const allTags = tagsArray
    .flatMap(tagString => 
      typeof tagString === 'string' 
        ? tagString.split(',').map(t => t.trim()) 
        : [tagString]
    )
    .filter(tag => tag.length > 0);

  // Count frequencies
  const frequencyMap = new Map<string, number>();
  allTags.forEach(tag => {
    frequencyMap.set(tag, (frequencyMap.get(tag) || 0) + 1);
  });

  // Sort by frequency (descending) and alphabetically for ties
  const sortedTags = Array.from(frequencyMap.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1]; // Higher frequency first
      return a[0].localeCompare(b[0]); // Alphabetical for ties
    });

  // Return top N tags
  return sortedTags.slice(0, limit).map(entry => entry[0]);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/genre-detection.test.ts`
Expected: PASS

- [ ] **Step 5: Commit genre detection utility**

```bash
git add lib/genre-detection.ts tests/unit/genre-detection.test.ts
git commit -m "feat: implement playlist genre detection utility"
```

### Task 5: Create Playlist Badge UI Component

**Files:**
- Create: `components/ui/PlaylistBadge.tsx`
- Create: `tests/ui/PlaylistBadge.test.tsx`

**Interfaces:**
- Consumes: Array of tags or pre-computed top tags
- Produces: Styled badge element displaying genre info

- [ ] **Step 1: Write failing test for badge component**

```typescript
import { render, screen } from '@testing-library/react';
import { PlaylistBadge } from '@/components/ui/PlaylistBadge';

describe('PlaylistBadge Component', () => {
  test('displays top tags as badge', () => {
    render(<PlaylistBadge tags={['lofi', 'chill', 'lofi']} />);
    const badgeElement = screen.getByText(/lofi/i);
    expect(badgeElement).toBeInTheDocument();
  });

  test('handles empty tags gracefully', () => {
    render(<PlaylistBadge tags={[]} />);
    const badgeElement = screen.queryByRole('status');
    expect(badgeElement).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/ui/PlaylistBadge.test.tsx`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement PlaylistBadge component**

```typescript
import { getTopTags } from '@/lib/genre-detection';

export function PlaylistBadge({ 
  tags, 
  limit = 2 
}: { 
  tags: string[] | string; 
  limit?: number 
}) {
  const topTags = Array.isArray(tags) 
    ? getTopTags(tags, limit) 
    : getTopTags([tags], limit);

  if (topTags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {topTags.map((tag, index) => (
        <span key={index} className="px-2 py-1 bg-[var(--accent)]/20 text-[var(--accent)] text-xs rounded-full">
          #{tag}
        </span>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/ui/PlaylistBadge.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit badge component**

```bash
git add components/ui/PlaylistBadge.tsx tests/ui/PlaylistBadge.test.tsx
git commit -m "feat: create playlist badge UI component"
```

### Task 6: Integrate Badge into Playlist Card

**Files:**
- Modify: `components/playlist/PlaylistCard.tsx`
- Create: `tests/integration/playlist-card.test.tsx`

**Interfaces:**
- Consumes: Playlist data with track tags
- Produces: Enhanced playlist card with genre badge

- [ ] **Step 1: Write failing test for playlist card with badge**

```typescript
import { render, screen } from '@testing-library/react';
import { PlaylistCard } from '@/components/playlist/PlaylistCard';

describe('PlaylistCard with Genre Badge', () => {
  test('displays genre badge when tracks have tags', () => {
    const playlist = {
      id: '1',
      name: 'Test Playlist',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      trackCount: 2,
    };
    
    // Mock the tracks data that would be passed to the component
    render(<PlaylistCard playlist={playlist} tracks={[
      { id: 't1', videoId: 'v1', title: 'Song 1', artist: 'Artist 1', tags: ['lofi', 'chill'] },
      { id: 't2', videoId: 'v2', title: 'Song 2', artist: 'Artist 2', tags: ['lofi', 'jazz'] },
    ]} />);
    
    const badge = screen.getByText(/lofi/i);
    expect(badge).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/playlist/PlaylistCard.test.tsx`
Expected: FAIL

- [ ] **Step 3: Update PlaylistCard to use genre detection and badge**

```typescript
import { getTopTags } from '@/lib/genre-detection';
import { PlaylistBadge } from '@/components/ui/PlaylistBadge';

interface PlaylistCardProps {
  playlist: {
    id: string;
    name: string;
    createdAt: number;
    updatedAt: number;
    coverUrl?: string;
    trackCount: number;
  };
  tracks: Array<{
    id: string;
    videoId: string;
    title: string;
    artist: string;
    thumbnail?: string | null;
    duration?: number | null;
    tags?: string[] | string;
  }>;
}

export function PlaylistCard({ playlist, tracks }: PlaylistCardProps) {
  // Extract all tags from tracks in playlist
  const allTags = tracks.flatMap(track => 
    Array.isArray(track.tags) ? track.tags : 
    typeof track.tags === 'string' ? track.tags.split(',') : 
    []
  );
  
  const topTags = getTopTags(allTags, 2);

  return (
    <div className="border rounded-lg p-4 bg-[var(--bg-tertiary)]/50">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-[var(--text-primary)]">{playlist.name}</h3>
        <div className="text-sm text-[var(--text-muted)]">
          {playlist.trackCount} tracks
        </div>
      </div>
      
      {/* NEW: Genre badge section */}
      <div className="mb-3">
        {topTags.length > 0 && (
          <PlaylistBadge tags={allTags} limit={2} />
        )}
      </div>
      
      {/* Existing track list rendering */}
      <div className="space-y-2">
        {tracks.map(track => (
          <div key={track.id} className="flex items-center justify-between py-2 px-3 rounded hover:bg-[var(--bg-secondary)]/50">
            <div className="flex items-center space-x-3">
              <img 
                src={track.thumbnail || '/placeholder.svg'} 
                alt={track.title} 
                className="w-10 h-10 rounded"
              />
              <div>
                <p className="text-sm font-medium">{track.title}</p>
                <p className="text-xs text-[var(--text-muted)]">{track.artist}</p>
              </div>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              {track.duration ? `${Math.floor(track.duration / 60)}:${String(track.duration % 60).padStart(2, '0')}` : '??'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/playlist/PlaylistCard.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit playlist card integration**

```bash
git add components/playlist/PlaylistCard.tsx tests/integration/playlist-card.test.tsx
git commit -m "feat: integrate genre badge into playlist card component"
```

---

## Feature 3: Time-Based Daily Playlist Generator

### Task 7: Create Daily Playlist Logic

**Files:**
- Create: `lib/daily-playlist.ts`
- Create: `tests/unit/daily-playlist.test.ts`

**Interfaces:**
- Consumes: Current hour (0-23)
- Produces: Array of tracks matching time-based tags (~20 random)

- [ ] **Step 1: Write failing test for daily playlist logic**

```typescript
import { getDailyPlaylist } from '@/lib/daily-playlist';
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';

describe('Daily Playlist Generator', () => {
  test('should return morning playlist for 8 AM', async () => {
    // Mock db query
    jest.spyOn(db, 'select').mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            { title: 'Morning Song 1', artist: 'Artist 1', tags: 'lofi,acoustic' },
            { title: 'Morning Song 2', artist: 'Artist 2', tags: 'acoustic,morning' },
          ])
        })
      })
    });
    
    const playlist = await getDailyPlaylist(8); // 8 AM
    expect(playlist.length).toBeGreaterThan(0);
    expect(playlist[0].tags).toContain('lofi');
  });

  test('should return afternoon playlist for 14:00 (2 PM)', async () => {
    // Similar test for afternoon
    const playlist = await getDailyPlaylist(14);
    expect(playlist.length).toBeGreaterThan(0);
    // Should contain j-pop, anime, or upbeat tags
  });

  test('should return night playlist for 20:00 (8 PM)', async () => {
    // Similar test for night
    const playlist = await getDailyPlaylist(20);
    expect(playlist.length).toBeGreaterThan(0);
    // Should contain city pop, ambient, or jazz tags
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/daily-playlist.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement daily playlist logic**

```typescript
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';
import { eq, or, like } from 'drizzle-orm';

// Time-based tag mappings
const TIME_TAGS = {
  morning: ['lofi', 'acoustic', 'morning'], // 5:00 - 11:59
  afternoon: ['j-pop', 'anime', 'upbeat'], // 12:00 - 17:59
  night: ['city pop', 'ambient', 'jazz'], // 18:00 - 04:59
};

export function getTimePeriod(hour: number): keyof typeof TIME_TAGS {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'night'; // 18:00 - 4:59
}

export async function getDailyPlaylist(hour: number = new Date().getHours()): Promise<Array<typeof tracksTable.$inferSelect>> {
  const timePeriod = getTimePeriod(hour);
  const tags = TIME_TAGS[timePeriod];
  
  // Build WHERE clause for tracks matching any of the time-period tags
  const whereConditions = tags.map(tag =>
    like(tracksTable.tags, `%${tag}%`)
  );
  
  try {
    // Get all matching tracks, then select ~20 random ones
    const allMatchingTracks = await db
      .select()
      .from(tracksTable)
      .where(or(...whereConditions));
    
    // Shuffle and take up to 20 tracks
    const shuffled = allMatchingTracks.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 20);
  } catch (error) {
    console.error('Error generating daily playlist:', error);
    return []; // Fallback to empty array
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/daily-playlist.test.ts`
Expected: PASS

- [ ] **Step 5: Commit daily playlist logic**

```bash
git add lib/daily-playlist.ts tests/unit/daily-playlist.test.ts
git commit -m "feat: implement time-based daily playlist generator"
```

### Task 8: Create Daily Playlist UI Section

**Files:**
- Create: `components/ui/DailyPlaylistSection.tsx`
- Create: `tests/ui/DailyPlaylistSection.test.tsx`

**Interfaces:**
- Consumes: None (uses current time internally)
- Produces: Rendered daily playlist section

- [ ] **Step 1: Write failing test for daily playlist section**

```typescript
import { render, screen } from '@testing-library/react';
import { DailyPlaylistSection } from '@/components/ui/DailyPlaylistSection';

describe('DailyPlaylistSection Component', () => {
  test('displays daily playlist title based on time', async () => {
    // Mock time to 10 AM (morning)
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 1, 10, 0, 0));
    
    render(<DailyPlaylistSection />);
    const titleElement = await screen.findByText(/morning vibes/i);
    expect(titleElement).toBeInTheDocument();
    
    jest.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/ui/DailyPlaylistSection.test.tsx`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement DailyPlaylistSection component**

```typescript
import { getDailyPlaylist } from '@/lib/daily-playlist';
import { useEffect, useState } from 'react';
import { TrackCard } from '@/components/track/TrackCard';

export function DailyPlaylistSection() {
  const [tracks, setTracks] = useState<Array<typeof tracksTable.$inferSelect>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDailyPlaylist() {
      try {
        setLoading(true);
        const hour = new Date().getHours();
        const dailyTracks = await getDailyPlaylist(hour);
        setTracks(dailyTracks);
        setLoading(false);
      } catch (err) {
        setError('Failed to load daily playlist');
        setLoading(false);
        console.error(err);
      }
    }

    loadDailyPlaylist();
  }, []); // Run once on mount

  if (loading) return <div className="skeleton-loader">Loading daily playlist...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (tracks.length === 0) return <div className="empty-state">No tracks found for this time period.</div>;

  // Determine time period for title
  const hour = new Date().getHours();
  const periodMap: Record<string, string> = {
    morning: 'Morning Vibes',
    afternoon: 'Afternoon Vibes',
    night: 'Night Chill',
  };
  const period = 
    hour >= 5 && hour < 12 ? 'morning' :
    hour >= 12 && hour < 18 ? 'afternoon' : 'night';

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-[var(--accent)]">{periodMap[period]}</h2>
      <div className="space-y-3">
        {tracks.map(track => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/ui/DailyPlaylistSection.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit daily playlist section**

```bash
git add components/ui/DailyPlaylistSection.tsx tests/ui/DailyPlaylistSection.test.tsx
git commit -m "feat: create daily playlist UI section"
```

### Task 9: Add Daily Playlist to Home Page

**Files:**
- Modify: `app/page.tsx` 
- Create: `tests/integration/home-page.test.tsx`

**Interfaces:**
- Consumes: None
- Produces: Home page with daily playlist section

- [ ] **Step 1: Write failing test for home page with daily playlist**

```typescript
import { render, screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import { HomePage } from '@/app/page';

describe('Home Page with Daily Playlist', () => {
  test('displays daily playlist section', async () => {
    renderWithProviders(<HomePage />);
    const sectionTitle = await screen.findByText(/morning vibes|afternoon vibes|night chill/i);
    expect(sectionTitle).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/app/page.test.tsx`
Expected: FAIL with "Cannot find module" or component not found

- [ ] **Step 3: Modify home page to include daily playlist section**

```typescript
// app/page.tsx
'use client';
import { NowPlaying } from '@/components/NowPlaying';
import { usePlayerStore } from '@/lib/audio/store';
import { DailyPlaylistSection } from '@/components/ui/DailyPlaylistSection';

export default function Home() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  
  if (currentTrack) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <NowPlaying />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md text-center mb-8">
        <h1 className="text-2xl font-semibold text-[var(--accent)] mb-4">▦ SCHALE.OS Music</h1>
        <p className="text-[var(--text-muted)]">
          Welcome to your personal YouTube music player.
          Use the search bar above to find tracks, or explore your library on the left.
        </p>
      </div>
      
      {/* NEW: Daily Playlist Section */}
      <DailyPlaylistSection className="w-full" />
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/app/page.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit home page update**

```bash
git add app/page.tsx tests/integration/home-page.test.tsx
git commit -m "feat: add daily playlist section to home page"
```

---

## Feature 4: Local Audio Download & Storage Manager

### Task 10: Create Download Manager

**Files:**
- Create: `lib/download-manager.ts`
- Create: `tests/unit/download-manager.test.ts`
- Create: `data/downloads/` directory (will be created at runtime)

**Interfaces:**
- Consumes: YouTube video URL, download options
- Produces: Downloaded file path and updates database with `is_downloaded: true`

- [ ] **Step 1: Write failing test for download manager**

```typescript
import { downloadAndStoreAudio } from '@/lib/download-manager';
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';
import { join } from 'path';

describe('Download Manager', () => {
  test('should download audio and update database', async () => {
    // Mock file system and yt-dlp-exec
    jest.mock('yt-dlp-exec');
    const { exec } = require('yt-dlp-exec');
    exec.mockResolvedValue({ stdout: '' });
    
    // Mock db update
    jest.spyOn(db, 'update').mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue({})
      })
    });
    
    const result = await downloadAndStoreAudio(
      'https://youtube.com/watch?v=test',
      { format: 'm4a' }
    );
    
    expect(result.success).toBe(true);
    expect(result.localPath).toContain('data/downloads');
    expect(result.localPath).toEndWith('.m4a');
    
    // Verify database was updated
    expect(db.update).toHaveBeenCalledWith(tracksTable);
    expect(db.update().set).toHaveBeenCalledWith({
      is_downloaded: true,
      local_path: expect.stringContaining('data/downloads')
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/download-manager.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement download manager**

```typescript
import { exec } from 'yt-dlp-exec';
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { join } from 'path';

const DOWNLOADS_DIR = join(process.cwd(), 'data', 'downloads');

// Ensure downloads directory exists (call this during app init)
export function ensureDownloadsDir() {
  const { mkdirSync } = require('fs');
  if (!require('fs').existsSync(DOWNLOADS_DIR)) {
    mkdirSync(DOWNLOADS_DIR, { recursive: true });
  }
}

export interface DownloadResult {
  success: boolean;
  localPath?: string;
  error?: string;
  trackId?: string;
}

export async function downloadAndStoreAudio(
  videoUrl: string,
  options: { 
    format?: 'm4a' | 'mp3'; 
    quality?: string;
    trackId?: string; // If updating existing track record
  } = {}
): Promise<DownloadResult> {
  try {
    // Ensure downloads directory exists
    ensureDownloadsDir();
    
    const format = options.format || 'm4a';
    const filename = `audio-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${format}`;
    const filePath = join(DOWNLOADS_DIR, filename);
    
    // Download audio using yt-dlp-exec
    const output = await exec(videoUrl, {
      extractAudio: true,
      audioFormat: format,
      output: filePath, // Specify output file path
    });
    
    // If trackId provided, update database record
    if (options.trackId) {
      await db
        .update(tracksTable)
        .set({
          is_downloaded: true,
          local_path: filePath,
        })
        .where(eq(tracksTable.id, options.trackId));
    }
    
    return {
      success: true,
      localPath: filePath,
      trackId: options.trackId,
    };
  } catch (error) {
    console.error('Download failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/download-manager.test.ts`
Expected: PASS

- [ ] **Step 5: Commit download manager**

```bash
git add lib/download-manager.ts tests/unit/download-manager.test.ts
git commit -m "feat: implement local audio download manager"
```

### Task 11: Update yt-dlp-exec Wrapper for Downloads

**Files:**
- Modify: `lib/yt/client.ts`
- Create: `tests/unit/yt-client.test.ts`

**Interfaces:**
- Consumes: Video URL, download flag
- Produces: Metadata and optionally downloaded file path

- [ ] **Step 1: Write failing test for enhanced wrapper**

```typescript
import { extractAudioUrlWithMetadata } from '@/lib/yt/client';

describe('Enhanced YT-DLP Wrapper', () => {
  test('should return metadata and audio URL', async () => {
    const result = await extractAudioUrlWithMetadata('test-video-id');
    expect(result).toHaveProperty('audioUrl');
    expect(result).toHaveProperty('metadata');
    expect(result.metadata).toHaveProperty('title');
    expect(result.metadata).toHaveProperty('tags');
  });

  test('should support download option', async () => {
    // This would require mocking the download process
    // For now, we'll test the metadata extraction part
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/yt-client.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Update yt-dlp-exec wrapper**

```typescript
// lib/yt/client.ts
import { extractYouTubeMetadata } from '@/lib/metadata-utils';
import { downloadAndStoreAudio } from '@/lib/download-manager';

// ... existing code ...

export interface AudioDownloadResult {
  audioUrl: string;
  title: string;
  artist: string;
  tags: string[] | string;
  localPath?: string;
  is_downloaded: boolean;
}

export async function downloadAudioWithMetadata(
  videoId: string,
  options: { download?: boolean; format?: 'm4a' | 'mp3' } = {}
): Promise<AudioDownloadResult> {
  // Always extract metadata first
  const metadata = await extractYouTubeMetadata(videoId);
  
  if (!options.download) {
    // Get audio URL for streaming
    const audioUrl = await extractAudioUrl(videoId);
    return {
      ...metadata,
      audioUrl,
      is_downloaded: false,
    };
  }
  
  // For actual download
  const { localPath } = await downloadAndStoreAudio(
    `https://www.youtube.com/watch?v=${videoId}`,
    { 
      format: options.format || 'm4a',
      // trackId would be provided by caller when updating existing record
    }
  );
  
  // Get audio URL for potential streaming fallback
  const audioUrl = await extractAudioUrl(videoId);
  
  return {
    ...metadata,
    audioUrl,
    localPath,
    is_downloaded: true,
  };
}

// Update the existing extractAudioUrl function to support the new interface if needed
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

// Export the new function for use in API routes
export { downloadAudioWithMetadata };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/yt-client.test.ts`
Expected: PASS

- [ ] **Step 5: Commit wrapper update**

```bash
git add lib/yt/client.ts tests/unit/yt-client.test.ts
git commit -m "feat: enhance yt-dlp-exec wrapper to support downloads"
```

### Task 12: Create Downloaded Songs UI Section

**Files:**
- Create: `components/ui/DownloadedSongsSection.tsx`
- Create: `tests/ui/DownloadedSongsSection.test.tsx`

**Interfaces:**
- Consumes: None
- Produces: List of downloaded tracks from database

- [ ] **Step 1: Write failing test for downloaded songs section**

```typescript
import { render, screen } from '@testing-library/react';
import { DownloadedSongsSection } from '@/components/ui/DownloadedSongsSection';

describe('DownloadedSongsSection Component', () => {
  test('displays downloaded tracks when available', async () => {
    // Mock db query
    jest.spyOn(require('@/lib/db'), 'db').mockReturnValue({
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([
              { id: 'track1', title: 'Downloaded Song', artist: 'Test Artist', local_path: '/path/to/file.m4a' }
            ])
          })
        })
      })
    });
    
    render(<DownloadedSongsSection />);
    const songTitle = await screen.findByText(/downloaded song/i);
    expect(songTitle).toBeInTheDocument();
  });

  test('shows empty state when no downloads', async () => {
    // Mock db query returning empty array
    jest.spyOn(require('@/lib/db'), 'db').mockReturnValue({
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([])
          })
        })
      })
    });
    
    render(<DownloadedSongsSection />);
    const emptyMessage = await screen.findByText(/no downloaded tracks/i);
    expect(emptyMessage).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/ui/DownloadedSongsSection.test.tsx`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement DownloadedSongsSection component**

```typescript
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';
import { useEffect, useState } from 'react';
import { TrackCard } from '@/components/track/TrackCard';

export function DownloadedSongsSection() {
  const [tracks, setTracks] = useState<Array<typeof tracksTable.$inferSelect>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDownloadedTracks() {
      try {
        setLoading(true);
        const downloadedTracks = await db
          .select()
          .from(tracksTable)
          .where(eq(tracksTable.is_downloaded, true))
          .limit(50); // Reasonable limit
        
        setTracks(downloadedTracks);
        setLoading(false);
      } catch (err) {
        setError('Failed to load downloaded tracks');
        setLoading(false);
        console.error(err);
      }
    }

    loadDownloadedTracks();
  }, []);

  if (loading) return <div className="skeleton-loader">Loading downloaded tracks...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (tracks.length === 0) return <div className="empty-state">No downloaded tracks yet. Download some audio files to get started!</div>;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-[var(--accent)]">Downloaded Tracks</h2>
      <div className="space-y-3">
        {tracks.map(track => (
          <TrackCard 
            key={track.id} 
            track={track} 
            isDownloaded={true} 
          />
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/ui/DownloadedSongsSection.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit downloaded songs section**

```bash
git add components/ui/DownloadedSongsSection.tsx tests/ui/DownloadedSongsSection.test.tsx
git commit -m "feat: create downloaded tracks UI section"
```

### Task 13: Update Zustand Player for Local Files

**Files:**
- Modify: `lib/audio/store.ts`
- Create: `tests/unit/player-store.test.ts`

**Interfaces:**
- Consumes: Track data with optional local_path
- Produces: Audio playback from local file when available, otherwise stream

- [ ] **Step 1: Write failing test for player store with local files**

```typescript
import { usePlayerStore } from '@/lib/audio/store';

describe('Player Store with Local Files', () => {
  test('should set local audio source when track has local_path', () => {
    const trackWithLocalPath = {
      id: 'track1',
      videoId: 'vid1',
      title: 'Downloaded Track',
      artist: 'Test Artist',
      local_path: '/absolute/path/to/file.m4a',
      is_downloaded: true,
      // ... other fields
    };
    
    // Reset store
    usePlayerStore.getState().reset();
    
    // Set track
    usePlayerStore.getState().setTrack(trackWithLocalPath);
    
    // Check if local source is set
    const state = usePlayerStore.getState();
    expect(state.currentTrack).toEqual(trackWithLocalPath);
    expect(state.audioSource).toEqual(trackWithLocalPath.local_path); // Should be local path
  });

  test('should use streaming URL when no local path', () => {
    const streamedTrack = {
      id: 'track2',
      videoId: 'vid2',
      title: 'Streamed Track',
      testSelector',
      artist: 'Test Artist',
      local_path: null,
      is_downloaded: false,
      url: 'https://example.com/stream.mp3', // Streaming URL from API
      // ... other fields
    };
    
    usePlayerStore.getState().reset();
    usePlayerStore.getState().setTrack(streamedTrack);
    
    const state = usePlayerStore.getState();
    expect(state.audioSource).toEqual(streamedTrack.url); // Should be streaming URL
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/store/usePlayerStore.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Update Zustand player store**

```typescript
// lib/audio/store.ts
import { create } from 'zustand';
import type { Track, RepeatMode, PlayerSource } from '@/lib/types';

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  sourceQueue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  source: PlayerSource;
  audioSource: string | null; // Can be local file path or streaming URL
  
  setTrack: (track: Track | null) => void;
  play: () => void;
  pause: () => void;
  reset: () => void;
  // ... other methods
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
  audioSource: null,
  
  setTrack: (track) => {
    set({
      currentTrack: track,
      // Determine audio source: local file if downloaded and has path, otherwise stream URL
      audioSource: track?.is_downloaded && track.local_path 
        ? track.local_path 
        : track?.url || null,
    });
  },
  
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  reset: () => set({
    currentTrack: null,
    isPlaying: false,
    audioSource: null,
    queue: [],
    sourceQueue: [],
    currentTime: 0,
  }),
  
  // ... other methods remain the same
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/store/usePlayerStore.test.ts`
Expected: PASS

- [ ] **Step 5: Commit player store update**

```bash
git add lib/audio/store.ts tests/unit/player-store.test.ts
git commit -m "feat: update zustand player to handle local audio files"
```

### Task 14: Create Download API Route

**Files:**
- Create: `app/api/download/route.ts`
- Create: `tests/integration/download-api.test.ts`

**Interfaces:**
- Consumes: POST request with video URL and options
- Produces: JSON response with download status and file path

- [ ] **Step 1: Write failing test for download API route**

```typescript
import { POST } from '@/app/api/download/route';
// Note: For Next.js API route testing, we'd typically use mock request/response

describe('Download API Route', () => {
  test('should handle download request and return file path', async () => {
    // Mock request
    const mockRequest = {
      json: () => Promise.resolve({
        url: 'https://youtube.com/watch?v=test',
        format: 'm4a'
      })
    } as Request;
    
    // Mock yt-dlp-exec and db
    jest.mock('yt-dlp-exec');
    const { exec } = require('yt-dlp-exec');
    exec.mockResolvedValue({ stdout: '' });
    
    jest.spyOn(require('@/lib/db'), 'db').mockReturnValue({
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({})
        })
      })
    });
    
    const response = await POST(mockRequest);
    const data = await response.json();
    
    expect(data.success).toBe(true);
    expect(data.localPath).toContain('data/downloads');
    expect(data.localPath).toEndWith('.m4a');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/app/api/download/route.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement download API route**

```typescript
// app/api/download/route.ts
import { NextResponse } from 'next/server';
import { downloadAudioWithMetadata } from '@/lib/yt/client';

export async function POST(request: Request) {
  try {
    const { url, format, trackId } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }
    
    // Extract video ID from URL
    const videoId = new URL(url).searchParams.get('v');
    if (!videoId) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL' },
        { status: 400 }
      );
    }
    
    const result = await downloadAudioWithMetadata(videoId, { 
      format, 
      // trackId would be provided if updating existing track
    });
    
    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Download failed' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      localPath: result.localPath,
      audioUrl: result.audioUrl,
      trackId: result.trackId,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/app/api/download/route.test.ts`
Expected: PASS

- [ ] **Step 5: Commit download API route**

```bash
git add app/api/download/route.ts tests/integration/download-api.test.ts
git commit -m "feat: create download API route for local audio"
```

---

## Feature 5: Local File Import Feature

### Task 15: Create Import Manager

**Files:**
- Create: `lib/import-manager.ts`
- Create: `tests/unit/import-manager.test.ts`

**Interfaces:**
- Consumes: File object (from File API), target directory
- Produces: Copied file path and extracted metadata (title, artist)

- [ ] **Step 1: Write failing test for import manager**

```typescript
import { importAudioFile } from '@/lib/import-manager';
import { join } from 'path';

describe('Import Manager', () => {
  test('should copy file to download directory and extract metadata', async () => {
    // Mock file and fs operations
    const mockFile = new File(['fake mp3 data'], 'test-song.mp3', { type: 'audio/mpeg' });
    
    jest.spyOn(require('fs'), 'promises').mockImplementation(() => ({
      copyFile: jest.fn().mockResolvedValue(undefined),
    }));
    
    // Mock metadata extraction from filename
    jest.spyOn(require('./import-manager'), 'extractMetadataFromFilename')
      .mockReturnValue({ title: 'Test Song', artist: 'Test Artist' });
    
    const result = await importAudioFile(mockFile, join(process.cwd(), 'data', 'downloads'));
    
    expect(result.success).toBe(true);
    expect(result.localPath).toContain('data/downloads');
    expect(result.metadata).toEqual({ title: 'Test Song', artist: 'Test Artist' });
    
    // Verify file was copied
    expect(require('fs').promises.copyFile).toHaveBeenCalledWith(
      expect.anything(),
      expect.stringContaining('data/downloads')
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/unit/import-manager.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Implement import manager**

```typescript
import { promises as fs } from 'fs';
import { join } from 'path';
import { db } from '@/lib/db';
import { tracksTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

const DOWNLOADS_DIR = join(process.cwd(), 'data', 'downloads');

/**
 * Extract basic metadata from filename
 * Supports formats like: "Artist - Title.ext", "Title - Artist.ext", "Title.ext"
 */
export function extractMetadataFromFilename(filename: string): { title: string; artist: string } {
  // Remove extension
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
  
  // Common separators
  const separators = [' - ', ' – ', ' _ ']; // hyphen, en dash, underscore
  
  for (const sep of separators) {
    const parts = nameWithoutExt.split(sep);
    if (parts.length === 2) {
      // Try both orders: "Artist - Title" and "Title - Artist"
      const [part1, part2] = parts;
      
      // Heuristic: if part1 looks more like an artist name (shorter, capitalized) it's artist
      // This is simplistic - in reality you might want a more sophisticated approach
      return {
        artist: part1.trim(),
        title: part2.trim(),
      };
    }
  }
  
  // Fallback: treat entire filename as title, unknown artist
  return {
    title: nameWithoutExt,
    artist: 'Unknown Artist',
  };
}

export interface ImportResult {
  success: boolean;
  localPath?: string;
  metadata?: { title: string; artist: string };
  error?: string;
  trackId?: string;
}

export async function importAudioFile(
  file: File,
  targetDir: string = DOWNLOADS_DIR,
  options: { 
    overwrite?: boolean;
    updateDbWithTrackId?: string;
  } = {}
): Promise<ImportResult> {
  try {
    // Ensure target directory exists
    const { mkdirSync } = require('fs');
    if (!require('fs').existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true });
    }
    
    // Generate safe filename
    const safeFilename = file.name.replace(/[^\w\-_\.]/g, '_');
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substr(2, 9);
    const filename = `${timestamp}-${randomStr}-${safeFilename}`;
    const filePath = join(targetDir, filename);
    
    // Convert File to Buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    await fs.writeFile(filePath, buffer);
    
    // Extract metadata from filename
    const metadata = extractMetadataFromFilename(file.name);
    
    // If trackId provided, update database record
    let trackId: string | undefined;
    if (options.updateDbWithTrackId !== undefined) {
      await db
        .update(tracksTable)
        .set({
          is_downloaded: true,
          local_path: filePath,
          title: metadata.title,
          artist: metadata.artist,
        })
        .where(eq(tracksTable.id, options.updateDbWithTrackId));
      
      trackId = options.updateDbWithTrackId;
    }
    
    return {
      success: true,
      localPath: filePath,
      metadata,
      trackId,
    };
  } catch (error) {
    console.error('Import failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/unit/import-manager.test.ts
Expected: PASS

- [ ] **Step 5: Commit import manager**

```bash
git add lib/import-manager.ts tests/unit/import-manager.test.ts
Run: npm test -- src/unit/import-manager.test.ts
Expected: PASS
`