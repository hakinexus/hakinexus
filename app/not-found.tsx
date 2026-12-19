import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 py-32 flex flex-col items-start">
      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
        404 · Not Found
      </span>
      <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.035em] text-[var(--text-primary)]">
        Archive entry missing
      </h1>
      <p className="mt-3 max-w-[46ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
        The requested route does not exist in this index. Return to the overview to browse live
        commits, repositories, and engineering notes.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] text-[var(--text-primary)] hover:border-[var(--border-active)] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span>Return to overview</span>
      </Link>
    </div>
  );
}
