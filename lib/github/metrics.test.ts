import test from 'node:test';
import assert from 'node:assert/strict';
import type { ContributionDay } from '@/types';
import {
  buildCalendarWeeks,
  calculateStreaks,
  computeLevel,
  computeMonthlyOutput,
  computeWeeklyRhythm,
  filterDaysByTimeframe,
  getDayMetric,
  normalizeLanguageShares,
} from './metrics';
import { parseConventionalCommit } from '../format';

function makeDay(date: string, commits: number, prs = 0, reviews = 0, issues = 0): ContributionDay {
  const total = commits + prs + reviews + issues;
  return {
    date,
    commits,
    prs,
    reviews,
    issues,
    total,
    level: computeLevel(total, 12),
    repos: commits > 0 ? { kinetik: commits } : {},
    topRepo: commits > 0 ? 'kinetik' : null,
    previewMessage: commits > 0 ? 'feat: update ring' : null,
  };
}

test('calculateStreaks computes current, longest, and active percentage accurately', () => {
  const days = [
    makeDay('2026-12-10', 3),
    makeDay('2026-12-11', 2),
    makeDay('2026-12-12', 4),
    makeDay('2026-12-13', 0),
    makeDay('2026-12-14', 5),
    makeDay('2026-12-15', 1),
  ];
  const stats = calculateStreaks(days);
  assert.equal(stats.longestStreak, 3);
  assert.equal(stats.longestStreakStart, '2026-12-10');
  assert.equal(stats.longestStreakEnd, '2026-12-12');
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.activeDays, 5);
  assert.equal(stats.activePercentage, 83);
});

test('calculateStreaks tolerates a zero most-recent day when yesterday is active', () => {
  const days = [makeDay('2026-12-17', 2), makeDay('2026-12-18', 3), makeDay('2026-12-19', 0)];
  const stats = calculateStreaks(days);
  assert.equal(stats.currentStreak, 2);
});

test('filterDaysByTimeframe slices calendar years and trailing 365d', () => {
  const days = [makeDay('2024-05-01', 2), makeDay('2025-05-01', 4), makeDay('2026-05-01', 6)];
  assert.equal(filterDaysByTimeframe(days, '2025').length, 1);
  assert.equal(filterDaysByTimeframe(days, '2025')[0].date, '2025-05-01');
  assert.equal(filterDaysByTimeframe(days, 'all').length, 3);
});

test('getDayMetric filters by type and repository scope', () => {
  const day: ContributionDay = {
    date: '2026-12-19',
    commits: 6,
    prs: 2,
    reviews: 1,
    issues: 1,
    total: 10,
    level: 3,
    repos: { kinetik: 4, 'lattice-db': 2 },
    topRepo: 'kinetik',
    previewMessage: 'feat: test',
  };
  assert.equal(getDayMetric(day, 'all', null), 10);
  assert.equal(getDayMetric(day, 'prs', null), 2);
  assert.equal(getDayMetric(day, 'commits', 'kinetik'), 4);
  assert.equal(getDayMetric(day, 'commits', 'vaultd'), 0);
});

test('normalizeLanguageShares produces percentages summing near 100', () => {
  const shares = normalizeLanguageShares([
    { name: 'Rust', color: '#d08b6a', bytes: 250, repoCount: 1 },
    { name: 'TypeScript', color: '#5b8ec9', bytes: 750, repoCount: 2 },
  ]);
  assert.equal(shares[0].name, 'TypeScript');
  assert.equal(shares[0].percentage, 75);
  assert.equal(shares[1].percentage, 25);
});

test('computeWeeklyRhythm and computeMonthlyOutput bucket accurately', () => {
  const days = [
    makeDay('2026-12-14', 4, 1, 0, 0), // Monday
    makeDay('2026-12-15', 3, 0, 1, 0), // Tuesday
  ];
  const rhythm = computeWeeklyRhythm(days);
  assert.equal(rhythm.length, 7);
  assert.equal(rhythm[1].commits, 4);
  assert.equal(rhythm[2].commits, 3);

  const monthly = computeMonthlyOutput(days);
  assert.equal(monthly.length, 1);
  assert.equal(monthly[0].commits, 7);
  assert.equal(monthly[0].prs, 1);
  assert.equal(monthly[0].reviews, 1);
});

test('buildCalendarWeeks aligns week columns Sunday through Saturday', () => {
  const days = [
    makeDay('2026-12-13', 1), // Sunday
    makeDay('2026-12-14', 2),
    makeDay('2026-12-19', 3), // Saturday
  ];
  const weeks = buildCalendarWeeks(days);
  assert.equal(weeks.length, 1);
  assert.equal(weeks[0].days[0]?.date, '2026-12-13');
  assert.equal(weeks[0].days[6]?.date, '2026-12-19');
  assert.equal(weeks[0].monthLabel, 'Dec');
});

test('parseConventionalCommit classifies tags cleanly', () => {
  assert.deepEqual(parseConventionalCommit('feat(ring): align cursors'), {
    tag: 'feat',
    subject: 'align cursors',
  });
  assert.deepEqual(parseConventionalCommit('fix!: drop legacy header'), {
    tag: 'breaking',
    subject: 'drop legacy header',
  });
  assert.deepEqual(parseConventionalCommit('perf(scan): vectorize loop'), {
    tag: 'perf',
    subject: 'vectorize loop',
  });
});

test('computeWeeklyRhythm derives real peak hour from commit timestamps', () => {
  const days = [makeDay('2026-12-14', 2)]; // Monday
  const rhythm = computeWeeklyRhythm(days, [
    {
      sha: '1111111',
      shortSha: '1111111',
      repo: 'fokus',
      branch: 'main',
      message: 'feat: one',
      subject: 'one',
      tag: 'feat',
      date: '2026-12-14',
      timestamp: '2026-12-14T19:12:00.000Z',
      additions: 10,
      deletions: 2,
      files: [],
      url: 'https://github.com/hakinexus/fokus/commit/1111111',
    },
    {
      sha: '2222222',
      shortSha: '2222222',
      repo: 'fokus',
      branch: 'main',
      message: 'fix: two',
      subject: 'two',
      tag: 'fix',
      date: '2026-12-14',
      timestamp: '2026-12-14T19:45:00.000Z',
      additions: 5,
      deletions: 1,
      files: [],
      url: 'https://github.com/hakinexus/fokus/commit/2222222',
    },
  ]);
  assert.equal(rhythm[1].peakHour, '19:00 UTC');
  assert.equal(rhythm[0].peakHour, '');
});

