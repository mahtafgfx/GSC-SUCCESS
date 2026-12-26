import { matchEngineeringUniversity } from '../data/catalogs';
import type { Story, StoryCategory } from '../types';

function sortByMerit(stories: Story[]): Story[] {
  return [...stories].sort((a, b) => {
    const aMerit =
      typeof a.meritPosition === 'number' && a.meritPosition > 0
        ? a.meritPosition
        : Number.MAX_SAFE_INTEGER;
    const bMerit =
      typeof b.meritPosition === 'number' && b.meritPosition > 0
        ? b.meritPosition
        : Number.MAX_SAFE_INTEGER;
    if (aMerit !== bMerit) return aMerit - bMerit;
    if (a.featuredPin !== b.featuredPin) return a.featuredPin ? -1 : 1;
    return (b.publishedAt?.toMillis() ?? 0) - (a.publishedAt?.toMillis() ?? 0);
  });
}

function normalizedUnit(story: Story): string {
  return (story.unit || story.subject || 'General').trim().toLowerCase().replace(/\s+/g, ' ');
}

function institutionKey(institution: string): string {
  return institution.trim().toLowerCase().replace(/\s+/g, ' ');
}

function roundRobinBuckets(buckets: Map<string, Story[]>, limit: number): Story[] {
  const sortedBuckets = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, stories]) => sortByMerit(stories));
  const result: Story[] = [];

  for (let rank = 0; result.length < limit; rank += 1) {
    let added = false;
    for (const bucket of sortedBuckets) {
      if (bucket[rank] && result.length < limit) {
        result.push(bucket[rank]);
        added = true;
      }
    }
    if (!added) break;
  }

  return result;
}

function selectByExamAndUnit(
  stories: Story[],
  category: StoryCategory,
  limit: number
): Story[] {
  const buckets = new Map<string, Story[]>();
  for (const story of stories) {
    const exam = category === 'Medical' ? '' : institutionKey(story.institution);
    const key = `${exam}|${normalizedUnit(story)}`;
    const bucket = buckets.get(key) ?? [];
    bucket.push(story);
    buckets.set(key, bucket);
  }
  return roundRobinBuckets(buckets, limit);
}

function selectEngineering(stories: Story[], limit: number): Story[] {
  const universities = new Map<string, Map<string, Story[]>>();

  for (const story of stories) {
    const university =
      matchEngineeringUniversity(story.institution) || institutionKey(story.institution);
    const units = universities.get(university) ?? new Map<string, Story[]>();
    const unit = normalizedUnit(story);
    const bucket = units.get(unit) ?? [];
    bucket.push(story);
    units.set(unit, bucket);
    universities.set(university, units);
  }

  const universityQueues = [...universities.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, units]) => roundRobinBuckets(units, limit));
  const result: Story[] = [];

  for (let rank = 0; result.length < limit; rank += 1) {
    let added = false;
    for (const university of universityQueues) {
      if (university[rank] && result.length < limit) {
        result.push(university[rank]);
        added = true;
      }
    }
    if (!added) break;
  }

  return result;
}

export function selectFeaturedStories(
  stories: Story[],
  featuredYear: number,
  limitPerGroup: number
): Story[] {
  const limit = Math.max(1, Math.min(50, limitPerGroup || 10));
  const eligible = stories.filter(
    (story) => story.consent && !story.featuredHidden && story.admissionYear === featuredYear
  );
  const groups = [
    selectByExamAndUnit(
      eligible.filter((story) => story.category === 'Medical'),
      'Medical',
      limit
    ),
    selectByExamAndUnit(
      eligible.filter(
        (story) => story.category === 'University' || story.category === 'Abroad University'
      ),
      'University',
      limit
    ),
    selectEngineering(
      eligible.filter((story) => story.category === 'Engineering'),
      limit
    ),
    selectByExamAndUnit(
      eligible.filter((story) => story.category === 'Agriculture University'),
      'Agriculture University',
      limit
    ),
  ];

  const mixed: Story[] = [];
  for (let index = 0; groups.some((group) => group[index]); index += 1) {
    for (const group of groups) {
      if (group[index]) mixed.push(group[index]);
    }
  }
  return mixed;
}
