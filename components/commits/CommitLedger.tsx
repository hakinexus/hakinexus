'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, FileCode2, Loader2 } from 'lucide-react';
import type { CommitRecord, ModifiedFile } from '@/types';
import { formatRelativeTime, getTagColorClass } from '@/lib/format';

interface LoadedDetails {
  loading: boolean;
  files: ModifiedFile[];
  additions?: number;
  deletions?: number;
}

export function CommitLedger({
  commits,
  repositories,
  initialCount = 10,
  showFilterBar = true,
}: {
  commits: CommitRecord[];
  repositories: string[];
  initialCount?: number;
  showFilterBar?: boolean;
}) {
  const [repoFilter, setRepoFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const [expandedSha, setExpandedSha] = useState<string | null>(null);
  const [copiedSha, setCopiedSha] = useState<string | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<string, LoadedDetails>>({});

  const filtered = useMemo(() => {
    return commits.filter((c) => {
      if (repoFilter !== 'all' && c.repo !== repoFilter) return false;
      return true;
    });
  }, [commits, repoFilter]);

  const shown = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  async function handleToggleExpand(commit: CommitRecord) {
    const nextExpanded = expandedSha === commit.sha ? null : commit.sha;
    setExpandedSha(nextExpanded);

    if (
      nextExpanded &&
      commit.repoFullName &&
      commit.files.length === 0 &&
      !detailsCache[commit.sha]
    ) {
      setDetailsCache((prev) => ({
        ...prev,
        [commit.sha]: { loading: true, files: [] },
      }));
      try {
        const res = await fetch(
          `/api/github/commit?repo=${encodeURIComponent(commit.repoFullName)}&sha=${encodeURIComponent(commit.sha)}`
        );
        if (!res.ok) throw new Error('failed');
        const json = (await res.json()) as {
          files: ModifiedFile[];
          additions: number;
          deletions: number;
        };
        setDetailsCache((prev) => ({
          ...prev,
          [commit.sha]: {
            loading: false,
            files: json.files ?? [],
            additions: json.additions,
            deletions: json.deletions,
          },
        }));
      } catch {
        setDetailsCache((prev) => ({
          ...prev,
          [commit.sha]: { loading: false, files: [] },
        }));
      }
    }
  }

  async function handleCopySha(shortSha: string) {
    try {
      await navigator.clipboard.writeText(shortSha);
      setCopiedSha(shortSha);
      window.setTimeout(() => setCopiedSha((curr) => (curr === shortSha ? null : curr)), 1600);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div>
      {showFilterBar && repositories.length > 0 && (
        <div className="mb-5 flex items-center gap-1.5 overflow-x-auto thin-scroll pb-1">
          <button
            type="button"
            onClick={() => {
              setRepoFilter('all');
              setVisibleCount(initialCount);
            }}
            className={`px-3.5 py-1.5 rounded-full font-mono text-[11.5px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              repoFilter === 'all'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-active)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            All
          </button>
          {repositories.slice(0, 8).map((repo) => (
            <button
              key={repo}
              type="button"
              onClick={() => {
                setRepoFilter(repo);
                setVisibleCount(initialCount);
              }}
              className={`px-3.5 py-1.5 rounded-full font-mono text-[11.5px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                repoFilter === repo
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-active)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {repo}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] py-14 text-center text-[13.5px] text-[var(--text-muted)]">
          No public commits found for the selected repository.
        </div>
      ) : (
        <div className="relative rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden">
          {/* Header row on desktop */}
          <div className="hidden md:grid grid-cols-[148px_1fr_76px_104px_88px] gap-4 border-b border-[var(--border-subtle)] px-6 py-3 text-[11.5px] font-medium text-[var(--text-muted)]">
            <span className="pl-4">Repository</span>
            <span>Commit</span>
            <span>SHA</span>
            <span className="text-right">Diff</span>
            <span className="text-right">Time</span>
          </div>

          <div className="relative">
            {/* Continuous 1px hairline vertical rail */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-0 bottom-0 left-[22px] w-[1px] bg-[var(--border-subtle)]"
            />

            <ul className="divide-y divide-[var(--border-subtle)]">
              {shown.map((commit) => {
                const expanded = expandedSha === commit.sha;
                const loaded = detailsCache[commit.sha];
                const files = commit.files.length > 0 ? commit.files : loaded?.files ?? [];
                const additions = loaded?.additions ?? commit.additions;
                const deletions = loaded?.deletions ?? commit.deletions;

                return (
                  <li key={commit.sha}>
                    <button
                      type="button"
                      onClick={() => handleToggleExpand(commit)}
                      aria-expanded={expanded}
                      className={`relative w-full text-left px-4 sm:px-6 py-3.5 transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-[148px_1fr_76px_104px_88px] gap-1.5 md:gap-4 items-baseline ${
                        expanded
                          ? 'bg-[var(--bg-elevated)]'
                          : 'hover:bg-[var(--bg-hover-subtle)]'
                      }`}
                    >
                      {/* Rail node */}
                      <span
                        aria-hidden="true"
                        className={`hidden md:block absolute left-[20px] top-1/2 -translate-y-1/2 h-[5px] w-[5px] rounded-full transition-colors ${
                          expanded ? 'bg-[var(--accent-live)]' : 'bg-[var(--border-active)]'
                        }`}
                      />

                      <span className="md:pl-4 font-mono text-[12px] text-[var(--text-secondary)] truncate">
                        {commit.repo}
                      </span>

                      <span className="flex items-baseline gap-2 min-w-0">
                        <span
                          className={`font-mono text-[11px] shrink-0 ${getTagColorClass(commit.tag)}`}
                        >
                          {commit.tag}
                        </span>
                        <span className="text-[13.5px] text-[var(--text-primary)] truncate">
                          {commit.subject}
                        </span>
                      </span>

                      <span className="hidden md:inline font-mono text-[11.5px] text-[var(--text-muted)] tabular">
                        {commit.shortSha}
                      </span>

                      <span className="hidden md:inline text-right font-mono text-[11.5px] tabular">
                        <span className="text-[var(--tag-feat)]">+{additions}</span>
                        <span className="text-[var(--text-muted)] mx-1">/</span>
                        <span className="text-[var(--tag-del)]">-{deletions}</span>
                      </span>

                      <span
                        suppressHydrationWarning
                        className="md:text-right font-mono text-[11px] text-[var(--text-muted)] tabular"
                      >
                        {formatRelativeTime(commit.timestamp)}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                          className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-diff-panel)]"
                        >
                          <div className="px-4 sm:px-6 md:pl-10 py-4 space-y-3.5">
                            {commit.body && (
                              <p className="max-w-[66ch] text-[13px] leading-[1.62] text-[var(--text-secondary)] whitespace-pre-line">
                                {commit.body}
                              </p>
                            )}

                            {loaded?.loading ? (
                              <div className="flex items-center gap-2 font-mono text-[11.5px] text-[var(--text-muted)] py-1">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Loading changed files from GitHub...</span>
                              </div>
                            ) : files.length > 0 ? (
                              <div className="space-y-1.5">
                                {files.map((file) => (
                                  <div
                                    key={file.path}
                                    className="flex items-center justify-between gap-4 font-mono text-[11.5px]"
                                  >
                                    <span className="flex items-center gap-2 min-w-0 text-[var(--text-secondary)]">
                                      <FileCode2
                                        className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0"
                                        strokeWidth={1.5}
                                      />
                                      <span className="truncate">{file.path}</span>
                                    </span>
                                    <span className="shrink-0 tabular">
                                      <span className="text-[var(--tag-feat)]">
                                        +{file.additions}
                                      </span>
                                      <span className="text-[var(--text-muted)] mx-1">/</span>
                                      <span className="text-[var(--tag-del)]">
                                        -{file.deletions}
                                      </span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="font-mono text-[11.5px] text-[var(--text-muted)]">
                                {commit.changedFilesCount
                                  ? `${commit.changedFilesCount} files changed on GitHub.`
                                  : 'Open the diff on GitHub to view full patch lines.'}
                              </p>
                            )}

                            <div className="pt-1 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                              <span>
                                {commit.branch} · {commit.date}
                              </span>
                              <div className="flex items-center gap-4">
                                <button
                                  type="button"
                                  onClick={() => handleCopySha(commit.shortSha)}
                                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                                >
                                  {copiedSha === commit.shortSha ? (
                                    <>
                                      <Check
                                        className="h-3 w-3 text-[var(--accent-live)]"
                                        strokeWidth={2}
                                      />
                                      <span>Copied SHA</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" strokeWidth={1.5} />
                                      <span>Copy {commit.shortSha}</span>
                                    </>
                                  )}
                                </button>
                                <a
                                  href={commit.url}
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                                >
                                  <span>View diff</span>
                                  <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                                </a>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {hasMore && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 12)}
            className="inline-flex h-10 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 font-mono text-[12px] text-[var(--text-secondary)] shadow-[var(--shadow-card)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Load earlier commits ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
