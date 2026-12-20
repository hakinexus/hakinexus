import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getGitHubArchive } from '@/lib/github/client';
import {
  calculateStreaks,
  computeMonthlyOutput,
  computeWeeklyRhythm,
  filterDaysByTimeframe,
} from '@/lib/github/metrics';
import { HeroSection } from '@/components/home/HeroSection';
import { TelemetryBento } from '@/components/telemetry/TelemetryBento';
import { ContributionNexus } from '@/components/grid/ContributionNexus';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { CommitLedger } from '@/components/commits/CommitLedger';

export const revalidate = 300;

export default async function HomePage() {
  const archive = await getGitHubArchive();
  const trailingDays = filterDaysByTimeframe(archive.days, '365d');
  const trailingTotal = trailingDays.reduce((sum, d) => sum + d.total, 0);
  const streaks = calculateStreaks(trailingDays);
  const monthlyOutput = computeMonthlyOutput(trailingDays);
  const rhythm = computeWeeklyRhythm(trailingDays, archive.commits);

  const publicRepos = archive.repositories.filter((r) => !r.isPrivate);
  const privateCount = archive.repositories.filter((r) => r.isPrivate).length;
  const pinnedRepos = publicRepos.filter((r) => r.pinned).slice(0, 4);
  const displayRepos =
    pinnedRepos.length > 0 ? pinnedRepos : archive.repositories.slice(0, 4);
  const activeRepo = publicRepos[0] ?? null;

  return (
    <div>
      <HeroSection profile={archive.profile} />

      <TelemetryBento
        trailingTotal={trailingTotal}
        monthlyOutput={monthlyOutput}
        streaks={streaks}
        rhythm={rhythm}
        languages={archive.languages}
        totals={archive.totals}
        activeRepo={activeRepo}
        latestCommit={archive.commits[0] ?? null}
      />

      <ContributionNexus
        days={archive.days}
        repositories={publicRepos}
        availableYears={archive.availableYears}
      />

      {/* Section 4 — Selected Projects */}
      <section
        aria-label="Selected projects"
        className="mx-auto max-w-[1180px] px-4 sm:px-6 pb-24 sm:pb-32"
      >
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
              Selected Projects
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
              {privateCount > 0
                ? 'Live public and metadata-only private repositories synced from GitHub.'
                : 'Live public repositories ordered by pinned priority and recent push activity.'}
            </p>
          </div>
          <Link
            href="/projects"
            className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
          >
            <span>All repositories ({archive.repositories.length})</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayRepos.map((repo) => (
            <ProjectCard key={repo.slug} repo={repo} />
          ))}
        </div>

        <div className="mt-6 sm:hidden">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span>All repositories ({archive.repositories.length})</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      {/* Section 5 — Live Commit Stream */}
      <section
        aria-label="Live commit stream"
        className="mx-auto max-w-[1180px] px-4 sm:px-6 pb-8"
      >
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
              Commit Stream
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
              Real git commits synced from GitHub. Click any row to load changed files.
            </p>
          </div>
          <Link
            href="/activity"
            className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Full explorer</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        <CommitLedger
          commits={archive.commits}
          repositories={publicRepos.map((r) => r.slug)}
          initialCount={10}
        />
      </section>
    </div>
  );
}
