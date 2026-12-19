import { ImageResponse } from 'next/og';
import { getGitHubArchive } from '@/lib/github/client';
import { calculateStreaks, filterDaysByTimeframe } from '@/lib/github/metrics';
import { formatNumber } from '@/lib/format';

export const runtime = 'nodejs';
export const alt = 'hakinexus — engineering archive';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LEVEL_COLORS = ['#151519', '#0D3B2E', '#0F6B4F', '#14A073', '#4ADE9B'];

export default async function Image() {
  const archive = await getGitHubArchive();
  const yearDays = filterDaysByTimeframe(archive.days, '365d');
  const total = yearDays.reduce((s, d) => s + d.total, 0);
  const streaks = calculateStreaks(yearDays);

  // Sample last 28 columns x 7 rows for the minimalist OG preview matrix
  const recentDays = yearDays.slice(-196);
  const cols: number[][] = [];
  for (let c = 0; c < 28; c++) {
    const col: number[] = [];
    for (let r = 0; r < 7; r++) {
      const item = recentDays[c * 7 + r];
      col.push(item ? item.level : 0);
    }
    cols.push(col);
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#09090B',
          color: '#F4F4F5',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 36,
                height: 36,
                border: '1px solid rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                color: '#10B981',
              }}
            >
              H
            </div>
            <span style={{ fontSize: 24, letterSpacing: '-0.02em', color: '#A1A1AA' }}>
              engineering archive
            </span>
          </div>
          <span style={{ fontSize: 18, color: '#10B981' }}>
            {formatNumber(total)} contributions · {streaks.currentStreak}d streak
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 108, fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 0.95 }}>
            hakinexus
          </div>
          <div style={{ fontSize: 26, color: '#A1A1AA', maxWidth: 760 }}>
            Systems, interfaces, and engineering work—documented commit by commit.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          {cols.map((col, ci) => (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {col.map((lvl, ri) => (
                <div
                  key={ri}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 4,
                    backgroundColor: LEVEL_COLORS[lvl] ?? '#151519',
                    border: lvl === 0 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
