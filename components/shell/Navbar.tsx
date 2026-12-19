'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  FolderGit2,
  Github,
  Home,
  Instagram,
  Layers,
  Mail,
  Moon,
  ScrollText,
  Sun,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useApp } from './AppProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/projects', label: 'Projects', icon: FolderGit2 },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/stack', label: 'Stack', icon: Layers },
  { href: '/log', label: 'Log', icon: ScrollText },
];

const SILK_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

interface NavbarProps {
  email: string;
  instagramHandle: string;
  links: {
    github: string;
    instagram: string;
    email: string;
  };
}

function ThemePillSwitch({
  theme,
  onToggle,
}: {
  theme: 'dark' | 'light';
  onToggle: () => void;
}) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative flex h-9 w-[66px] items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-switch-track)] p-[3px] transition-colors duration-300 shrink-0 cursor-pointer hover:border-[var(--border-active)]"
    >
      {/* Background guide icons */}
      <span className="pointer-events-none relative z-10 flex flex-1 items-center justify-center">
        <Sun
          className={`h-[13.5px] w-[13.5px] transition-colors duration-300 ${
            !isDark ? 'text-[#d97706]' : 'text-[var(--text-muted)]'
          }`}
          strokeWidth={1.9}
        />
      </span>
      <span className="pointer-events-none relative z-10 flex flex-1 items-center justify-center">
        <Moon
          className={`h-[13px] w-[13px] transition-colors duration-300 ${
            isDark ? 'text-[var(--accent-live)]' : 'text-[var(--text-muted)]'
          }`}
          strokeWidth={1.9}
        />
      </span>

      {/* Spring-sliding tactile knob */}
      <motion.span
        aria-hidden="true"
        animate={{ x: isDark ? 30 : 0 }}
        transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.72 }}
        className="absolute left-[3px] top-[3px] h-[28px] w-[28px] rounded-full bg-[var(--bg-switch-thumb)] shadow-[var(--shadow-thumb)]"
      />
    </button>
  );
}

function MenuMorphButton({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={open}
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-header)] bg-[var(--bg-header-pill)] text-[var(--text-primary)] shadow-[var(--shadow-thumb)] hover:border-[var(--border-active)] active:scale-[0.94] transition-all duration-200 shrink-0 cursor-pointer"
    >
      <motion.span
        aria-hidden="true"
        animate={{ rotate: open ? 90 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.7 }}
        className="relative block h-4 w-[18px]"
      >
        <motion.span
          animate={{
            y: open ? 7 : 2,
            rotate: open ? 45 : 0,
            width: open ? 16 : 18,
            x: open ? 1 : 0,
          }}
          transition={{ duration: 0.28, ease: SILK_EASE }}
          className="absolute left-0 top-0 h-[1.75px] rounded-full bg-current origin-center"
        />
        <motion.span
          animate={{
            opacity: open ? 0 : 1,
            scaleX: open ? 0.2 : 1,
          }}
          transition={{ duration: 0.18, ease: SILK_EASE }}
          className="absolute left-0 top-[7px] h-[1.75px] w-[18px] rounded-full bg-current origin-center"
        />
        <motion.span
          animate={{
            y: open ? 7 : 12,
            rotate: open ? -45 : 0,
            width: open ? 16 : 18,
            x: open ? 1 : 0,
          }}
          transition={{ duration: 0.28, ease: SILK_EASE }}
          className="absolute left-0 top-0 h-[1.75px] rounded-full bg-current origin-center"
        />
      </motion.span>
    </button>
  );
}

