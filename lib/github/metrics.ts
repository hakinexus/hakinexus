import type {
  CommitRecord,
  ContributionDay,
  ContributionTypeFilter,
  LanguageShare,
  MonthlyOutput,
  RepositoryRecord,
  RhythmDay,
  StackItem,
  StreakStats,
  TimeframeOption,
} from '@/types';
import { formatBytes } from '@/lib/format';

const DAY_NAMES = [
  { day: 'Sunday', short: 'Sun' },
  { day: 'Monday', short: 'Mon' },
  { day: 'Tuesday', short: 'Tue' },
  { day: 'Wednesday', short: 'Wed' },
  { day: 'Thursday', short: 'Thu' },
  { day: 'Friday', short: 'Fri' },
  { day: 'Saturday', short: 'Sat' },
];

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeLevel(count: number, maxCount = 14): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  const ratio = count / Math.max(1, maxCount);
  if (ratio <= 0.22) return 1;
  if (ratio <= 0.48) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export function getDayMetric(
  day: ContributionDay,
  typeFilter: ContributionTypeFilter,
  repoFilter: string | null
): number {
  if (repoFilter && repoFilter !== 'all') {
    const repoCount = day.repos[repoFilter] ?? 0;
    if (typeFilter === 'all' || typeFilter === 'commits') return repoCount;
    if (day.total === 0) return 0;
    const share = repoCount / Math.max(1, day.commits || day.total);
    return Math.round(getRawTypeCount(day, typeFilter) * share);
  }
  return getRawTypeCount(day, typeFilter);
}

function getRawTypeCount(day: ContributionDay, typeFilter: ContributionTypeFilter): number {
  switch (typeFilter) {
    case 'commits':
      return day.commits;
    case 'prs':
      return day.prs;
    case 'reviews':
      return day.reviews;
    case 'issues':
      return day.issues;
    default:
      return day.total;
  }
}

export function filterDaysByTimeframe(
  days: ContributionDay[],
  timeframe: TimeframeOption
): ContributionDay[] {
  if (days.length === 0) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  if (timeframe === 'all') return sorted;
  if (timeframe === '365d') {
    return sorted.slice(Math.max(0, sorted.length - 365));
  }
  return sorted.filter((d) => d.date.startsWith(`${timeframe}-`));
}

export function calculateStreaks(days: ContributionDay[]): StreakStats {
  if (days.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      activeDays: 0,
      totalDays: 0,
      activePercentage: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
    };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let activeDays = 0;
  let longestStreak = 0;
  let running = 0;
  let runStart: string | null = null;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;

  for (const day of sorted) {
    if (day.total > 0) {
      activeDays += 1;
      if (running === 0) runStart = day.date;
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      running = 0;
      runStart = null;
    }
  }

  // Current streak: walk backwards from most recent day (allow today to be 0 if yesterday active)
  let currentStreak = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].total === 0) {
    idx -= 1;
  }
  while (idx >= 0 && sorted[idx].total > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  const activePercentage = Math.round((activeDays / sorted.length) * 100);

  return {
    currentStreak,
    longestStreak,
    activeDays,
    totalDays: sorted.length,
    activePercentage,
    longestStreakStart: longestStart,
    longestStreakEnd: longestEnd,
  };
}

/**
 * Computes weekly coding rhythm and derives real peak UTC hour per weekday
 * strictly from actual commit timestamps when provided.
 */
export function computeWeeklyRhythm(
  days: ContributionDay[],
  commits: CommitRecord[] = []
): RhythmDay[] {
  const hourCounts: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const c of commits) {
    const dt = new Date(c.timestamp);
    if (Number.isNaN(dt.getTime())) continue;
    hourCounts[dt.getUTCDay()][dt.getUTCHours()] += 1;
  }

  const buckets = DAY_NAMES.map((meta, dayIndex) => {
    const hours = hourCounts[dayIndex];
    let bestHour = -1;
    let bestCount = 0;
    for (let h = 0; h < 24; h++) {
      if (hours[h] > bestCount) {
        bestCount = hours[h];
        bestHour = h;
      }
    }
    return {
      ...meta,
      dayIndex,
      commits: 0,
      peakHour: bestHour >= 0 ? `${String(bestHour).padStart(2, '0')}:00 UTC` : '',
    };
  });

  for (const day of days) {
    const [y, m, d] = day.date.split('-').map(Number);
    if (!y || !m || !d) continue;
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    buckets[dow].commits += day.commits || day.total;
  }

  return buckets;
}

