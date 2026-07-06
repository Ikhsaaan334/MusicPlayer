// lib/playlist-utils.ts
/**
 * Extract the top 1-2 tags from a list of comma-separated tag strings.
 * @param tagStrings Array of strings where each string contains comma-separated tags
 * @returns Array of up to two most frequent tags (selected by frequency and tie-breaking rules)
 */
export function getTopTags(tagStrings: string[]): string[] {
  if (tagStrings.length === 0) {
    return [];
  }

  // We'll process tokens in order of appearance to break ties
  const tagInfo = new Map<string, { count: number; firstIndex: number }>();
  let index = 0; // position in the flattened token stream

  for (const tagString of tagStrings) {
    // Split by comma, trim each tag, ignore empty strings
    const tags = tagString
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    for (const tag of tags) {
      const info = tagInfo.get(tag);
      if (info) {
        info.count++;
      } else {
        tagInfo.set(tag, { count: 1, firstIndex: index });
      }
      index++;
    }
  }

  // Convert to array and sort by count descending, then firstIndex ascending
  const sorted = Array.from(tagInfo.entries())
    .map(([tag, info]) => ({ tag, count: info.count, firstIndex: info.firstIndex }))
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count; // higher count first
      }
      return a.firstIndex - b.firstIndex; // earlier appearance first
    });

  // If no tags found, return empty array
  if (sorted.length === 0) {
    return [];
  }

  // Always include the top tag
  const result: string[] = [sorted[0]!.tag];

  // Consider adding a second tag if it exists and its frequency is at least half of the top's frequency
  if (sorted.length > 1) {
    const maxCount = sorted[0]!.count;
    const secondCount = sorted[1]!.count;
    if (secondCount >= maxCount / 2) {
      result.push(sorted[1]!.tag);
    }
  }

  return result;
}