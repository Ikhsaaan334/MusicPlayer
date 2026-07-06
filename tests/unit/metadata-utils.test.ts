// tests/unit/metadata-utils.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractYouTubeMetadata, YouTubeMetadata } from '@/lib/metadata-utils';

// Mock youtube-dl-exec
vi.mock('youtube-dl-exec', () => {
  return {
    default: vi.fn(),
  };
});

import ytdl from 'youtube-dl-exec';

describe('YouTube Metadata Extraction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('extractYouTubeMetadata', () => {
    it('should extract tags and basic metadata from YouTube video', async () => {
      // Mock ytdl-exec response
      const mockMetadata = {
        id: 'test123',
        title: 'Test Song',
        uploader: 'Test Artist',
        duration: 240,
        view_count: 1000000,
        like_count: 50000,
        description: 'A test song description',
        upload_date: '20230101',
        categories: ['Music', 'Pop'],
        tags: ['pop', 'test', 'song', 'music'],
        channel_id: 'UCtest123',
      };

      (ytdl as any).mockResolvedValue(mockMetadata);

      const result = await extractYouTubeMetadata('test123');

      // Verify ytdl was called with correct options
      expect(ytdl).toHaveBeenCalledWith(
        'https://www.youtube.com/watch?v=test123',
        expect.objectContaining({
          dumpSingleJson: true,
          skipDownload: true,
        })
      );

      // Verify the result contains expected fields
      expect(result).toMatchObject({
        tags: ['pop', 'test', 'song', 'music'],
        category: 'Music', // first category
        description: 'A test song description',
        uploadDate: '20230101',
        viewCount: 1000000,
        likeCount: 50000,
        duration: 240,
        uploader: 'Test Artist',
        channelId: 'UCtest123',
        tagsString: 'pop,test,song,music',
      });
    });

    it('should handle missing metadata gracefully', async () => {
      // Mock ytdl-exec response with minimal data
      const mockMetadata = {
        id: 'test123',
        title: 'Test Song',
        uploader: 'Test Artist',
      };

      (ytdl as any).mockResolvedValue(mockMetadata);

      const result = await extractYouTubeMetadata('test123');

      // Should have empty arrays/defaults for missing fields
      expect(result.tags).toEqual([]);
      expect(result.category).toBeUndefined();
      expect(result.description).toBeUndefined();
      expect(result.viewCount).toBeUndefined();
      expect(result.likeCount).toBeUndefined();
      expect(result.duration).toBeUndefined();
      expect(result.uploadDate).toBeUndefined();
      expect(result.uploader).toBe('Test Artist');
      expect(result.channelId).toBeUndefined();
      expect(result.tagsString).toBeUndefined();
    });

    it('should handle empty tags array', async () => {
      // Mock ytdl-exec response with empty tags
      const mockMetadata = {
        id: 'test123',
        title: 'Test Song',
        uploader: 'Test Artist',
        tags: [],
        categories: ['Music'],
      };

      (ytdl as any).mockResolvedValue(mockMetadata);

      const result = await extractYouTubeMetadata('test123');

      expect(result.tags).toEqual([]);
      expect(result.category).toBe('Music');
      expect(result.tagsString).toBeUndefined(); // Empty array should not produce tagsString
    });
  });
});