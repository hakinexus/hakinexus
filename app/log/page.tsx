import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import { getGitHubArchive } from '@/lib/github/client';
import { formatRelativeTime, formatShortDate } from '@/lib/format';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Log',
  description:
    'Real chronological shipping log built from live GitHub repositories and recent commits.',
};

export default async function LogIndexPage() {
  const archive = await getGitHubArchive();

  const entries = archive.repositories.map((repo) => {
    const repoCommits = repo.isPrivate
      ? []
      : archive.commits.filter((c) => c.repo === repo.slug).slice(0, 3);
    return { repo, repoCommits };
  });

  return (
    <div className="mx-auto max-w-[920px] px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
      <header className="mb-12 pb-8 border-b border-[var(--border-subtle)] max-w-[62ch]">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Changelog</p>
        <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
          Engineering Log
        </h1>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-secondary)]">
          Live chronological feed of repositories synced directly from GitHub. Private projects show
          metadata only.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 text-center text-[14px] text-[var(--text-muted)]">
          No repository activity available yet.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {entries.map(({ repo, repoCommits }) => {
            const isPrivate = Boolean(repo.isPrivate);
            return (
              <li key={repo.slug} className="py-7">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-[var(--text-muted)] tabular">
                  <span>{formatShortDate(repo.updatedAt.slice(0, 10))}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-[6px] w-[6px] rounded-full"
                      style={{ backgroundColor: repo.languageColor }}
                      aria-hidden="true"
                    />
                    {repo.language}
                  </span>
                  {isPrivate ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                        <Lock className="h-2.5 w-2.5" strokeWidth={1.7} />
                        Private
                      </span>
                    </>
                  ) : (
                    repo.commits > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{repo.commits} commits</span>
                      </>
                    )
                  )}
                  <span aria-hidden="true">·</span>
                  <span suppressHydrationWarning>Updated {formatRelativeTime(repo.updatedAt)}</span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-4">
                  <Link
                    href={`/projects/${repo.slug}`}
                    className="text-[22px] sm:text-[25px] font-medium tracking-[-0.025em] text-[var(--text-primary)] hover:text-[var(--accent-live)] transition-colors"
                  >
                    {repo.name}
                  </Link>
                  {!isPrivate && (
                    <a
                      href={repo.url}
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <span>Source</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  )}
                </div>

                <p className="mt-2 max-w-[66ch] text-[14.5px] leading-[1.6] text-[var(--text-secondary)]">
                  {repo.summary}
                </p>

                {!isPrivate && repoCommits.length > 0 && (
                  <ul className="mt-4 space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-card)]">
                    {repoCommits.map((commit) => (
                      <li
                        key={commit.sha}
                        className="flex items-baseline justify-between gap-4 text-[12.5px]"
                      >
                        <a
                          href={commit.url}
                          rel="noopener noreferrer"
                          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors truncate"
                        >
                          {commit.subject}
                        </a>
                        <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0 tabular">
                          {commit.shortSha}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <Link
                  href={`/projects/${repo.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:text-[var(--accent-live)] transition-colors"
                >
                  <span>{isPrivate ? 'View overview' : 'Inspect repository'}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
