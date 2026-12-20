import type { Metadata } from 'next';
import { getGitHubArchive } from '@/lib/github/client';
import { aggregateLanguageShares, buildRealStackMatrix } from '@/lib/github/metrics';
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
  const privateCount = archive.repositories.filter((r) => r.isPrivate).length;

  const publicStack = buildRealStackMatrix(publicRepos, archive.languages, 'public');
  const allLanguages = aggregateLanguageShares(archive.repositories);
  const allStack = buildRealStackMatrix(archive.repositories, allLanguages, 'all');

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
      <header className="mb-10 max-w-[66ch]">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Matrix</p>
        <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
          Technical Stack
        </h1>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
          {privateCount > 0
            ? `Computed live from ${publicRepos.length} public and ${privateCount} private repositories. Toggle between public-only and combined language shares without exposing private code.`
            : `Computed live from ${publicRepos.length} public GitHub repositories. Select any language, topic, or platform to highlight where it is used.`}
        </p>
      </header>

      <StackMatrixClient
        publicStack={publicStack}
        publicLanguages={archive.languages}
        publicRepositories={publicRepos}
        allStack={allStack}
        allLanguages={allLanguages}
        allRepositories={archive.repositories}
        hasPrivateRepos={privateCount > 0}
      />
    </div>
  );
}