export function computeMonthlyOutput(days: ContributionDay[]): MonthlyOutput[] {
  const map = new Map<string, MonthlyOutput>();

  for (const day of days) {
    const monthKey = day.date.slice(0, 7);
    const mNum = Number(day.date.slice(5, 7));
    const existing = map.get(monthKey) ?? {
      month: monthKey,
      label: MONTH_LABELS[(mNum - 1) % 12] ?? monthKey,
      commits: 0,
      prs: 0,
      reviews: 0,
      issues: 0,
      total: 0,
    };
    existing.commits += day.commits;
    existing.prs += day.prs;
    existing.reviews += day.reviews;
    existing.issues += day.issues;
    existing.total += day.total;
    map.set(monthKey, existing);
  }

  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
}

export function normalizeLanguageShares(
  entries: { name: string; color: string; bytes: number; repoCount: number }[]
): LanguageShare[] {
  const totalBytes = entries.reduce((acc, item) => acc + Math.max(0, item.bytes), 0);
  if (totalBytes === 0) return [];

  return [...entries]
    .sort((a, b) => b.bytes - a.bytes)
    .map((entry) => ({
      ...entry,
      percentage: Number(((entry.bytes / totalBytes) * 100).toFixed(1)),
    }));
}

/**
 * Aggregates language bytes and repo counts across any set of repositories
 * (public-only or public + private metadata).
 */
export function aggregateLanguageShares(repositories: RepositoryRecord[]): LanguageShare[] {
  const map = new Map<string, { name: string; color: string; bytes: number; repoCount: number }>();

  for (const repo of repositories) {
    const seen = new Set<string>();
    for (const lb of repo.languageBreakdown ?? []) {
      if (lb.bytes <= 0) continue;
      const existing = map.get(lb.name) ?? {
        name: lb.name,
        color: lb.color ?? '#71717a',
        bytes: 0,
        repoCount: 0,
      };
      existing.bytes += lb.bytes;
      if (!seen.has(lb.name)) {
        existing.repoCount += 1;
        seen.add(lb.name);
      }
      map.set(lb.name, existing);
    }
  }

  return normalizeLanguageShares(Array.from(map.values()));
}

export interface CalendarWeekColumn {
  weekIndex: number;
  monthLabel: string | null;
  days: (ContributionDay | null)[]; // length 7, index 0 = Sun, 6 = Sat
}

export function buildCalendarWeeks(days: ContributionDay[]): CalendarWeekColumn[] {
  if (days.length === 0) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  const first = sorted[0];
  const [fy, fm, fd] = first.date.split('-').map(Number);
  const firstDow = new Date(Date.UTC(fy, fm - 1, fd)).getUTCDay();

  const weeks: CalendarWeekColumn[] = [];
  let current: (ContributionDay | null)[] = Array(7).fill(null);
  let lastLabeledMonth = -1;

  for (let i = 0; i < firstDow; i++) {
    current[i] = null;
  }

  for (const day of sorted) {
    const [y, m, d] = day.date.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    current[dow] = day;

    if (dow === 6) {
      const monthLabel = pickMonthLabel(current, lastLabeledMonth);
      if (monthLabel.label !== null) lastLabeledMonth = monthLabel.monthIndex;
      weeks.push({ weekIndex: weeks.length, monthLabel: monthLabel.label, days: current });
      current = Array(7).fill(null);
    }
  }

  if (current.some(Boolean)) {
    const monthLabel = pickMonthLabel(current, lastLabeledMonth);
    weeks.push({ weekIndex: weeks.length, monthLabel: monthLabel.label, days: current });
  }

  return weeks;
}

function pickMonthLabel(
  week: (ContributionDay | null)[],
  lastLabeledMonth: number
): { label: string | null; monthIndex: number } {
  const firstDay = week.find((d) => d !== null);
  if (!firstDay) return { label: null, monthIndex: lastLabeledMonth };
  const monthIdx = Number(firstDay.date.slice(5, 7)) - 1;
  if (monthIdx !== lastLabeledMonth) {
    return { label: MONTH_LABELS[monthIdx], monthIndex: monthIdx };
  }
  return { label: null, monthIndex: lastLabeledMonth };
}

