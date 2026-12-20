import type { Metadata } from 'next';
import { getGitHubArchive } from '@/lib/github/client';
import { buildRealStackMatrix } from '@/lib/github/metrics';
import { StackMatrixClient } from '@/components/stack/StackMatrixClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Stack',
  description:
    'Real engineering stack matrix computed directly from live GitHub languages, topics, and deployments.',
};

export default async function StackPage() {
  const archive = await getGitHubArchive();
  const publicRepos = archive.repositories.filter((r) => !r.isPrivate);
  const realStack = buildRealStackMatrix(publicRepos, archive.languages);

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
      <header className="mb-10 max-w-[66ch]">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Matrix</p>
        <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
          Technical Stack
        </h1>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
          Computed live from {publicRepos.length} public GitHub repositories. Select any
          language, topic, or platform to highlight where it is used.
        </p>
      </header>

      <StackMatrixClient
        stack={realStack}
        languages={archive.languages}
        repositories={publicRepos}
        caseStudySlugs={publicRepos.map((r) => r.slug)}
      />
    </div>
  );
}
