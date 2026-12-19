'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Box, ChevronDown, Grid2x2 } from 'lucide-react';
import type {
  ContributionDay,
  ContributionTypeFilter,
  RepositoryRecord,
  TimeframeOption,
} from '@/types';
import {
  buildCalendarWeeks,
  computeLevel,
  filterDaysByTimeframe,
  getDayMetric,
} from '@/lib/github/metrics';
import { formatMonthDay, formatNumber } from '@/lib/format';
import { useApp } from '@/components/shell/AppProvider';
import { DayInspectorDrawer } from './DayInspectorDrawer';

const TYPE_FILTERS: { id: ContributionTypeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'commits', label: 'Commits' },
  { id: 'prs', label: 'PRs' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'issues', label: 'Issues' },
];

const LEVEL_BG = [
  'var(--grid-0)',
  'var(--grid-1)',
  'var(--grid-2)',
  'var(--grid-3)',
  'var(--grid-4)',
];

const LEVEL_SIDE_A = [
  'var(--grid-0-side-a)',
  'var(--grid-1-side-a)',
  'var(--grid-2-side-a)',
  'var(--grid-3-side-a)',
  'var(--grid-4-side-a)',
];

const LEVEL_SIDE_B = [
  'var(--grid-0-side-b)',
  'var(--grid-1-side-b)',
  'var(--grid-2-side-b)',
  'var(--grid-3-side-b)',
  'var(--grid-4-side-b)',
];

interface TooltipState {
  day: ContributionDay;
  count: number;
  x: number;
  y: number;
}

