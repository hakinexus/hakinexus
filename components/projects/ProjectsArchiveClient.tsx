'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  GitFork,
  LayoutGrid,
  List,
  Lock,
  Star,
} from 'lucide-react';
import type { RepositoryRecord } from '@/types';
import { formatRelativeTime } from '@/lib/format';
import { ProjectCard } from './ProjectCard';

type SortKey = 'updated' | 'stars' | 'commits' | 'name';
type ViewMode = 'grid' | 'table';
type VisibilityFilter = 'all' | 'public' | 'private';

export function ProjectsArchiveClient({
  repositories,
  caseStudySlugs,
  initialLanguage = 'all',
}: {
  repositories: RepositoryRecord[];
  caseStudySlugs: string[];
  initialLanguage?: string;
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [visibility, setVisibility] = useState<VisibilityFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const studySet = useMemo(() => new Set(caseStudySlugs), [caseStudySlugs]);
  const hasPrivateRepos = useMemo(
    () => repositories.some((r) => r.isPrivate),
    [repositories]
  );

  const languages = useMemo(() => {
    const set = new Set<string>();
    repositories.forEach((r) => set.add(r.language));
    return ['all', ...Array.from(set)];
  }, [repositories]);

  const filtered = useMemo(() => {
    const list = repositories.filter((repo) => {
      if (language !== 'all' && repo.language !== language) return false;
      if (visibility === 'public' && repo.isPrivate) return false;
      if (visibility === 'private' && !repo.isPrivate) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'stars':
          return b.stars - a.stars;
        case 'commits':
          return b.commits - a.commits;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }, [repositories, language, visibility, sortBy]);

  return (
    <div>
      {/* Filter & View Controls (no search bar) */}
      <div className="mb-8 flex flex-col gap-4 border-y border-[var(--border-subtle)] py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Language filter strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll">
            {languages.map((lang) => {
              const active = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[11.5px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-active)]'
                      : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  {lang === 'all' ? 'All languages' : lang}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto shrink-0">
            <span className="hidden lg:inline font-mono text-[11px] text-[var(--text-muted)] tabular">
              {filtered.length} {filtered.length === 1 ? 'repo' : 'repos'}
            </span>

            {/* Sort dropdown */}
            <div className="relative">
              <label htmlFor="project-sort" className="sr-only">
                Sort repositories
              </label>
              <select
                id="project-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="appearance-none h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-3.5 pr-8 font-mono text-[11.5px] text-[var(--text-secondary)] hover:border-[var(--border-active)] outline-none cursor-pointer transition-colors"
              >
                <option value="updated">Sort: Recently updated</option>
                <option value="stars">Sort: Stars</option>
                <option value="commits">Sort: Commits</option>
                <option value="name">Sort: Name</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
            </div>

            {/* Grid <-> Table View Switch */}
            <div
              role="group"
              aria-label="Project layout view"
              className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Ledger table view"
                aria-pressed={viewMode === 'table'}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                <List className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>

        {/* Visibility segmented filter — only visible when private repos exist */}
        {hasPrivateRepos && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <div
              role="group"
              aria-label="Repository visibility"
              className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
            >
              {(['all', 'public', 'private'] as VisibilityFilter[]).map((key) => {
                const active = visibility === key;
                const label = key === 'all' ? 'All' : key === 'public' ? 'Public' : 'Private';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setVisibility(key)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono text-[11.5px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-thumb)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {key === 'private' && <Lock className="h-2.5 w-2.5" strokeWidth={1.7} />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]">
              Private repositories display metadata only
            </span>
          </div>
        )}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 text-center">
          <p className="text-[14px] text-[var(--text-secondary)]">
            No repositories match the selected filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setLanguage('all');
              setVisibility('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-xl border border-[var(--border-subtle)] px-4 font-mono text-[11.5px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((repo) => (
            <ProjectCard
              key={repo.slug}
              repo={repo}
              hasCaseStudy={studySet.has(repo.slug)}
            />
          ))}
        </div>
      ) : (
        /* Dense Swiss Ledger Table View */
        <div className="overflow-x-auto thin-scroll rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-medium text-[var(--text-muted)]">
                <th className="py-3.5 px-5 font-medium">Repository</th>
                <th className="py-3.5 px-4 font-medium">Language</th>
                <th className="py-3.5 px-4 font-medium text-right">Stars</th>
                <th className="py-3.5 px-4 font-medium text-right">Forks</th>
                <th className="py-3.5 px-4 font-medium text-right">Commits</th>
                <th className="py-3.5 px-4 font-medium text-right">Updated</th>
                <th className="py-3.5 px-5 font-medium text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((repo) => {
                const hasStudy = studySet.has(repo.slug);
                const isPrivate = Boolean(repo.isPrivate);
                return (
                  <tr
                    key={repo.slug}
                    className="hover:bg-[var(--bg-hover-subtle)] transition-colors"
                  >
                    <td className="py-3.5 px-5 max-w-[340px]">
                      <div className="flex items-center gap-2 font-medium text-[14px] text-[var(--text-primary)]">
                        {hasStudy ? (
                          <Link
                            href={`/projects/${repo.slug}`}
                            className="hover:text-[var(--accent-live)] transition-colors truncate"
                          >
                            {repo.name}
                          </Link>
                        ) : (
                          <span className="truncate">{repo.name}</span>
                        )}
                        {isPrivate && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-active)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] font-normal text-[var(--text-secondary)] shrink-0">
                            <Lock className="h-2.5 w-2.5" strokeWidth={1.7} />
                            Private
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)] truncate">
                        {repo.summary}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-[6px] w-[6px] rounded-full shrink-0"
                          style={{ backgroundColor: repo.languageColor }}
                          aria-hidden="true"
                        />
                        {repo.language}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[12px] text-[var(--text-primary)] tabular">
                      {isPrivate ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : (
                        <span className="inline-flex items-center justify-end gap-1">
                          <Star className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.5} />
                          {repo.stars}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[12px] text-[var(--text-secondary)] tabular">
                      {isPrivate ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : (
                        <span className="inline-flex items-center justify-end gap-1">
                          <GitFork className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.5} />
                          {repo.forks}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[12px] text-[var(--text-secondary)] tabular">
                      {isPrivate ? <span className="text-[var(--text-muted)]">—</span> : repo.commits}
                    </td>
                    <td
                      suppressHydrationWarning
                      className="py-3.5 px-4 text-right font-mono text-[11.5px] text-[var(--text-muted)] tabular whitespace-nowrap"
                    >
                      {formatRelativeTime(repo.updatedAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3 text-[12px]">
                        {hasStudy && (
                          <Link
                            href={`/projects/${repo.slug}`}
                            className="inline-flex items-center gap-1 text-[var(--text-primary)] hover:text-[var(--accent-live)] transition-colors"
                          >
                            <span>{isPrivate ? 'Details' : 'Study'}</span>
                            <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
                          </Link>
                        )}
                        {!isPrivate && (
                          <a
                            href={repo.url}
                            rel="noopener noreferrer"
                            aria-label={`${repo.name} source on GitHub`}
                            className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                          >
                            <span>Src</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
