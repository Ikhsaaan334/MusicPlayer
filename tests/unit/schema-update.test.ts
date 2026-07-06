import { describe, it, expect } from 'vitest';
import { tracks } from '@/lib/db/schema';

describe('Tracks Table Schema', () => {
  it('should have tags column', () => {
    expect(tracks.tags).toBeDefined();
  });

  it('should have is_downloaded column', () => {
    expect(tracks.is_downloaded).toBeDefined();
  });

  it('should have local_path column', () => {
    expect(tracks.local_path).toBeDefined();
  });
});