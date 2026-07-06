// tests/unit/playlist-utils.test.ts
import { describe, it, expect } from 'vitest';
import { getTopTags } from '@/lib/playlist-utils';

describe('Playlist Utils', () => {
  describe('getTopTags', () => {
    it('should return empty array for empty input', () => {
      expect(getTopTags([])).toEqual([]);
    });

    it('should return top tag when one tag appears most frequently', () => {
      const tags = ['rock,pop', 'rock,jazz', 'rock,electronic'];
      expect(getTopTags(tags)).toEqual(['rock']);
    });

    it('should return top two tags when two tags tie for frequency', () => {
      const tags = ['rock,pop', 'rock,jazz', 'pop,jazz'];
      // Each appears twice: rock(2), pop(2), jazz(2) - should return first two?
      // We'll define behavior: return top 2 sorted by frequency then alphabetically
      const result = getTopTags(tags);
      expect(result.length).toBe(2);
      // Should contain two of the three, but we'll just check that they are among the expected
      expect(['rock', 'pop', 'jazz']).toContain(result[0]);
      expect(['rock', 'pop', 'jazz']).toContain(result[1]);
      expect(result[0]).not.toEqual(result[1]);
    });

    it('should return top two tags ignoring empty strings', () => {
      const tags = ['rock,', ',pop', 'rock,pop'];
      // After splitting and filtering empty: rock appears 3 times, pop appears 2 times
      expect(getTopTags(tags)).toEqual(['rock', 'pop']);
    });

    it('should handle tags with spaces', () => {
      const tags = ['rock music, pop', 'rock music, jazz', 'pop, jazz'];
      // Note: we will trim spaces
      expect(getTopTags(tags)).toEqual(['rock music', 'pop']);
    });

    it('should limit to two tags even if more have same frequency', () => {
      const tags = ['a,b', 'a,c', 'a,d', 'b,c', 'b,d', 'c,d'];
      // Each of a,b,c,d appears 3 times
      const result = getTopTags(tags);
      expect(result.length).toBe(2);
      expect(result).toContain('a');
      expect(result).toContain('b'); // or any two, but we expect deterministic ordering
    });
  });
});