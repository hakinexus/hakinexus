import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Lock,
  Star,
} from 'lucide-react';
import { getGitHubArchive, getRepoReadme } from '@/lib/github/client';
import { formatLiveHostname } from '@/lib/github/previews';
import { formatBytes, formatRelativeTime, formatShortDate } from '@/lib/format';
import { ReadingProgress } from '@/components/ui/ReadingProgress';
import { ScopedCommitStrip } from '@/components/projects/ScopedCommitStrip';
import { CommitLedger } from '@/components/commits/CommitLedger';
import { ReadmeViewer } from '@/components/projects/ReadmeViewer';

export const revalidate = 300;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const archive = await getGitHubArchive();
  const repo = archive.repositories.find((r) => r.slug === slug.toLowerCase());
  if (!repo) return { title: 'Repository Not Found' };
  return {
    title: repo.name,
    description: repo.summary,
  };
}

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const archive = await getGitHubArchive();
  const repo = archive.repositories.find((r) => r.slug === slug.toLowerCase());
  if (!repo) notFound();

  const isPrivate = Boolean(repo.isPrivate);
  const readme = isPrivate ? null : await getRepoReadme(repo.fullName);
  const recentCommits = isPrivate ? [] : archive.commits.filter((c) => c.repo === repo.slug);

  return (
    <>
      <ReadingProgress />
      <article className="mx-auto max-w-[1000px] px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Back to repositories</span>
        </Link>

        {/* Header */}
        <header className="mt-8 pb-8 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-[var(--text-muted)]">
            {isPrivate ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-active)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                <Lock className="h-3 w-3" strokeWidth={1.7} />
                <span>Private repository</span>
              </span>
            ) : (
              <span>{repo.fullName}</span>
            )}
            {repo.license && (
              <>
                <span aria-hidden="true">·</span>
                <span>{repo.license}</span>
              </>
            )}
            {!isPrivate && repo.defaultBranch && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                  {repo.defaultBranch}
                </span>
              </>
            )}
          </div>

          <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.5rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-[var(--text-primary)]">
            {repo.name}
          </h1>

          <p className="mt-4 max-w-[64ch] text-[16px] leading-[1.65] text-[var(--text-secondary)]">
            {repo.summary}
          </p>

          {repo.topics.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11.5px] text-[var(--text-muted)]">
              {repo.topics.map((topic, idx) => (
                <span key={topic} className="inline-flex items-center gap-3">
                  <span>{topic}</span>
                  {idx < repo.topics.length - 1 && (
                    <span className="opacity-40" aria-hidden="true">
                      /
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 font-mono text-[12px] text-[var(--text-secondary)] tabular">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-[7px] w-[7px] rounded-full"
                  style={{ backgroundColor: repo.languageColor }}
                  aria-hidden="true"
                />
                {repo.language}
              </span>
              {!isPrivate && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    {repo.stars}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    {repo.forks}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitCommitHorizontal
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      strokeWidth={1.5}
                    />
                    {repo.commits}
                  </span>
                </>
              )}
              <span className="text-[var(--text-muted)]" suppressHydrationWarning>
                Updated {formatRelativeTime(repo.updatedAt)}
              </span>
            </div>

            {!isPrivate && (
              <div className="flex items-center gap-3">
                <a
                  href={repo.url}
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-[12.5px] font-medium text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
                >
                  <span>View on GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                </a>
                {repo.liveUrl && (
                  <a
                    href={repo.liveUrl}
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--border-active)] transition-colors"
                  >
                    <span>Live site</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Live Deployment Browser Frame (public repos with verified preview only) */}
        {!isPrivate && (repo.previewImages?.light || repo.previewImages?.dark) && (
          <figure className="my-8 overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] shadow-[var(--shadow-card)]">
            <div className="flex h-9 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-active)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-active)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-active)]" />
              </div>
              {repo.liveUrl ? (
                <a
                  href={repo.liveUrl}
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-[11px] leading-none text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)] transition-colors truncate"
                >
                  <span>{formatLiveHostname(repo.liveUrl)}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                </a>
              ) : (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">{repo.name}</span>
              )}
              <span className="w-10 shrink-0" aria-hidden="true" />
            </div>
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-canvas)]">
              {repo.previewImages.light && (
                <Image
                  src={repo.previewImages.light}
                  alt={`${repo.name} live light preview`}
                  fill
                  sizes="(max-width: 1000px) 100vw, 1000px"
                  priority
                  referrerPolicy="no-referrer"
                  className="block dark:hidden object-cover object-top"
                />
              )}
              {repo.previewImages.dark && (
                <Image
                  src={repo.previewImages.dark}
                  alt={`${repo.name} live dark preview`}
                  fill
                  sizes="(max-width: 1000px) 100vw, 1000px"
                  priority
                  referrerPolicy="no-referrer"
                  className="hidden dark:block object-cover object-top"
                />
              )}
            </div>
          </figure>
        )}

        {isPrivate ? (
          <dl className="my-8 grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-subtle)] bg-[var(--border-subtle)] gap-[1px] rounded-[22px] overflow-hidden shadow-[var(--shadow-card)]">
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] leading-[1.6]">
                Private
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Visibility</dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] capitalize leading-[1.6]">
                {repo.status}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Status</dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] tabular leading-[1.6]">
                {repo.createdAt ? formatShortDate(repo.createdAt.slice(0, 10)) : '—'}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Created</dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] tabular leading-[1.6]">
                {formatShortDate(repo.updatedAt.slice(0, 10))}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Last updated</dt>
            </div>
          </dl>
        ) : (
          <dl className="my-8 grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-subtle)] bg-[var(--border-subtle)] gap-[1px] rounded-[22px] overflow-hidden shadow-[var(--shadow-card)]">
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[24px] font-medium tracking-[-0.025em] text-[var(--text-primary)] tabular">
                {repo.commits}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
                Commits on default branch
              </dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[24px] font-medium tracking-[-0.025em] text-[var(--text-primary)] tabular">
                {repo.stars}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Stars</dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[24px] font-medium tracking-[-0.025em] text-[var(--text-primary)] tabular">
                {repo.openIssues}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">Open issues</dt>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <dd className="font-mono text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] tabular leading-[1.6]">
                {repo.createdAt ? formatShortDate(repo.createdAt.slice(0, 10)) : repo.license}
              </dd>
              <dt className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
                {repo.createdAt ? 'Created' : 'License'}
              </dt>
            </div>
          </dl>
        )}

        {/* Real Language Composition */}
        {repo.languageBreakdown && repo.languageBreakdown.length > 0 && (
          <section className="my-8 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-5 sm:p-6">
            <h2 className="text-[12px] font-medium text-[var(--text-muted)] mb-4">
              Language composition
            </h2>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full gap-[2px]">
              {repo.languageBreakdown.map((lang) => (
                <div
                  key={lang.name}
                  style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                  className="h-full"
                  title={`${lang.name}: ${lang.percentage.toFixed(1)}%`}
                />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11.5px] text-[var(--text-secondary)] tabular">
              {repo.languageBreakdown.map((lang) => (
                <span key={lang.name} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-[6px] w-[6px] rounded-full shrink-0"
                    style={{ backgroundColor: lang.color }}
                  />
                  <span className="text-[var(--text-primary)]">{lang.name}</span>
                  <span className="text-[var(--text-muted)]">
                    {isPrivate
                      ? `${lang.percentage.toFixed(1)}%`
                      : `${lang.percentage.toFixed(1)}% · ${formatBytes(lang.bytes)}`}
                  </span>
                </span>
              ))}
            </div>
          </section>
        )}

        {isPrivate ? (
          <section className="my-10 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] px-6 py-8 flex items-start gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-active)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0">
              <Lock className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <div>
              <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                Source code kept private
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
                This repository is private. Only its name, description, topics, and language overview
                are shared here — commits, diffs, source links, and documentation remain hidden.
              </p>
            </div>
          </section>
        ) : (
          <>
            {/* Scoped Repository Commit Strip */}
            <div className="my-8">
              <ScopedCommitStrip days={archive.days} repoSlug={repo.slug} />
            </div>

            {/* Rendered Markdown README */}
            {readme && (
              <ReadmeViewer
                markdown={readme}
                repoFullName={repo.fullName}
                repoUrl={repo.url}
                defaultBranch={repo.defaultBranch}
              />
            )}

            {/* Real Recent Commits */}
            <section className="mt-12">
              <div className="mb-5">
                <h2 className="text-[20px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  Recent Commits
                </h2>
                <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
                  Click any commit to load changed files directly from GitHub.
                </p>
              </div>
              <CommitLedger
                commits={recentCommits}
                repositories={[repo.slug]}
                initialCount={12}
                showFilterBar={false}
              />
            </section>
          </>
        )}
      </article>
    </>
  );
}