export function Navbar({ email, instagramHandle, links }: NavbarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpenForPath, setMobileOpenForPath] = useState<string | null>(null);
  const [connectOpenForPath, setConnectOpenForPath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const connectRef = useRef<HTMLDivElement>(null);

  const mobileOpen = mobileOpenForPath === pathname;
  const connectOpen = connectOpenForPath === pathname;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 10);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!connectOpen && !mobileOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setConnectOpenForPath(null);
        setMobileOpenForPath(null);
      }
    }

    function onPointerDown(e: MouseEvent) {
      if (connectOpen && connectRef.current && !connectRef.current.contains(e.target as Node)) {
        setConnectOpenForPath(null);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [connectOpen, mobileOpen]);

  // Prevent background page scroll while mobile expanding sheet is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  const socialItems = [
    { href: links.github, label: 'GitHub', sub: 'Code & commits', icon: Github },
    { href: links.instagram, label: 'Instagram', sub: instagramHandle, icon: Instagram },
  ];

  return (
    <>
      {/* Dimmed blur backdrop scrim behind the expanding mobile header card */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
            onClick={() => setMobileOpenForPath(null)}
            className="fixed inset-0 z-30 md:hidden bg-[var(--overlay-scrim)] backdrop-blur-[6px]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Subtle top-edge gradient mask so scrolling content sits clearly underneath the floating header */}
      <div
        aria-hidden="true"
        className={`header-scrim pointer-events-none fixed top-0 inset-x-0 z-30 h-[92px] transition-opacity duration-300 ${
          scrolled ? 'opacity-100' : 'opacity-65'
        }`}
      />

      {/* Single unified floating capsule header — clearly elevated above the page surface */}
      <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-5 pt-2.5 sm:pt-3.5 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto max-w-[1180px] rounded-[28px] md:rounded-[26px] border transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            mobileOpen
              ? 'bg-[var(--bg-popover)] border-[var(--border-active)] shadow-[var(--shadow-popover)]'
              : scrolled || connectOpen
                ? 'bg-[var(--bg-header-scrolled)] backdrop-blur-2xl backdrop-saturate-150 border-[var(--border-active)] shadow-[var(--shadow-header-scrolled)]'
                : 'bg-[var(--bg-header)] backdrop-blur-2xl backdrop-saturate-150 border-[var(--border-header)] shadow-[var(--shadow-header)]'
          }`}
        >
          {/* Fixed top control row */}
          <div className="h-[56px] sm:h-[60px] px-4 sm:px-5 flex items-center justify-between gap-4 sm:gap-8">
            {/* Zone 1: Brand mark & wordmark */}
            <Link
              href="/"
              onClick={() => {
                setMobileOpenForPath(null);
                setConnectOpenForPath(null);
              }}
              className="group flex items-center gap-2.5 text-[var(--text-primary)] whitespace-nowrap shrink-0 pl-0.5"
              aria-label="hakinexus home"
            >
              <BrandMark className="w-[19px] h-[19px]" />
              <span className="text-[15.5px] font-semibold tracking-[-0.032em]">hakinexus</span>
            </Link>

            {/* Zone 2: Desktop centered nav rail with raised machined active pill */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-switch-track)] p-1"
            >
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative px-3.5 py-1.5 text-[12.5px] rounded-full whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      active
                        ? 'text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active-surface"
                        transition={{ type: 'spring', stiffness: 460, damping: 36, mass: 0.72 }}
                        className="absolute inset-0 rounded-full bg-[var(--bg-header-pill)] border border-[var(--border-subtle)] shadow-[var(--shadow-thumb)]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Zone 3: Tactile Sun/Moon sliding switch + Connect (desktop) / Morph menu (mobile) */}
            <div className="flex items-center gap-2.5 shrink-0">
              <ThemePillSwitch theme={theme} onToggle={toggleTheme} />

              {/* Desktop Connect expanding card */}
              <div ref={connectRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() =>
                    setConnectOpenForPath((prev) => (prev === pathname ? null : pathname))
                  }
                  aria-expanded={connectOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4.5 text-[12.5px] font-medium text-[var(--bg-canvas)] shadow-[var(--shadow-thumb)] hover:opacity-90 active:scale-[0.97] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Connect</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      connectOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2}
                  />
                </button>

                <AnimatePresence>
                  {connectOpen && (
                    <motion.div
                      role="menu"
                      aria-label="Connect options"
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.2, ease: SILK_EASE }}
                      className="absolute right-0 top-[calc(100%+16px)] w-[308px] origin-top-right rounded-[24px] border border-[var(--border-active)] bg-[var(--bg-popover)] p-2.5 shadow-[var(--shadow-popover)]"
                    >
                      {/* Direct Email */}
                      <div className="rounded-[18px] bg-[var(--bg-nav-active)] border border-[var(--border-subtle)] p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
                            Direct email
                          </span>
                          <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                            {copied ? 'Copied' : 'One click'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyEmail}
                          className="group w-full flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left hover:border-[var(--border-active)] transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-[12px] text-[var(--text-primary)] truncate">
                            {email}
                          </span>
                          {copied ? (
                            <Check className="h-3.5 w-3.5 text-[var(--accent-live)] shrink-0" strokeWidth={2} />
                          ) : (
                            <Copy
                              className="h-3.5 w-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0"
                              strokeWidth={1.6}
                            />
                          )}
                        </button>

                        <a
                          href={links.email}
                          onClick={() => setConnectOpenForPath(null)}
                          className="mt-2.5 flex h-9.5 w-full items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] text-[12.5px] font-medium text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
                        >
                          <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Write an email</span>
                        </a>
                      </div>

                      {/* ONLY GitHub & Instagram */}
                      <div className="mt-2 flex flex-col gap-1">
                        {socialItems.map(({ href, label, sub, icon: Icon }) => (
                          <a
                            key={label}
                            href={href}
                            role="menuitem"
                            rel="noopener noreferrer"
                            onClick={() => setConnectOpenForPath(null)}
                            className="group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-nav-active)] transition-colors"
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shrink-0">
                                <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                              </span>
                              <span className="min-w-0">
                                <span className="block font-medium text-[var(--text-primary)] leading-tight">
                                  {label}
                                </span>
                                <span className="block font-mono text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                                  {sub}
                                </span>
                              </span>
                            </span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                              strokeWidth={1.6}
                            />
                          </a>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile morphing hamburger ↔ X circle button */}
              <div className="md:hidden">
                <MenuMorphButton
                  open={mobileOpen}
                  onClick={() =>
                    setMobileOpenForPath((prev) => (prev === pathname ? null : pathname))
                  }
                />
              </div>
            </div>
          </div>

          {/* Mobile expanding drawer INSIDE the EXACT same rounded floating card (video morph!) */}
          <div
            className={`md:hidden grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
              mobileOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
            aria-hidden={!mobileOpen}
          >
            <div className="overflow-hidden">
              <div className="mx-4 border-t border-[var(--border-subtle)]" />

              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1 px-3 pt-3 pb-2"
              >
                {NAV_ITEMS.map((item, idx) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpenForPath(null)}
                      style={{
                        transitionDelay: mobileOpen ? `${50 + idx * 32}ms` : '0ms',
                      }}
                      className={`group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 transition-[transform,opacity,background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                        mobileOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                      } ${
                        active
                          ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--text-primary)] font-medium'
                          : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-3.5 min-w-0">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                            active
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                          }`}
                          strokeWidth={active ? 1.9 : 1.6}
                        />
                        <span className="text-[15.5px] tracking-[-0.015em]">{item.label}</span>
                      </span>

                      {active && (
                        <span
                          aria-hidden="true"
                          className="h-[7px] w-[7px] rounded-full bg-[var(--accent-live)] shrink-0 mr-1"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* Contact & Social (ONLY GitHub + Instagram @h.hijaz1 + email) */}
              <div
                style={{
                  transitionDelay: mobileOpen ? '210ms' : '0ms',
                }}
                className={`px-3 pt-2 pb-3.5 space-y-2 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  mobileOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                }`}
              >
                <div className="mx-1 border-t border-[var(--border-subtle)] pt-3 flex items-center gap-2">
                  <button
                    type="button"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={handleCopyEmail}
                    className="flex-1 min-w-0 flex h-11 items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <span className="font-mono text-[12px] text-[var(--text-primary)] truncate">
                      {copied ? 'Email copied' : email}
                    </span>
                    {copied ? (
                      <Check className="h-4 w-4 text-[var(--accent-live)] shrink-0" strokeWidth={2} />
                    ) : (
                      <Copy className="h-4 w-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.6} />
                    )}
                  </button>
                  <a
                    href={links.email}
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileOpenForPath(null)}
                    aria-label={`Send email to ${email}`}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--text-primary)] text-[var(--bg-canvas)] shrink-0 active:scale-[0.95] transition-transform"
                  >
                    <Mail className="h-4 w-4" strokeWidth={1.8} />
                  </a>
                </div>

                <div className="mx-1 grid grid-cols-2 gap-2">
                  {socialItems.map(({ href, label, sub, icon: Icon }) => (
                    <a
                      key={label}
                      href={href}
                      tabIndex={mobileOpen ? 0 : -1}
                      rel="noopener noreferrer"
                      onClick={() => setMobileOpenForPath(null)}
                      className="flex h-11 items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-active)] active:scale-[0.98] transition-all"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-4 w-4 text-[var(--text-primary)] shrink-0" strokeWidth={1.7} />
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {label === 'Instagram' ? sub : label}
                        </span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.6} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
