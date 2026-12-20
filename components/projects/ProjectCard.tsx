'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, GitFork, Lock, Star } from 'lucide-react';
import type { RepositoryRecord } from '@/types';
import { formatRelativeTime } from '@/lib/format';
import { formatLiveHostname } from '@/lib/github/previews';
import { SpotlightCard } from '@/components/ui/SpotlightCard';

export function ProjectCard({
  repo,
}: {
  repo: RepositoryRecord;
  hasCaseStudy?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const isPrivate = Boolean(repo.isPrivate);
  const hasLivePreview = Boolean(
    !isPrivate && (repo.previewImages?.light || repo.previewImages?.dark) && !imgError
  );
  const hostname = formatLiveHostname(repo.liveUrl);

  return (
    <SpotlightCard className="group flex flex-col border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-[24px] shadow-[var(--shadow-card)] overflow-hidden hover:border-[var(--border-active)] hover:-translate-y-0.5 transition-all duration-250 ease-[cubic-bezier(0.32,0.72,0,1)]">
      {/* Minimalist 16:10 visual frame */}
      <Link
        href={`/projects/${repo.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] block"
      >
        {hasLivePreview ? (
          <div className="flex h-full w-full flex-col bg-[var(--bg-subtle)]">
            {/* Minimalist browser chrome bar */}
            <div className="flex h-7 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[var(--border-active)]" />
                <span className="h-2 w-2 rounded-full bg-[var(--border-active)]" />
                <span className="h-2 w-2 rounded-full bg-[var(--border-active)]" />
              </div>
              {hostname && (
                <span className="truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] leading-none text-[var(--text-muted)]">
                  {hostname}
                </span>
              )}
              <span className="w-8 shrink-0" aria-hidden="true" />
            </div>

            {/* Dual-theme live screenshot */}
            <div className="relative flex-1 w-full overflow-hidden">
              {repo.previewImages?.light && (
                <Image
                  src={repo.previewImages.light}
                  alt={`${repo.name} live light preview`}
                  fill
                  sizes="(max-width: 768px) 100vw, 560px"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="block dark:hidden object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.024]"
                />
              )}
              {repo.previewImages?.dark && (
                <Image
                  src={repo.previewImages.dark}
                  alt={`${repo.name} live dark preview`}
                  fill
                  sizes="(max-width: 768px) 100vw, 560px"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="hidden dark:block object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.024]"
                />
              )}
              {/* Crisp bottom language bar */}
              {repo.languageBreakdown && repo.languageBreakdown.length > 0 && (
                <div className="absolute inset-x-0 bottom-0 h-[3px] flex overflow-hidden">
                  {repo.languageBreakdown.slice(0, 5).map((lang) => (
                    <span
                      key={lang.name}
                      style={{
                        width: `${lang.percentage}%`,
                        backgroundColor: lang.color,
                      }}
                      className="h-full"
                      aria-hidden="true"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : repo.featuredImage && !imgError && !isPrivate ? (
          <Image
            src={repo.featuredImage}
            alt={`${repo.name} preview`}
            fill
            sizes="(max-width: 768px) 100vw, 560px"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.024]"
          />
        ) : (
          <div className="draft-grid h-full w-full flex flex-col items-start justify-between p-6 bg-[var(--bg-subtle)] relative overflow-hidden">
            {/* Whisper-soft bespoke corner wash tinted by primary language */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-[0.14] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.22]"
              style={{ backgroundColor: repo.languageColor }}
            />
            <div className="relative z-10 w-full flex items-center justify-between gap-3 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-[7px] w-[7px] rounded-full shrink-0"
                  style={{ backgroundColor: repo.languageColor }}
                  aria-hidden="true"
                />
                <span>{repo.language}</span>
              </span>
              {isPrivate ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-active)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)]">
                  <Lock className="h-2.5 w-2.5" strokeWidth={1.8} />
                  <span>Private</span>
                </span>
              ) : (
                <span className="tabular">{repo.license}</span>
              )}
            </div>

            <div className="relative z-10 w-full flex items-end justify-between gap-4">
              <span className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.038em] text-[var(--text-primary)] leading-none truncate">
                {repo.name}
              </span>
              {isPrivate ? (
                <Lock
                  className="h-4.5 w-4.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0"
                  strokeWidth={1.5}
                />
              ) : (
                <ArrowUpRight
                  className="h-5 w-5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                  strokeWidth={1.5}
                />
              )}
            </div>

            {repo.languageBreakdown && repo.languageBreakdown.length > 0 && (
              <div className="absolute inset-x-0 bottom-0 h-[3px] flex overflow-hidden">
                {repo.languageBreakdown.slice(0, 5).map((lang) => (
                  <span
                    key={lang.name}
                    style={{
                      width: `${lang.percentage}%`,
                      backgroundColor: lang.color,
                    }}
                    className="h-full"
                    aria-hidden="true"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </Link>

      {/* Metadata & copy */}
      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[18px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {repo.name}
          </h3>
          {isPrivate ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] shrink-0 pt-1">
              <Lock className="h-3 w-3" strokeWidth={1.6} />
              <span>Private</span>
            </span>
          ) : (
            <div className="flex items-center gap-3 font-mono text-[11.5px] text-[var(--text-muted)] tabular shrink-0 pt-0.5">
              <span className="inline-flex items-center gap-1" title="Stars">
                <Star className="h-3 w-3" strokeWidth={1.5} />
                {repo.stars}
              </span>
              <span className="inline-flex items-center gap-1" title="Forks">
                <GitFork className="h-3 w-3" strokeWidth={1.5} />
                {repo.forks}
              </span>
            </div>
          )}
        </div>

        <p className="mt-2.5 text-[14px] leading-[1.6] text-[var(--text-secondary)] flex-1">
          {repo.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11.5px] text-[var(--text-muted)] tabular">
          <span
            className="h-[6px] w-[6px] rounded-full shrink-0"
            style={{ backgroundColor: repo.languageColor }}
            aria-hidden="true"
          />
          <span>{repo.language}</span>
          {!isPrivate && repo.commits > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{repo.commits} commits</span>
            </>
          )}
          {isPrivate && repo.license && (
            <>
              <span aria-hidden="true">·</span>
              <span>{repo.license}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span suppressHydrationWarning>Updated {formatRelativeTime(repo.updatedAt)}</span>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4 text-[13px]">
          <Link
            href={`/projects/${repo.slug}`}
            className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium hover:text-[var(--accent-live)] transition-colors"
          >
            <span>{isPrivate ? 'View overview' : 'Inspect repository'}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>

          {isPrivate ? (
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Metadata only
            </span>
          ) : (
            <div className="flex items-center gap-4 text-[var(--text-muted)]">
              <a
                href={repo.url}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
              >
                <span>Source</span>
                <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
              </a>
              {repo.liveUrl && (
                <a
                  href={repo.liveUrl}
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                >
                  <span>Live</span>
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
