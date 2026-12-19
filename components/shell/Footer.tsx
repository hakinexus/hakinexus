import Link from 'next/link';
import { Github, Instagram, Mail } from 'lucide-react';
import { BrandMark } from './BrandMark';

const FOOTER_LINKS = [
  { href: '/', label: 'Overview' },
  { href: '/projects', label: 'Projects' },
  { href: '/activity', label: 'Activity' },
  { href: '/stack', label: 'Stack' },
  { href: '/log', label: 'Log' },
];

export function Footer({
  email,
  instagramHandle,
  links,
}: {
  email: string;
  instagramHandle: string;
  links: { github: string; instagram: string; email: string };
}) {
  return (
    <footer className="mt-24 border-t border-[var(--border-subtle)] bg-[var(--bg-footer)]">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col gap-2">
            <Link href="/" className="group flex items-center gap-2 text-[var(--text-primary)] w-fit">
              <BrandMark className="w-[17px] h-[17px]" />
              <span className="text-[14px] font-semibold tracking-[-0.025em]">hakinexus</span>
            </Link>
            <a
              href={links.email}
              className="font-mono text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors w-fit"
            >
              {email}
            </a>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--text-secondary)]"
          >
            {FOOTER_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <a
              href={links.github}
              aria-label="GitHub profile"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <Github className="h-[15px] w-[15px]" strokeWidth={1.6} />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <a
              href={links.instagram}
              aria-label={`Instagram ${instagramHandle}`}
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <Instagram className="h-[15px] w-[15px]" strokeWidth={1.6} />
              <span className="hidden sm:inline">{instagramHandle}</span>
            </a>
            <a
              href={links.email}
              aria-label={`Email ${email}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <Mail className="h-[15px] w-[15px]" strokeWidth={1.6} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
