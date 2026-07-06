// lib/metadata-utils.ts
import ytdl from 'youtube-dl-exec';

/**
 * YouTube metadata extracted from a video
 */
export interface YouTubeMetadata {
  /** Video tags/tags from YouTube (categories, genres, etc.) */
  tags: string[];
  /** Video category from YouTube */
  category?: string;
  /** Video description (truncated if too long) */
  description?: string;
  /** Video upload date */
  uploadDate?: string;
  /** Video view count */
  viewCount?: number;
  /** Video like count */
  likeCount?: number;
  /** Video duration in seconds */
  duration?: number;
  /** Video uploader/channel name */
  uploader?: string;
  /** Video channel ID */
  channelId?: string;
  /** Video tags as a comma-separated string for storage */
  tagsString?: string;
}

/**
 * Extract metadata from a YouTube video using yt-dlp-exec
 * @param videoId YouTube video ID
 * @returns Promise resolving to YouTube metadata
 */
export async function extractYouTubeMetadata(videoId: string): Promise<YouTubeMetadata> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;

  try {
    let metadata = await ytdl(url, {
      dumpSingleJson: true,
      skipDownload: true,
      noWarnings: true,
      quiet: true,
    });

    if (typeof metadata === 'string') {
      // dumpSingleJson returns a JSON string
      metadata = JSON.parse(metadata);
    }
    // Now treat as any
    const meta = metadata as any;

    // Convert ytdl-exec response to our YouTubeMetadata format
    const result: YouTubeMetadata = {
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      category: Array.isArray(meta.categories) && meta.categories.length > 0
        ? meta.categories[0]
        : undefined,
      description: meta.description || undefined,
      uploadDate: meta.upload_date || undefined,
      viewCount: typeof meta.view_count === 'number' ? meta.view_count : undefined,
      likeCount: typeof meta.like_count === 'number' ? meta.like_count : undefined,
      duration: typeof meta.duration === 'number' ? meta.duration : undefined,
      uploader: meta.uploader || undefined,
      channelId: meta.channel_id || undefined,
    };

    // Create tagsString from tags if we have tags
    if (result.tags && result.tags.length > 0) {
      result.tagsString = result.tags.join(',');
    }

    return result;
  } catch (error) {
    // If metadata extraction fails, return empty metadata
    console.warn(`Failed to extract metadata for video ${videoId}:`, error);
    return {
      tags: [],
    };
  }
}