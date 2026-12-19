'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { LanguageShare, RepositoryRecord, StackItem } from '@/types';
import { formatBytes } from '@/lib/format';

const CATEGORIES: StackItem['category'][] = [
  'Languages',
  'Frameworks & Tools',
  'Topics & Domains',
];

export function StackMatrixClient({
  stack,
  languages,
  repositories,
  caseStudySlugs,
}: {
  stack: StackItem[];
  languages: LanguageShare[];
  repositories: RepositoryRecord[];
  caseStudySlugs: string[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const studySet = new Set(caseStudySlugs);

  const activeItem = stack.find((item) => item.name === selected) ?? null;
  const matchedRepos = activeItem
    ? repositories.filter((r) => activeItem.repos.includes(r.slug))
    : [];

  return (
    <div className="space-y-12">
      {/* Live language byte share breakdown */}
      <section
        aria-label="Language byte proportions"
        className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-5 sm:p-7"
      >
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-[12px] font-medium text-[var(--text-muted)]">
            Aggregated language byte ratios
          </h2>
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular">
            {repositories.length} public repositories
          </span>
        </div>

        <div className="flex h-2.5 w-full overflow-hidden rounded-full gap-[2px]">
          {languages.map((lang) => (
            <button
              key={lang.name}
              type="button"
              onClick={() => setSelected(selected === lang.name ? null : lang.name)}
              aria-label={`Highlight projects using ${lang.name}`}
              style={{
                width: `${lang.percentage}%`,
                backgroundColor: lang.color,
                opacity: selected && selected !== lang.name ? 0.28 : 0.92,
              }}
              className="h-full transition-opacity duration-150 cursor-pointer"
            />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
          {languages.map((lang) => (
            <button
              key={lang.name}
              type="button"
              onClick={() => setSelected(selected === lang.name ? null : lang.name)}
              className={`text-left rounded-xl p-2.5 -m-2 transition-colors cursor-pointer ${
                selected === lang.name ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-hover-subtle)]'
              }`}
            >
              <div className="flex items-center gap-2 text-[13px] text-[var(--text-primary)]">
                <span
                  className="h-[6px] w-[6px] rounded-full shrink-0"
                  style={{ backgroundColor: lang.color }}
                />
                <span className="truncate">{lang.name}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular">
                {lang.percentage.toFixed(1)}% · {formatBytes(lang.bytes)}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Active filter banner showing matched repositories */}
      {activeItem && (
        <section
          aria-live="polite"
          className="rounded-[22px] border border-[var(--border-active)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11.5px] font-medium text-[var(--accent-live)]">
                Selected
              </span>
              <h3 className="mt-0.5 text-[18px] font-medium text-[var(--text-primary)]">
                {activeItem.name} — {matchedRepos.length}{' '}
                {matchedRepos.length === 1 ? 'repository' : 'repositories'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="self-start sm:self-auto font-mono text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Clear selection
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchedRepos.map((repo) => {
              const hasStudy = studySet.has(repo.slug);
              return (
                <Link
                  key={repo.slug}
                  href={hasStudy ? `/projects/${repo.slug}` : '/projects'}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 hover:border-[var(--border-active)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[12.5px] text-[var(--text-primary)] truncate">
                      {repo.name}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)] truncate">
                      {repo.language} · {repo.stars} stars
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Categorized Tabular Matrix */}
      <div className="space-y-10">
        {CATEGORIES.map((category) => {
          const items = stack.filter((s) => s.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--text-primary)] pb-3 border-b border-[var(--border-subtle)]">
                {category}
              </h2>
              <div className="divide-y divide-[var(--border-subtle)]">
                {items.map((item) => {
                  const isSelected = selected === item.name;
                  const dimmed = selected !== null && !isSelected;
                  return (
                    <button
                      key={`${category}-${item.name}`}
                      type="button"
                      onClick={() => setSelected(isSelected ? null : item.name)}
                      className={`w-full text-left py-4 px-3 -mx-3 rounded-xl grid grid-cols-1 md:grid-cols-[200px_1fr_96px_120px] gap-2 md:gap-6 items-baseline transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--bg-elevated)]'
                          : dimmed
                            ? 'opacity-45 hover:opacity-80'
                            : 'hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[var(--text-primary)]">
                        {item.color && (
                          <span
                            className="h-[7px] w-[7px] rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="text-[13.5px] leading-[1.55] text-[var(--text-secondary)]">
                        {item.note}
                      </span>
                      <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular md:text-right">
                        {item.since ? `Since ${item.since}` : ''}
                      </span>
                      <span className="font-mono text-[11.5px] text-[var(--text-secondary)] tabular md:text-right">
                        {item.repos.length} {item.repos.length === 1 ? 'repo' : 'repos'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
