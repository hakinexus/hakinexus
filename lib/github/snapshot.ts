import type { CommitRecord, GitHubArchiveData } from '@/types';

/**
 * Minimal neutral fallback returned ONLY when GitHub credentials are not configured.
 * Contains zero fabricated projects, fake commits, fake metrics, or fake social profiles.
 */
export function getSnapshotArchive(): GitHubArchiveData {
  const year = String(new Date().getUTCFullYear());
  const nowIso = new Date().toISOString();

  return {
    profile: {
      handle: 'hakinexus',
      displayName: 'hakinexus',
      statement: 'GitHub engineering archive.',
      bio: '',
      location: '',
      timezone: '',
      email: 'hakinexsus@gmail.com',
      instagramHandle: '@h.hijaz1',
      avatarUrl: '',
      followers: 0,
      following: 0,
      publicRepos: 0,
      lastSyncedAt: nowIso,
      lastPushAt: nowIso,
      lastPushRepo: 'hakinexus',
      dataSource: 'snapshot',
      links: {
        github: 'https://github.com/hakinexus',
        instagram: 'https://instagram.com/h.hijaz1',
        email: 'mailto:hakinexsus@gmail.com',
      },
    },
    days: [],
    repositories: [],
    languages: [],
    commits: [],
    totals: {
      prsMerged: 0,
      codeReviews: 0,
      issuesClosed: 0,
      starsEarned: 0,
    },
    availableYears: [year],
    buildMeta: {
      sha: '',
      version: 'live',
      cachedAt: nowIso,
    },
  };
}

export function getSyntheticCommitsForDay(): CommitRecord[] {
  return [];
}
