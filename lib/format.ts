import type { CommitTag } from '@/types';

const NUMBER_FORMAT = new Intl.NumberFormat('en-US');

export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return String(value);
}

export function formatRelativeTime(isoDate: string, nowIso?: string): string {
  const then = new Date(isoDate).getTime();
  const now = nowIso ? new Date(nowIso).getTime() : Date.now();
  if (Number.isNaN(then) || Number.isNaN(now)) return 'recently';

  const diffSec = Math.max(0, Math.round((now - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear}y ago`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatMonthDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function parseConventionalCommit(message: string): {
  tag: CommitTag;
  subject: string;
} {
  const firstLine = message.split('\n')[0].trim();
  const match = firstLine.match(
    /^(feat|fix|perf|refactor|docs|chore|test|style|build|ci)(\([^)]+\))?(!)?:\s*(.+)$/i
  );

  if (!match) {
    return { tag: 'chore', subject: firstLine };
  }

  const rawType = match[1].toLowerCase();
  const isBreaking = Boolean(match[3]);
  const subject = match[4].trim();

  if (isBreaking) return { tag: 'breaking', subject };

  switch (rawType) {
    case 'feat':
      return { tag: 'feat', subject };
    case 'fix':
      return { tag: 'fix', subject };
    case 'perf':
      return { tag: 'perf', subject };
    case 'refactor':
      return { tag: 'refactor', subject };
    case 'docs':
      return { tag: 'docs', subject };
    case 'test':
      return { tag: 'test', subject };
    default:
      return { tag: 'chore', subject };
  }
}

export function getTagColorClass(tag: CommitTag): string {
  switch (tag) {
    case 'feat':
      return 'text-[var(--tag-feat)]';
    case 'fix':
      return 'text-[var(--tag-fix)]';
    case 'perf':
    case 'refactor':
      return 'text-[var(--tag-perf)]';
    case 'breaking':
      return 'text-[var(--tag-del)]';
    default:
      return 'text-[var(--text-muted)]';
  }
}

export function isValidSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return url.startsWith('/');
  }
}
