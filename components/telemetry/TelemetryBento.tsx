'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type {
  CommitRecord,
  EngineeringTotals,
  LanguageShare,
  MonthlyOutput,
  RepositoryRecord,
  RhythmDay,
  StreakStats,
} from '@/types';
import { formatCompactNumber, formatNumber, formatRelativeTime } from '@/lib/format';
import { SpotlightCard } from '@/components/ui/SpotlightCard';

interface TelemetryBentoProps {
  trailingTotal: number;
  monthlyOutput: MonthlyOutput[];
  streaks: StreakStats;
  rhythm: RhythmDay[];
  languages: LanguageShare[];
  totals: EngineeringTotals;
  activeRepo: RepositoryRecord | null;
  latestCommit: CommitRecord | null;
}

export function TelemetryBento({
  trailingTotal,
  monthlyOutput,
  streaks,
  rhythm,
  languages,
  totals,
  activeRepo,
  latestCommit,
}: TelemetryBentoProps) {
  const [hoveredLang, setHoveredLang] = useState<LanguageShare | null>(null);
  const [hoveredDay, setHoveredDay] = useState<RhythmDay | null>(null);

  const recent12 = monthlyOutput.slice(-12);
  const maxMonth = Math.max(1, ...recent12.map((m) => m.total));
  const sparkPoints = recent12
    .map((m, idx) => {
      const x = recent12.length > 1 ? (idx / (recent12.length - 1)) * 220 : 110;
      const y = 38 - (m.total / maxMonth) * 32;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const sparkArea = `0,40 ${sparkPoints} 220,40`;

  const maxRhythm = Math.max(1, ...rhythm.map((d) => d.commits));
  const peakDay = [...rhythm].sort((a, b) => b.commits - a.commits)[0];
  const activeLang = hoveredLang ?? languages[0] ?? null;

  return (
    <section aria-label="Engineering telemetry" className="mx-auto max-w-[1180px] px-4 sm:px-6 pb-20 sm:pb-28">
      <div className="flex items-baseline justify-between gap-4 mb-5">
        <h2 className="text-[clamp(1.35rem,2.2vw,1.65rem)] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
          Telemetry
        </h2>
        <span className="font-mono text-[11.5px] text-[var(--text-muted)]">
          Trailing 365 days
        </span>
      </div>

      {/* Single flat 1px hairline-divided 12-column architectural grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 border border-[var(--border-subtle)] bg-[var(--border-subtle)] gap-[1px] rounded-[24px] overflow-hidden shadow-[var(--shadow-card)]">
        {/* 1. Total Contributions + Sparkline */}
        <SpotlightCard className="md:col-span-4 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[192px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Total contributions
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular">365d</span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="font-mono text-[clamp(2rem,3vw,2.75rem)] font-medium leading-none tracking-[-0.035em] text-[var(--text-primary)] tabular">
              {formatNumber(trailingTotal)}
            </div>
            <svg
              viewBox="0 0 220 42"
              aria-hidden="true"
              className="h-10 w-[132px] shrink-0 overflow-visible"
            >
              <polygon points={sparkArea} fill="var(--accent-live)" opacity="0.1" />
              <polyline
                points={sparkPoints}
                fill="none"
                stroke="var(--accent-live)"
                strokeWidth="1.6"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <p className="mt-4 text-[12px] text-[var(--text-muted)] tabular">
            {formatNumber(Math.round(trailingTotal / 52))} average per week
          </p>
        </SpotlightCard>

        {/* 2. Streak Engine */}
        <SpotlightCard className="md:col-span-4 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[192px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Streak engine
            </span>
            <span className="font-mono text-[11px] text-[var(--accent-live)] tabular">
              {streaks.activePercentage}% active
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-6">
            <div>
              <div className="font-mono text-[clamp(2rem,3vw,2.6rem)] font-medium leading-none tracking-[-0.035em] text-[var(--text-primary)] tabular">
                {streaks.currentStreak}
                <span className="text-[16px] text-[var(--text-muted)] ml-1">d</span>
              </div>
              <div className="mt-2 text-[12px] text-[var(--text-muted)]">Current streak</div>
            </div>
            <div>
              <div className="font-mono text-[clamp(2rem,3vw,2.5rem)] font-medium leading-none tracking-[-0.03em] text-[var(--text-secondary)] tabular">
                {streaks.longestStreak}
                <span className="text-[16px] text-[var(--text-muted)] ml-1">d</span>
              </div>
              <div className="mt-2 text-[12px] text-[var(--text-muted)]">Longest streak</div>
            </div>
          </div>

          <div className="mt-4 h-[3px] w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-live)] transition-all duration-300"
              style={{ width: `${Math.min(100, streaks.activePercentage)}%` }}
            />
          </div>
        </SpotlightCard>

        {/* 3. Weekly Coding Rhythm */}
        <SpotlightCard className="md:col-span-4 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[192px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Weekly rhythm
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular truncate">
              {hoveredDay
                ? `${hoveredDay.day} · ${hoveredDay.commits}${hoveredDay.peakHour ? ` · ${hoveredDay.peakHour}` : ''}`
                : peakDay
                  ? `Peak ${peakDay.short}${peakDay.peakHour ? ` · ${peakDay.peakHour}` : ''}`
                  : ''}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-[78px]">
            {rhythm.map((item) => {
              const heightPct = Math.max(12, Math.round((item.commits / maxRhythm) * 100));
              const isPeak = peakDay && item.dayIndex === peakDay.dayIndex;
              const isHovered = hoveredDay?.dayIndex === item.dayIndex;
              return (
                <button
                  key={item.dayIndex}
                  type="button"
                  onMouseEnter={() => setHoveredDay(item)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onFocus={() => setHoveredDay(item)}
                  onBlur={() => setHoveredDay(null)}
                  aria-label={`${item.day}: ${item.commits} commits, peak hour ${item.peakHour}`}
                  className="flex flex-col items-center justify-end gap-2 h-full group outline-none"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-[4px] rounded-b-[2px] transition-all duration-150 ${
                        isHovered
                          ? 'bg-[var(--text-primary)]'
                          : isPeak
                            ? 'bg-[var(--accent-live)]'
                            : 'bg-[var(--border-active)] group-hover:bg-[var(--text-secondary)]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono text-[10.5px] transition-colors ${
                      isPeak || isHovered ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.short[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </SpotlightCard>

        {/* 4. Language Distribution */}
        <SpotlightCard className="md:col-span-5 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[172px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Languages
            </span>
            {activeLang && (
              <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular">
                {activeLang.name} · {activeLang.percentage.toFixed(1)}% · {activeLang.repoCount}{' '}
                {activeLang.repoCount === 1 ? 'repo' : 'repos'}
              </span>
            )}
          </div>

          <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-[3px] gap-[2px]">
            {languages.map((lang) => {
              const dimmed = hoveredLang !== null && hoveredLang.name !== lang.name;
              return (
                <Link
                  key={lang.name}
                  href={`/projects?lang=${encodeURIComponent(lang.name)}`}
                  onMouseEnter={() => setHoveredLang(lang)}
                  onMouseLeave={() => setHoveredLang(null)}
                  onFocus={() => setHoveredLang(lang)}
                  onBlur={() => setHoveredLang(null)}
                  aria-label={`Filter projects written in ${lang.name} (${lang.percentage.toFixed(1)}%)`}
                  style={{
                    width: `${lang.percentage}%`,
                    backgroundColor: lang.color,
                    opacity: dimmed ? 0.25 : 0.92,
                  }}
                  className="h-full transition-opacity duration-150"
                />
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
            {languages.map((lang) => {
              const active = hoveredLang?.name === lang.name;
              return (
                <button
                  key={lang.name}
                  type="button"
                  onMouseEnter={() => setHoveredLang(lang)}
                  onMouseLeave={() => setHoveredLang(null)}
                  className={`inline-flex items-center gap-1.5 text-[12px] transition-colors ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="h-[6px] w-[6px] rounded-full shrink-0"
                    style={{ backgroundColor: lang.color }}
                    aria-hidden="true"
                  />
                  <span>{lang.name}</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular">
                    {lang.percentage.toFixed(0)}%
                  </span>
                </button>
              );
            })}
          </div>
        </SpotlightCard>

        {/* 5. Engineering Totals (2x2 matrix) */}
        <SpotlightCard className="md:col-span-3 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[172px]">
          <span className="text-[12px] font-medium text-[var(--text-muted)]">
            Totals
          </span>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
            <TotalStat label="PRs merged" value={formatNumber(totals.prsMerged)} />
            <TotalStat label="Code reviews" value={formatNumber(totals.codeReviews)} />
            <TotalStat label="Issues closed" value={formatNumber(totals.issuesClosed)} />
            <TotalStat label="Stars earned" value={formatCompactNumber(totals.starsEarned)} />
          </dl>
        </SpotlightCard>

        {/* 6. Active Focus */}
        <SpotlightCard className="md:col-span-4 bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-h-[172px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Active focus
            </span>
            <Link
              href={activeRepo ? `/projects/${activeRepo.slug}` : '/projects'}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
            </Link>
          </div>

          {activeRepo ? (
            <>
              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-[7px] w-[7px] rounded-full shrink-0"
                    style={{ backgroundColor: activeRepo.languageColor }}
                    aria-hidden="true"
                  />
                  <span className="text-[15px] font-medium tracking-[-0.015em] text-[var(--text-primary)] truncate">
                    {activeRepo.fullName}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[12px] leading-[1.5] text-[var(--text-secondary)] truncate">
                  {latestCommit ? latestCommit.message : activeRepo.summary}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)] tabular">
                <span>{activeRepo.language}</span>
                <span suppressHydrationWarning>Updated {formatRelativeTime(activeRepo.updatedAt)}</span>
              </div>
            </>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--text-muted)]">
              No active public repository synced yet.
            </p>
          )}
        </SpotlightCard>
      </div>
    </section>
  );
}

function TotalStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dd className="font-mono text-[20px] font-medium leading-none tracking-[-0.02em] text-[var(--text-primary)] tabular">
        {value}
      </dd>
      <dt className="mt-1.5 text-[11px] text-[var(--text-muted)]">{label}</dt>
    </div>
  );
}