/**
 * Builds a 100% factual Stack Matrix directly from real GitHub repositories and language bytes.
 */
export function buildRealStackMatrix(
  repositories: RepositoryRecord[],
  languages: LanguageShare[],
  scope: 'public' | 'all' = 'public'
): StackItem[] {
  const items: StackItem[] = [];

  for (const lang of languages) {
    const matchingRepos = repositories.filter(
      (r) =>
        r.language === lang.name ||
        (r.languageBreakdown?.some((lb) => lb.name === lang.name) ?? false) ||
        r.stack.includes(lang.name)
    );
    const earliestYear = matchingRepos
      .map((r) => (r.createdAt ?? r.updatedAt).slice(0, 4))
      .filter((y) => /^\d{4}$/.test(y))
      .sort()[0];

    const scopeLabel = scope === 'all' ? 'tracked code' : 'public code';
    const note =
      scope === 'all'
        ? `${lang.percentage.toFixed(1)}% of ${scopeLabel} across ${lang.repoCount} ${lang.repoCount === 1 ? 'repository' : 'repositories'}.`
        : `${lang.percentage.toFixed(1)}% of ${scopeLabel} (${formatBytes(lang.bytes)}) across ${lang.repoCount} ${lang.repoCount === 1 ? 'repository' : 'repositories'}.`;

    items.push({
      name: lang.name,
      category: 'Languages',
      color: lang.color,
      bytes: lang.bytes,
      percentage: lang.percentage,
      note,
      since: earliestYear ?? '',
      repos: matchingRepos.map((r) => r.slug),
    });
  }

  // Group real GitHub topics
  const topicMap = new Map<string, RepositoryRecord[]>();
  for (const repo of repositories) {
    for (const topic of repo.topics) {
      const key = topic.trim();
      if (!key) continue;
      const list = topicMap.get(key) ?? [];
      list.push(repo);
      topicMap.set(key, list);
    }
  }

  for (const [topic, repos] of Array.from(topicMap.entries()).sort(
    (a, b) => b[1].length - a[1].length
  )) {
    const earliestYear = repos
      .map((r) => (r.createdAt ?? r.updatedAt).slice(0, 4))
      .filter((y) => /^\d{4}$/.test(y))
      .sort()[0];
    items.push({
      name: topic,
      category: 'Topics & Domains',
      note: `Tagged on ${repos.map((r) => r.name).join(', ')}.`,
      since: earliestYear ?? '',
      repos: repos.map((r) => r.slug),
    });
  }

  // Group non-language live deployment/tooling facts from real repo metadata
  const liveUrls = repositories.filter((r) => Boolean(r.liveUrl));
  if (liveUrls.length > 0) {
    const hosts = Array.from(
      new Set(
        liveUrls
          .map((r) => {
            try {
              const host = new URL(r.liveUrl!).hostname;
              if (host.endsWith('.vercel.app')) return 'Vercel';
              if (host.endsWith('.netlify.app')) return 'Netlify';
              if (host.endsWith('.github.io')) return 'GitHub Pages';
              if (host.endsWith('.pages.dev')) return 'Cloudflare Pages';
              return null;
            } catch {
              return null;
            }
          })
          .filter((h): h is NonNullable<typeof h> => h !== null)
      )
    );
    for (const host of hosts) {
      const hostRepos = liveUrls.filter((r) => {
        try {
          const h = new URL(r.liveUrl!).hostname;
          return (
            (host === 'Vercel' && h.endsWith('.vercel.app')) ||
            (host === 'Netlify' && h.endsWith('.netlify.app')) ||
            (host === 'GitHub Pages' && h.endsWith('.github.io')) ||
            (host === 'Cloudflare Pages' && h.endsWith('.pages.dev'))
          );
        } catch {
          return false;
        }
      });
      const earliestYear = hostRepos
        .map((r) => (r.createdAt ?? r.updatedAt).slice(0, 4))
        .filter((y) => /^\d{4}$/.test(y))
        .sort()[0];
      items.push({
        name: host,
        category: 'Frameworks & Tools',
        note: `Hosts live deployments for ${hostRepos.map((r) => r.name).join(', ')}.`,
        since: earliestYear ?? '',
        repos: hostRepos.map((r) => r.slug),
      });
    }
  }

  return items;
}
