import type { Metadata } from 'next';
import { getGitHubArchive } from '@/lib/github/client';
import { ProjectsArchiveClient } from '@/components/projects/ProjectsArchiveClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Complete archive of live public GitHub repositories.',
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const [archive, params] = await Promise.all([getGitHubArchive(), searchParams]);
  const publicCount = archive.repositories.filter((r) => !r.isPrivate).length;
  const privateCount = archive.repositories.filter((r) => r.isPrivate).length;

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
      <header className="mb-10 max-w-[66ch]">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Archive</p>
        <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
          Projects & Repositories
        </h1>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
          {privateCount > 0
            ? `${publicCount} public and ${privateCount} private ${privateCount === 1 ? 'repository' : 'repositories'} synced live from GitHub. Private entries display name, description, and language overview only.`
            : `${publicCount} public repositories synced live from GitHub. Switch between editorial gallery framing and the compact ledger table.`}
        </p>
      </header>

      <ProjectsArchiveClient
        repositories={archive.repositories}
        caseStudySlugs={archive.repositories.map((r) => r.slug)}
        initialLanguage={params.lang ?? 'all'}
      />
    </div>
  );
}
