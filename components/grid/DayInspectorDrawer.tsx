'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCode2,
  Loader2,
  X,
} from 'lucide-react';
import type { CommitRecord, ContributionDay, ModifiedFile } from '@/types';
import { formatMonthDay, getTagColorClass } from '@/lib/format';

interface DayInspectorDrawerProps {
  selectedDate: string | null;
  initialDay?: ContributionDay | null;
  repoFilter: string;
  onClose: () => void;
  onNavigateDay: (direction: -1 | 1) => void;
  canGoPrev: boolean;
  canGoNext: boolean;
}

interface DayApiPayload {
  date: string;
  day: ContributionDay | null;
  commits: CommitRecord[];
}

interface LoadedFiles {
  loading: boolean;
  files: ModifiedFile[];
  additions?: number;
  deletions?: number;
}

export function DayInspectorDrawer({
  selectedDate,
  initialDay = null,
  repoFilter,
  onClose,
  onNavigateDay,
  canGoPrev,
  canGoNext,
}: DayInspectorDrawerProps) {
  const requestKey = selectedDate ? `${selectedDate}:${repoFilter}` : null;
  const [result, setResult] = useState<{
    key: string;
    data: DayApiPayload | null;
    error: string | null;
  } | null>(null);
  const [expandedSha, setExpandedSha] = useState<string | null>(null);
  const [filesCache, setFilesCache] = useState<Record<string, LoadedFiles>>({});

  async function loadCommitFiles(commit: CommitRecord) {
    if (!commit.repoFullName || commit.files.length > 0 || filesCache[commit.sha]) return;
    setFilesCache((prev) => ({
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
      setFilesCache((prev) => ({
        ...prev,
        [commit.sha]: {
          loading: false,
          files: json.files ?? [],
          additions: json.additions,
          deletions: json.deletions,
        },
      }));
    } catch {
      setFilesCache((prev) => ({
        ...prev,
        [commit.sha]: { loading: false, files: [] },
      }));
    }
  }

  useEffect(() => {
    if (!selectedDate || !requestKey) return;

    const controller = new AbortController();
    const qs = new URLSearchParams({ date: selectedDate });
    if (repoFilter && repoFilter !== 'all') qs.set('repo', repoFilter);

    fetch(`/api/github/day?${qs.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load commit details.');
        return (await res.json()) as DayApiPayload;
      })
      .then((payload) => {
        setResult({ key: requestKey, data: payload, error: null });
        if (payload.commits[0]) {
          setExpandedSha(payload.commits[0].sha);
        } else {
          setExpandedSha(null);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResult({
          key: requestKey,
          data: null,
          error: 'Could not retrieve commit log for this date.',
        });
      });

    return () => controller.abort();
  }, [selectedDate, repoFilter, requestKey]);

  const loading = Boolean(requestKey && result?.key !== requestKey);
  const error = result?.key === requestKey ? result.error : null;
  const data = result?.key === requestKey ? result.data : null;
  const headerDay = data?.day ?? initialDay;

  // Keyboard navigation inside drawer
  useEffect(() => {
    if (!selectedDate) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && canGoPrev) {
        onNavigateDay(-1);
      } else if (e.key === 'ArrowRight' && canGoNext) {
        onNavigateDay(1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate, onClose, onNavigateDay, canGoPrev, canGoNext]);

  return (
    <AnimatePresence>
      {selectedDate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-[var(--overlay-scrim)] backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Commit inspector for ${formatMonthDay(selectedDate)}`}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 38, mass: 0.8 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] h-full border-l border-[var(--border-active)] bg-[var(--bg-popover)] backdrop-blur-2xl shadow-[var(--shadow-popover)] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 h-15 shrink-0">
              <div className="min-w-0">
                <h3 className="text-[14.5px] font-medium text-[var(--text-primary)] truncate">
                  {formatMonthDay(selectedDate)}
                </h3>
                {headerDay && (
                  <p className="font-mono text-[11px] text-[var(--text-muted)] tabular">
                    {headerDay.commits} commits · {headerDay.prs} PRs · {headerDay.reviews} reviews ·{' '}
                    {headerDay.issues} issues
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateDay(-1)}
                  disabled={!canGoPrev}
                  aria-label="Previous day"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-active)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateDay(1)}
                  disabled={!canGoNext}
                  aria-label="Next day"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-active)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close inspector drawer"
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto thin-scroll p-5">
              {loading && (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse"
                    />
                  ))}
                </div>
              )}

              {error && !loading && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[13px] text-[var(--tag-del)]">
                  {error}
                </div>
              )}

              {!loading && !error && data && data.commits.length === 0 && (
                <div className="py-14 text-center">
                  <p className="text-[14px] text-[var(--text-secondary)]">
                    {headerDay && headerDay.total > 0
                      ? `${headerDay.total} contributions recorded on GitHub.`
                      : 'No public commits recorded on this date.'}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)] leading-relaxed">
                    {headerDay && headerDay.total > 0
                      ? 'Activity may be inside private repositories or non-default branches.'
                      : 'Use ← or → keys to step to an adjacent day.'}
                  </p>
                </div>
              )}

              {!loading && !error && data && data.commits.length > 0 && (
                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-2xl overflow-hidden shadow-[var(--shadow-card)]">
                  {data.commits.map((commit) => {
                    const expanded = expandedSha === commit.sha;
                    const loaded = filesCache[commit.sha];
                    const files = commit.files.length > 0 ? commit.files : loaded?.files ?? [];
                    const additions = loaded?.additions ?? commit.additions;
                    const deletions = loaded?.deletions ?? commit.deletions;

                    return (
                      <div key={commit.sha} className="transition-colors">
                        <button
                          type="button"
                          onClick={() => {
                            const next = expanded ? null : commit.sha;
                            setExpandedSha(next);
                            if (next) loadCommitFiles(commit);
                          }}
                          aria-expanded={expanded}
                          className="w-full text-left px-4 py-3.5 hover:bg-[var(--bg-hover-subtle)] transition-colors cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="mt-0.5 text-[var(--text-muted)] shrink-0">
                                {expanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px]">
                                  <span className="text-[var(--text-secondary)]">{commit.repo}</span>
                                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className={getTagColorClass(commit.tag)}>{commit.tag}</span>
                                </div>
                                <p className="mt-1 text-[13px] leading-[1.45] text-[var(--text-primary)]">
                                  {commit.subject}
                                </p>
                              </div>
                            </div>

                            <div className="shrink-0 text-right font-mono text-[11px] tabular">
                              <div className="text-[var(--tag-feat)]">+{additions}</div>
                              <div className="text-[var(--tag-del)]">-{deletions}</div>
                            </div>
                          </div>
                        </button>

                        {expanded && (
                          <div className="px-4 pb-4 pt-1 border-t border-[var(--border-subtle)] bg-[var(--bg-diff-panel)]">
                            <div className="flex items-center justify-between gap-2 py-2 font-mono text-[11px]">
                              <span className="text-[var(--text-muted)]">
                                {commit.timestamp.slice(11, 16)} UTC · {commit.branch}
                              </span>
                              <a
                                href={commit.url}
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors tabular"
                              >
                                <span>{commit.shortSha}</span>
                                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                              </a>
                            </div>

                            {commit.body && (
                              <p className="mb-3 text-[12.5px] leading-[1.55] text-[var(--text-secondary)] whitespace-pre-line">
                                {commit.body}
                              </p>
                            )}

                            {loaded?.loading ? (
                              <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)] py-1">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                <span>Loading changed files...</span>
                              </div>
                            ) : files.length > 0 ? (
                              <div className="space-y-1.5">
                                {files.map((file) => (
                                  <div
                                    key={file.path}
                                    className="flex items-center justify-between gap-3 font-mono text-[11px]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 text-[var(--text-secondary)]">
                                      <FileCode2
                                        className="h-3 w-3 text-[var(--text-muted)] shrink-0"
                                        strokeWidth={1.5}
                                      />
                                      <span className="truncate">{file.path}</span>
                                    </div>
                                    <span className="shrink-0 tabular text-[var(--text-muted)]">
                                      <span className="text-[var(--tag-feat)]">+{file.additions}</span>{' '}
                                      <span className="text-[var(--tag-del)]">-{file.deletions}</span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => loadCommitFiles(commit)}
                                className="font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                              >
                                Load modified files from GitHub
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-[var(--border-subtle)] px-5 py-3 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)] shrink-0">
              <span>← / → navigate days</span>
              <span>ESC to close</span>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
