'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, Check, Copy, Github, Instagram, Mail } from 'lucide-react';
import type { ProfileSummary } from '@/types';
import { formatRelativeTime } from '@/lib/format';

export function HeroSection({ profile }: { profile: ProfileSummary }) {
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState<{ time: string; zone: string } | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const timeFormatter = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const zoneFormatter = new Intl.DateTimeFormat(undefined, {
      timeZoneName: 'short',
    });

    const update = () => {
      const now = new Date();
      const tzPart = zoneFormatter
        .formatToParts(now)
        .find((part) => part.type === 'timeZoneName')?.value;
      setClock({
        time: timeFormatter.format(now),
        zone: tzPart ?? '',
      });
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <section
      aria-label="Identity lockup"
      className="hero-atmosphere relative overflow-x-clip"
    >
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10 sm:pt-18 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-stretch">
          {/* Left: Monumental wordmark & actions */}
          <motion.div
            initial={{ y: 8 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 flex flex-col justify-between items-start"
          >
            <div>
              {/* Quiet live push status capsule */}
              {profile.dataSource === 'github-live' && (
                <div className="mb-6 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11.5px] text-[var(--text-secondary)]">
                  <span
                    className="h-[6px] w-[6px] rounded-full bg-[var(--accent-live)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="tabular" suppressHydrationWarning>
                    Last pushed {formatRelativeTime(profile.lastPushAt)}
                  </span>
                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--text-primary)] font-medium truncate">{profile.lastPushRepo}</span>
                </div>
              )}

              {/* Monumental lowercase wordmark */}
              <h1 className="text-[clamp(3.3rem,8.4vw,6.25rem)] font-semibold leading-[0.94] tracking-[-0.048em] text-[var(--text-primary)] select-none text-balance">
                hakinexus
              </h1>

              {/* Factual value statement derived from live GitHub */}
              <p className="mt-6 max-w-[46ch] text-[16px] sm:text-[18px] leading-[1.6] tracking-[-0.01em] text-[var(--text-secondary)]">
                {profile.statement}
              </p>
            </div>

            {/* Action strip */}
            <div className="mt-9 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Link
                href="/projects"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 text-[13.5px] font-medium text-[var(--bg-canvas)] shadow-[var(--shadow-card)] hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <span>View Projects</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
              </Link>

              <Link
                href="/activity"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 text-[13.5px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] hover:border-[var(--border-active)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                Explore Activity
              </Link>

              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={`Copy email address ${profile.email}`}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-transparent px-1 sm:px-3.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-live)]" strokeWidth={2} />
                    <span className="font-mono text-[12px] text-[var(--text-primary)]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span className="font-mono text-[12px]">{profile.email}</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>

          {/* Right: Architectural profile card */}
          <motion.aside
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.4, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 rounded-[26px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-[var(--border-active)] transition-colors duration-200"
          >
            <div className="flex items-start gap-4">
              <div className="group relative h-16 w-16 rounded-2xl overflow-hidden border border-[var(--border-active)] bg-[var(--bg-elevated)] shadow-[var(--shadow-thumb)] shrink-0">
                {profile.avatarUrl && !imgError ? (
                  <Image
                    src={profile.avatarUrl}
                    alt={`${profile.displayName} portrait`}
                    fill
                    sizes="64px"
                    priority
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="object-cover grayscale contrast-[1.06] group-hover:grayscale-[15%] transition-all duration-300"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center font-mono text-[14px] text-[var(--text-muted)]">
                    hn
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                    {profile.displayName}
                  </span>
                  <span className="font-mono text-[12px] text-[var(--text-muted)]">
                    @{profile.handle}
                  </span>
                </div>
                {profile.bio && (
                  <p className="mt-2 text-[13.5px] leading-[1.58] text-[var(--text-secondary)]">
                    {profile.bio}
                  </p>
                )}
                {profile.joinedYear && (
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--text-muted)] tabular">
                    On GitHub since {profile.joinedYear}
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-4">
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                  Local time{clock?.zone ? ` · ${clock.zone}` : ''}
                </dt>
                <dd
                  suppressHydrationWarning
                  className="mt-1.5 font-mono text-[14px] font-medium text-[var(--text-primary)] tabular"
                >
                  {clock?.time ?? '--:--:--'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[var(--text-muted)]">Followers</dt>
                <dd className="mt-1.5 font-mono text-[14px] font-medium text-[var(--text-primary)] tabular">
                  {profile.followers}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[var(--text-muted)]">
                  {profile.privateRepos && profile.privateRepos > 0 ? 'Repos' : 'Public repos'}
                </dt>
                <dd className="mt-1.5 font-mono text-[14px] font-medium text-[var(--text-primary)] tabular">
                  {profile.privateRepos && profile.privateRepos > 0
                    ? `${profile.publicRepos} + ${profile.privateRepos}`
                    : profile.publicRepos}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <a
                href={profile.links.email}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--border-active)] transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.6} />
                <span>Send email</span>
              </a>

              <div className="flex items-center gap-1">
                <a
                  href={profile.links.github}
                  aria-label="GitHub profile"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap"
                >
                  <Github className="h-[15px] w-[15px]" strokeWidth={1.6} />
                  <span>GitHub</span>
                </a>
                <a
                  href={profile.links.instagram}
                  aria-label={`Instagram ${profile.instagramHandle}`}
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap"
                >
                  <Instagram className="h-[15px] w-[15px]" strokeWidth={1.6} />
                  <span>{profile.instagramHandle}</span>
                </a>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
