'use client';

import { useMemo, useState } from 'react';
import type { CommitRecord, ContributionDay, RepositoryRecord } from '@/types';
import {
  calculateStreaks,
  computeMonthlyOutput,
  filterDaysByTimeframe,
} from '@/lib/github/metrics';
import { formatNumber, formatShortDate } from '@/lib/format';
import { CommitLedger } from '@/components/commits/CommitLedger';

export function ActivityExplorerClient({
  days,
  commits,
  repositories,
  availableYears,
}: {
  days: ContributionDay[];
  commits: CommitRecord[];
  repositories: RepositoryRecord[];
  availableYears: string[];
}) {
  const years = useMemo(() => {
    if (availableYears.length > 0) return availableYears;
    const derived = Array.from(new Set(days.map((d) => d.date.slice(0, 4)))).sort((a, b) =>
      b.localeCompare(a)
    );
    return derived.length > 0 ? derived : [String(new Date().getUTCFullYear())];
  }, [availableYears, days]);

  const [selectedYear, setSelectedYear] = useState<string>(years[0]);

  const yearComparisons = useMemo(() => {
    return years.map((year) => {
      const slice = filterDaysByTimeframe(days, year);
      const total = slice.reduce((s, d) => s + d.total, 0);
      const prs = slice.reduce((s, d) => s + d.prs, 0);
      const reviews = slice.reduce((s, d) => s + d.reviews, 0);
      const streaks = calculateStreaks(slice);
      return { year, total, prs, reviews, streaks };
    });
  }, [days, years]);

  const activeYearDays = useMemo(
    () => filterDaysByTimeframe(days, selectedYear),
    [days, selectedYear]
  );

  const monthly = useMemo(() => computeMonthlyOutput(activeYearDays), [activeYearDays]);
  const maxMonthly = Math.max(1, ...monthly.map((m) => m.total));

  const allTimeStreaks = useMemo(() => calculateStreaks(days), [days]);

  return (
    <div className="space-y-14">
      {/* Multi-year comparison strip */}
      <section aria-label="Multi-year contribution comparison">
        <div
          className={`grid grid-cols-1 border border-[var(--border-subtle)] bg-[var(--border-subtle)] gap-[1px] rounded-[24px] overflow-hidden shadow-[var(--shadow-card)] ${
            yearComparisons.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {yearComparisons.map((item) => {
            const active = selectedYear === item.year;
            return (
              <button
                key={item.year}
                type="button"
                onClick={() => setSelectedYear(item.year)}
                className={`text-left p-6 sm:p-7 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-hover-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[var(--text-muted)] tabular">
                    {item.year}
                  </span>
                  {active && (
                    <span className="font-mono text-[11px] text-[var(--accent-live)]">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-3 font-mono text-[32px] font-medium leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular">
                  {formatNumber(item.total)}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--text-muted)] tabular">
                  <span>{item.streaks.activePercentage}% active</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.streaks.longestStreak}d peak streak</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.prs} PRs</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Stacked monthly output bars */}
      <section
        aria-label="Monthly output breakdown"
        className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-5 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
              Monthly Output · {selectedYear}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Real contribution breakdown across commits, pull requests, reviews, and issues.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[var(--grid-3)]" />
              Commits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[var(--tag-perf)]" />
              PRs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[var(--tag-fix)]" />
              Reviews
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[var(--border-active)]" />
              Issues
            </span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-2 sm:gap-3 items-end h-[220px]">
          {monthly.map((m) => {
            const totalPct = m.total > 0 ? Math.max(5, (m.total / maxMonthly) * 100) : 2;
            const commitPct = (m.commits / Math.max(1, m.total)) * 100;
            const prPct = (m.prs / Math.max(1, m.total)) * 100;
            const revPct = (m.reviews / Math.max(1, m.total)) * 100;
            const issuePct = (m.issues / Math.max(1, m.total)) * 100;

            return (
              <div
                key={m.month}
                title={`${m.label} ${selectedYear}: ${m.total} total (${m.commits} commits, ${m.prs} PRs, ${m.reviews} reviews, ${m.issues} issues)`}
                className="flex flex-col items-center justify-end gap-2 h-full"
              >
                <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-muted)] tabular">
                  {m.total}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    style={{ height: `${totalPct}%` }}
                    className="w-full flex flex-col-reverse overflow-hidden rounded-t-[4px] rounded-b-[1px] gap-[1px] bg-[var(--grid-0)]"
                  >
                    {m.commits > 0 && (
                      <div style={{ height: `${commitPct}%` }} className="bg-[var(--grid-3)]" />
                    )}
                    {m.prs > 0 && (
                      <div style={{ height: `${prPct}%` }} className="bg-[var(--tag-perf)]" />
                    )}
                    {m.reviews > 0 && (
                      <div style={{ height: `${revPct}%` }} className="bg-[var(--tag-fix)]" />
                    )}
                    {m.issues > 0 && (
                      <div style={{ height: `${issuePct}%` }} className="bg-[var(--border-active)]" />
                    )}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">{m.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Streak history ledger */}
      <section aria-label="Streak records">
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--border-subtle)] bg-[var(--border-subtle)] gap-[1px] rounded-[24px] overflow-hidden shadow-[var(--shadow-card)]">
          <div className="bg-[var(--bg-surface)] p-6">
            <div className="text-[12px] font-medium text-[var(--text-muted)]">
              All-time longest streak
            </div>
            <div className="mt-2 font-mono text-[26px] font-medium text-[var(--text-primary)] tabular">
              {allTimeStreaks.longestStreak} days
            </div>
            {allTimeStreaks.longestStreakStart && allTimeStreaks.longestStreakEnd && (
              <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                {formatShortDate(allTimeStreaks.longestStreakStart)} —{' '}
                {formatShortDate(allTimeStreaks.longestStreakEnd)}
              </div>
            )}
          </div>
          <div className="bg-[var(--bg-surface)] p-6">
            <div className="text-[12px] font-medium text-[var(--text-muted)]">
              Current active streak
            </div>
            <div className="mt-2 font-mono text-[26px] font-medium text-[var(--accent-live)] tabular">
              {allTimeStreaks.currentStreak} days
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
              Consecutive days with activity
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] p-6">
            <div className="text-[12px] font-medium text-[var(--text-muted)]">
              Total active days
            </div>
            <div className="mt-2 font-mono text-[26px] font-medium text-[var(--text-primary)] tabular">
              {formatNumber(allTimeStreaks.activeDays)}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular">
              {allTimeStreaks.activePercentage}% of {formatNumber(allTimeStreaks.totalDays)} recorded days
            </div>
          </div>
        </div>
      </section>

      {/* Real commit history ledger */}
      <section aria-label="Commit history">
        <div className="mb-5">
          <h2 className="text-[20px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            Commit History
          </h2>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Real commits streamed from public repositories. Click any row to load changed files.
          </p>
        </div>

        <CommitLedger
          commits={commits}
          repositories={repositories.map((r) => r.slug)}
          initialCount={16}
        />
      </section>
    </div>
  );
}