export function ContributionNexus({
  days,
  repositories,
  availableYears,
}: {
  days: ContributionDay[];
  repositories: RepositoryRecord[];
  availableYears?: string[];
}) {
  const { perspective, setPerspective, timeframe, setTimeframe } = useApp();
  const [typeFilter, setTypeFilter] = useState<ContributionTypeFilter>('all');
  const [repoFilter, setRepoFilter] = useState<string>('all');
  const [hoveredCell, setHoveredCell] = useState<{ weekIdx: number; rowIdx: number } | null>(null);
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const timeframes = useMemo<{ id: TimeframeOption; label: string }[]>(() => {
    const years =
      availableYears && availableYears.length > 0
        ? availableYears
        : Array.from(new Set(days.map((d) => d.date.slice(0, 4)))).sort((a, b) =>
            b.localeCompare(a)
          );
    return [
      { id: '365d', label: 'Last 365d' },
      ...years.map((y) => ({ id: y, label: y })),
      { id: 'all', label: 'All Time' },
    ];
  }, [availableYears, days]);

  const visibleDays = useMemo(
    () => filterDaysByTimeframe(days, timeframe),
    [days, timeframe]
  );

  // For 3D elevation diorama on 'all', show trailing 52 weeks so the architectural scale model stays sculpted and crisp
  const elevationDays = useMemo(
    () => (timeframe === 'all' ? visibleDays.slice(-364) : visibleDays),
    [timeframe, visibleDays]
  );

  const metrics = useMemo(() => {
    let total = 0;
    let maxVal = 0;
    const byDate = new Map<string, number>();

    for (const day of visibleDays) {
      const value = getDayMetric(day, typeFilter, repoFilter === 'all' ? null : repoFilter);
      total += value;
      if (value > maxVal) maxVal = value;
      byDate.set(day.date, value);
    }

    return { total, maxVal: Math.max(1, maxVal), byDate };
  }, [visibleDays, typeFilter, repoFilter]);

  const weeks = useMemo(() => buildCalendarWeeks(visibleDays), [visibleDays]);
  const elevationWeeks = useMemo(() => buildCalendarWeeks(elevationDays), [elevationDays]);

  const flatDateList = useMemo(() => visibleDays.map((d) => d.date), [visibleDays]);
  const selectedIndex = selectedDate ? flatDateList.indexOf(selectedDate) : -1;

  const updateTooltip = useCallback(
    (day: ContributionDay, count: number, clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const rawX = clientX - rect.left;
      const rawY = clientY - rect.top;
      const clampedX = Math.max(120, Math.min(rect.width - 120, rawX));
      setTooltip({ day, count, x: clampedX, y: rawY });
    },
    []
  );

  const handleNavigateDrawerDay = useCallback(
    (direction: -1 | 1) => {
      if (selectedIndex === -1) return;
      const nextIdx = selectedIndex + direction;
      if (nextIdx >= 0 && nextIdx < flatDateList.length) {
        const nextDate = flatDateList[nextIdx];
        setSelectedDate(nextDate);
        setFocusedDate(nextDate);
      }
    },
    [flatDateList, selectedIndex]
  );

  // Full keyboard traversal across the 53x7 matrix
  const handleGridKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (flatDateList.length === 0) return;

      const currentDate = focusedDate ?? flatDateList[flatDateList.length - 1];
      const idx = flatDateList.indexOf(currentDate);
      if (idx === -1) return;

      let nextIdx = idx;
      if (e.key === 'ArrowLeft') {
        nextIdx = Math.max(0, idx - 7);
      } else if (e.key === 'ArrowRight') {
        nextIdx = Math.min(flatDateList.length - 1, idx + 7);
      } else if (e.key === 'ArrowUp') {
        nextIdx = Math.max(0, idx - 1);
      } else if (e.key === 'ArrowDown') {
        nextIdx = Math.min(flatDateList.length - 1, idx + 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedDate(currentDate);
        return;
      } else {
        return;
      }

      e.preventDefault();
      const targetDate = flatDateList[nextIdx];
      setFocusedDate(targetDate);
      const dayObj = visibleDays[nextIdx];
      if (dayObj) {
        const count = metrics.byDate.get(targetDate) ?? 0;
        const btn = containerRef.current?.querySelector<HTMLButtonElement>(
          `[data-date="${targetDate}"]`
        );
        btn?.focus();
        if (btn) {
          const rect = btn.getBoundingClientRect();
          updateTooltip(dayObj, count, rect.left + rect.width / 2, rect.top);
        }
      }
    },
    [flatDateList, focusedDate, metrics.byDate, updateTooltip, visibleDays]
  );

  const resetHoverState = useCallback(() => {
    setTooltip(null);
    setHoveredCell(null);
  }, []);

  const periodLabel =
    timeframe === '365d'
      ? 'in the last year'
      : timeframe === 'all'
        ? (() => {
            const first = days[0]?.date.slice(0, 4);
            const last = days[days.length - 1]?.date.slice(0, 4);
            return first && last && first !== last
              ? `across ${first}–${last}`
              : 'all time';
          })()
        : `in ${timeframe}`;

  const typeNoun =
    typeFilter === 'all'
      ? 'contributions'
      : typeFilter === 'prs'
        ? 'pull requests'
        : typeFilter;

  return (
    <section
      id="contribution-nexus"
      aria-label="Contribution Nexus"
      className="mx-auto max-w-[1180px] px-4 sm:px-6 pb-24 sm:pb-32 scroll-mt-20"
    >
      {/* Section Heading & Total */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
            Contribution Nexus
          </h2>
          <p className="mt-1.5 font-mono text-[13px] text-[var(--text-secondary)] tabular">
            <span className="text-[var(--text-primary)] font-medium">
              {formatNumber(metrics.total)}
            </span>{' '}
            {typeNoun} {periodLabel}
            {repoFilter !== 'all' ? ` · ${repoFilter}` : ''}
          </p>
        </div>

        {/* Perspective Switcher: 2D Flat <-> 3D Elevation */}
        <div
          role="group"
          aria-label="Grid perspective"
          className="inline-flex items-center self-start md:self-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-switch-track)] p-1"
        >
          {(
            [
              { id: '2d', label: '2D Flat', icon: Grid2x2 },
              { id: '3d', label: '3D Elevation', icon: Box },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = perspective === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  resetHoverState();
                  setPerspective(id);
                }}
                aria-pressed={active}
                className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nexus-mode"
                    transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.75 }}
                    className="absolute inset-0 rounded-full bg-[var(--bg-header-pill)] border border-[var(--border-subtle)] shadow-[var(--shadow-thumb)]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Surface Enclosure */}
      <div
        ref={containerRef}
        className="relative rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden"
      >
        {/* Clean Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3">
          {/* Timeframe Tabs */}
          <div
            role="tablist"
            aria-label="Contribution timeframe"
            className="flex items-center gap-1 overflow-x-auto thin-scroll pb-0.5 lg:pb-0"
          >
            {timeframes.map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    resetHoverState();
                    setTimeframe(tf.id);
                  }}
                  className={`relative px-2.5 py-1.5 rounded text-[12px] font-mono whitespace-nowrap shrink-0 transition-colors tabular ${
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nexus-timeframe"
                      transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.75 }}
                      className="absolute inset-0 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                    />
                  )}
                  <span className="relative z-10">{tf.label}</span>
                </button>
              );
            })}
          </div>

          {/* Type Filter + Repo Scope Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-0.5 overflow-x-auto thin-scroll">
              {TYPE_FILTERS.map((item) => {
                const active = typeFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      resetHoverState();
                      setTypeFilter(item.id);
                    }}
                    aria-pressed={active}
                    className={`px-2 py-1 text-[12px] rounded whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'text-[var(--text-primary)] bg-[var(--bg-elevated)] font-medium'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block h-4 w-[1px] bg-[var(--border-subtle)]" />

            <div className="relative">
              <label htmlFor="repo-scope" className="sr-only">
                Filter contribution calendar by repository
              </label>
              <select
                id="repo-scope"
                value={repoFilter}
                onChange={(e) => {
                  resetHoverState();
                  setRepoFilter(e.target.value);
                }}
                className="appearance-none rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-2.5 pr-7 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)] outline-none transition-colors cursor-pointer"
              >
                <option value="all">All repositories</option>
                {repositories.map((repo) => (
                  <option key={repo.slug} value={repo.slug}>
                    {repo.slug}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
            </div>
          </div>
        </div>

        {/* Matrix Canvas */}
        <div
          className="px-4 sm:px-6 py-6 sm:py-8 overflow-x-auto thin-scroll"
          onMouseLeave={() => {
            setHoveredCell(null);
            setTooltip(null);
          }}
          onKeyDown={handleGridKeyDown}
        >
          {perspective === '2d' ? (
            <div className="min-w-[740px]" data-testid="nexus-2d-matrix">
              {/* Month labels row */}
              <div className="flex pl-8 mb-2">
                {weeks.map((week) => (
                  <div
                    key={week.weekIndex}
                    className="flex-1 min-w-[11px] font-mono text-[10px] text-[var(--text-muted)] whitespace-nowrap"
                  >
                    {week.monthLabel ?? ''}
                  </div>
                ))}
              </div>

              <div className="flex items-stretch gap-2">
                {/* Weekday labels */}
                <div className="grid grid-rows-7 gap-[3px] w-6 shrink-0 font-mono text-[10px] text-[var(--text-muted)] items-center">
                  <span aria-hidden="true" />
                  <span>Mon</span>
                  <span aria-hidden="true" />
                  <span>Wed</span>
                  <span aria-hidden="true" />
                  <span>Fri</span>
                  <span aria-hidden="true" />
                </div>

                {/* 53x7 Columns */}
                <div
                  role="grid"
                  aria-label={`Contribution calendar showing ${visibleDays.length} days`}
                  className="flex-1 flex gap-[3px]"
                >
                  {weeks.map((week) => {
                    const isWeekActive = hoveredCell?.weekIdx === week.weekIndex;
                    const weekFade =
                      hoveredCell !== null && !isWeekActive ? 'opacity-45' : 'opacity-100';

                    return (
                      <motion.div
                        key={week.weekIndex}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{
                          duration: 0.28,
                          delay: Math.min(0.42, week.weekIndex * 0.006),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`flex-1 flex flex-col gap-[3px] transition-opacity duration-150 ${weekFade}`}
                      >
                        {week.days.map((day, rowIdx) => {
                          if (!day) {
                            return <div key={`pad-${rowIdx}`} className="aspect-square w-full" />;
                          }
                          const count = metrics.byDate.get(day.date) ?? 0;
                          const level =
                            typeFilter === 'all' && repoFilter === 'all'
                              ? day.level
                              : computeLevel(count, metrics.maxVal);
                          const isCrosshair =
                            isWeekActive || hoveredCell?.rowIdx === rowIdx;
                          const isExact =
                            isWeekActive && hoveredCell?.rowIdx === rowIdx;
                          const isSelected = selectedDate === day.date;

                          return (
                            <button
                              key={day.date}
                              type="button"
                              data-date={day.date}
                              aria-label={`${formatMonthDay(day.date)}: ${count} ${typeNoun}`}
                              onClick={() => {
                                setFocusedDate(day.date);
                                setSelectedDate(day.date);
                              }}
                              onMouseEnter={(e) => {
                                setHoveredCell({ weekIdx: week.weekIndex, rowIdx });
                                updateTooltip(day, count, e.clientX, e.clientY);
                              }}
                              onMouseMove={(e) => {
                                updateTooltip(day, count, e.clientX, e.clientY);
                              }}
                              onFocus={(e) => {
                                setHoveredCell({ weekIdx: week.weekIndex, rowIdx });
                                setFocusedDate(day.date);
                                const r = e.currentTarget.getBoundingClientRect();
                                updateTooltip(day, count, r.left + r.width / 2, r.top);
                              }}
                              style={{
                                backgroundColor: LEVEL_BG[level],
                                borderColor:
                                  isExact || isSelected
                                    ? 'var(--text-primary)'
                                    : isCrosshair
                                      ? 'var(--border-active)'
                                      : level === 0
                                        ? 'var(--grid-0-border)'
                                        : 'transparent',
                              }}
                              className={`aspect-square w-full rounded-[2.5px] border transition-transform duration-150 outline-none ${
                                isExact ? 'scale-[1.14] z-10' : ''
                              }`}
                            />
                          );
                        })}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* 3D Elevation Isometric Architectural Diorama */
            <div
              data-testid="nexus-3d-matrix"
              className="nexus-3d-stage min-w-[740px] h-[360px] sm:h-[400px] flex items-center justify-center overflow-hidden select-none"
            >
              <div className="nexus-3d-plane flex gap-[3px] p-5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-plane-3d)]">
                {elevationWeeks.map((week) => (
                  <div key={week.weekIndex} className="flex flex-col gap-[3px]">
                    {week.days.map((day, rowIdx) => {
                      if (!day) {
                        return <div key={`pad3d-${rowIdx}`} className="w-[12px] h-[12px]" />;
                      }
                      const count = metrics.byDate.get(day.date) ?? 0;
                      const level =
                        typeFilter === 'all' && repoFilter === 'all'
                          ? day.level
                          : computeLevel(count, metrics.maxVal);
                      const barHeight =
                        count === 0
                          ? 2
                          : Math.round(10 + (count / metrics.maxVal) * 66);
                      const isHovered =
                        hoveredCell?.weekIdx === week.weekIndex && hoveredCell?.rowIdx === rowIdx;

                      return (
                        <button
                          key={day.date}
                          type="button"
                          data-date={day.date}
                          aria-label={`${formatMonthDay(day.date)}: ${count} ${typeNoun}`}
                          onClick={() => {
                            setFocusedDate(day.date);
                            setSelectedDate(day.date);
                          }}
                          onMouseEnter={(e) => {
                            setHoveredCell({ weekIdx: week.weekIndex, rowIdx });
                            updateTooltip(day, count, e.clientX, e.clientY);
                          }}
                          onMouseMove={(e) => {
                            updateTooltip(day, count, e.clientX, e.clientY);
                          }}
                          className="nexus-3d-column w-[12px] h-[12px] outline-none cursor-pointer"
                          style={
                            {
                              '--bar-h': `${isHovered ? barHeight + 8 : barHeight}px`,
                            } as React.CSSProperties
                          }
                        >
                          <span
                            className="face-top"
                            style={{
                              backgroundColor: isHovered ? 'var(--text-primary)' : LEVEL_BG[level],
                            }}
                          />
                          <span
                            className="face-front"
                            style={{ backgroundColor: LEVEL_SIDE_A[level] }}
                          />
                          <span
                            className="face-right"
                            style={{ backgroundColor: LEVEL_SIDE_B[level] }}
                          />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Precision Floating Tooltip */}
        {tooltip && (
          <div
            role="tooltip"
            style={{
              left: `${tooltip.x}px`,
              top: `${Math.max(58, tooltip.y - 14)}px`,
            }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full rounded-xl border border-[var(--border-active)] bg-[var(--bg-popover)] backdrop-blur-xl px-3.5 py-2.5 min-w-[216px] max-w-[288px] shadow-[var(--shadow-popover)]"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-medium text-[var(--text-primary)]">
                {formatMonthDay(tooltip.day.date)}
              </span>
              <span className="font-mono text-[11px] text-[var(--accent-live)] tabular">
                {tooltip.count}
              </span>
            </div>
            <p className="mt-1 font-mono text-[10.5px] text-[var(--text-secondary)] tabular">
              {tooltip.day.commits} commits · {tooltip.day.prs} PRs · {tooltip.day.reviews} reviews
            </p>
            {tooltip.day.topRepo && (
              <p className="mt-1 text-[11px] text-[var(--text-muted)] truncate">
                {tooltip.day.topRepo}
                {tooltip.day.previewMessage ? ` — ${tooltip.day.previewMessage}` : ''}
              </p>
            )}
          </div>
        )}

        {/* Quiet Footer Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 sm:px-5 py-3">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            <span className="sm:hidden">Swipe to scroll · Tap any day to inspect</span>
            <span className="hidden sm:inline">
              {perspective === '3d'
                ? 'Elevation proportional to daily output · Click any pillar to inspect'
                : '← ↑ ↓ → to navigate · Enter to inspect'}
            </span>
          </span>

          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
            <span>Less</span>
            <div className="flex items-center gap-[3px]" aria-hidden="true">
              {LEVEL_BG.map((color, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: color,
                    borderColor: idx === 0 ? 'var(--grid-0-border)' : 'transparent',
                  }}
                  className="h-[10px] w-[10px] rounded-[2px] border"
                />
              ))}
            </div>
            <span>More</span>
          </div>
        </div>
      </div>

      <DayInspectorDrawer
        selectedDate={selectedDate}
        initialDay={selectedIndex >= 0 ? visibleDays[selectedIndex] : null}
        repoFilter={repoFilter}
        onClose={() => setSelectedDate(null)}
        onNavigateDay={handleNavigateDrawerDay}
        canGoPrev={selectedIndex > 0}
        canGoNext={selectedIndex >= 0 && selectedIndex < flatDateList.length - 1}
      />
    </section>
  );
}
