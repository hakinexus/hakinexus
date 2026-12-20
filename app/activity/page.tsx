import type { Metadata } from 'next';
import { getGitHubArchive } from '@/lib/github/client';
import { ActivityExplorerClient } from '@/components/activity/ActivityExplorerClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Activity',
  description:
    'Live multi-year GitHub contribution comparisons, streak history records, and commit logs.',
};

export default async function ActivityPage() {
  const archive = await getGitHubArchive();
  const publicRepos = archive.repositories.filter((r) => !r.isPrivate);

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
      <header className="mb-10 max-w-[66ch]">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Explorer</p>
        <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
          Activity & Commit Log
        </h1>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
          Live GitHub output analyzed across calendar years, monthly contribution buckets, streak
          longevity, and real commit history.
        </p>
      </header>

      <ActivityExplorerClient
        days={archive.days}
        commits={archive.commits}
        repositories={publicRepos}
        availableYears={archive.availableYears}
      />
    </div>
  );
}
