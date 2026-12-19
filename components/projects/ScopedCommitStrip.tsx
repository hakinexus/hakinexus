import type { ContributionDay } from '@/types';
import { computeLevel } from '@/lib/github/metrics';
import { formatMonthDay, formatNumber } from '@/lib/format';

const LEVEL_BG = [
  'var(--grid-0)',
  'var(--grid-1)',
  'var(--grid-2)',
  'var(--grid-3)',
  'var(--grid-4)',
];

export function ScopedCommitStrip({
  days,
  repoSlug,
}: {
  days: ContributionDay[];
  repoSlug: string;
}) {
  const recent = days.slice(-168); // Last 24 weeks
  const counts = recent.map((d) => d.repos[repoSlug] ?? 0);
  const total = counts.reduce((s, c) => s + c, 0);
  const maxVal = Math.max(1, ...counts);

  // Build 24 columns of 7 days
  const cols: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[][] = [];
  for (let c = 0; c < 24; c++) {
    const col: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = [];
    for (let r = 0; r < 7; r++) {
      const idx = c * 7 + r;
      const d = recent[idx];
      if (!d) continue;
      const count = d.repos[repoSlug] ?? 0;
      col.push({ date: d.date, count, level: computeLevel(count, maxVal) });
    }
    cols.push(col);
  }

  return (
    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Scoped Commit Strip · {repoSlug}
        </span>
        <span className="font-mono text-[12px] text-[var(--text-secondary)] tabular">
          {formatNumber(total)} commits (last 24 weeks)
        </span>
      </div>

      <div className="overflow-x-auto thin-scroll">
        <div className="flex gap-[3px] min-w-[440px]">
          {cols.map((col, ci) => (
            <div key={ci} className="flex-1 flex flex-col gap-[3px]">
              {col.map((cell) => (
                <div
                  key={cell.date}
                  title={`${formatMonthDay(cell.date)}: ${cell.count} commits`}
                  style={{
                    backgroundColor: LEVEL_BG[cell.level],
                    borderColor: cell.level === 0 ? 'var(--grid-0-border)' : 'transparent',
                  }}
                  className="aspect-square w-full rounded-[2px] border"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
