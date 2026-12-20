'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Hash,
  ListTree,
} from 'lucide-react';
import {
  createHeadingSlugger,
  extractReadmeHeadings,
  isBadgeImageUrl,
  preprocessReadmeMarkdown,
  resolveGitHubAssetUrl,
  resolveGitHubLinkUrl,
} from '@/lib/markdown';

interface HastNode {
  type?: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function getHastText(node: HastNode): string {
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  if (node.type === 'element' && node.tagName === 'img') {
    return typeof node.properties?.alt === 'string' ? node.properties.alt : '';
  }
  if (Array.isArray(node.children)) {
    return node.children.map(getHastText).join('');
  }
  return '';
}

/**
 * Single-pass rehype plugin that assigns deterministic, deduplicated `id`
 * attributes to h1–h3 elements inside the hast tree itself. Running once per
 * Markdown parse avoids mutable render-time counters that diverge between SSR
 * and React StrictMode double-renders.
 */
function rehypeReadmeHeadingIds() {
  return (tree: HastNode) => {
    const nextSlug = createHeadingSlugger();
    const visit = (node: HastNode) => {
      if (
        node.type === 'element' &&
        (node.tagName === 'h1' || node.tagName === 'h2' || node.tagName === 'h3')
      ) {
        const text = getHastText(node).trim();
        if (text) {
          node.properties = {
            ...(node.properties ?? {}),
            id: nextSlug(text),
          };
        }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child);
      }
    };
    visit(tree);
  };
}

interface ReadmeViewerProps {
  markdown: string;
  repoFullName: string;
  repoUrl: string;
  defaultBranch?: string;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return getNodeText((node as { props: { children?: React.ReactNode } }).props.children);
  }
  return '';
}

function CodeBlock({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

  const langMatch = className?.match(/language-([a-z0-9_+-]+)/i);
  const language = langMatch ? langMatch[1] : '';

  async function handleCopy() {
    const raw = preRef.current?.textContent ?? getNodeText(children);
    try {
      await navigator.clipboard.writeText(raw.replace(/\n$/, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-code)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-muted)]">
          {language || 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[var(--accent-live)]" strokeWidth={2} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.6} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        ref={preRef}
        className="overflow-x-auto thin-scroll px-4 py-4 font-mono text-[12.5px] leading-[1.68] text-[var(--text-primary)]"
      >
        {children}
      </pre>
    </div>
  );
}

const REMARK_PLUGINS = [remarkGfm];
const REHYPE_PLUGINS = [
  rehypeReadmeHeadingIds,
  [rehypeHighlight, { detect: true, ignoreMissing: true }] as [
    typeof rehypeHighlight,
    { detect: boolean; ignoreMissing: boolean },
  ],
];

export function ReadmeViewer({
  markdown,
  repoFullName,
  repoUrl,
  defaultBranch = 'main',
}: ReadmeViewerProps) {
  const [activeId, setActiveId] = useState<string>('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const processedMarkdown = useMemo(() => preprocessReadmeMarkdown(markdown), [markdown]);
  const headings = useMemo(() => extractReadmeHeadings(processedMarkdown), [processedMarkdown]);
  const hasToc = headings.length >= 2;
  const headingIdsKey = useMemo(() => headings.map((h) => h.id).join('|'), [headings]);

  useEffect(() => {
    if (!hasToc || typeof IntersectionObserver === 'undefined') return;
    const ids = headingIdsKey.split('|').filter(Boolean);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [hasToc, headingIdsKey]);

  return (
    <section
      aria-label="Repository README"
      className="my-10 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden"
    >
      {/* Top chrome header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
        <div className="flex items-center gap-2.5 font-mono text-[12px] text-[var(--text-primary)]">
          <span className="font-medium">README.md</span>
          <span className="text-[var(--text-muted)]" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-muted)] text-[11px]">{defaultBranch}</span>
        </div>
        <a
          href={`${repoUrl}#readme`}
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <span>Open on GitHub</span>
          <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
        </a>
      </div>

      {/* Collapsible mobile Table of Contents */}
      {hasToc && (
        <div className="lg:hidden border-b border-[var(--border-subtle)] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setMobileTocOpen((prev) => !prev)}
            aria-expanded={mobileTocOpen}
            className="flex w-full items-center justify-between gap-2 py-1 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ListTree className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.6} />
              <span>Contents ({headings.length})</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-200 ${
                mobileTocOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.6}
            />
          </button>
          {mobileTocOpen && (
            <nav aria-label="README table of contents" className="mt-2 pb-2 space-y-1">
              {headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  onClick={() => setMobileTocOpen(false)}
                  className={`block rounded-lg py-1.5 text-[12.5px] transition-colors ${
                    h.level === 1
                      ? 'pl-2 font-medium'
                      : h.level === 2
                        ? 'pl-4'
                        : 'pl-7 text-[12px]'
                  } ${
                    activeId === h.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-live)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {h.text}
                </a>
              ))}
            </nav>
          )}
        </div>
      )}

      {/* Content + sticky desktop TOC */}
      <div
        className={`grid grid-cols-1 gap-8 p-5 sm:p-7 ${
          hasToc ? 'lg:grid-cols-[minmax(0,1fr)_210px]' : ''
        }`}
      >
        <div className="readme-markdown min-w-0">
          <ReactMarkdown
            remarkPlugins={REMARK_PLUGINS}
            rehypePlugins={REHYPE_PLUGINS}
            components={{
              h1: ({ id, children }) => {
                const text = getNodeText(children);
                return (
                  <h1 id={id} className="group">
                    {id && (
                      <a href={`#${id}`} className="readme-anchor" aria-label={`Jump to ${text}`}>
                        <Hash className="h-4 w-4" strokeWidth={1.7} />
                      </a>
                    )}
                    {children}
                  </h1>
                );
              },
              h2: ({ id, children }) => {
                const text = getNodeText(children);
                return (
                  <h2 id={id} className="group">
                    {id && (
                      <a href={`#${id}`} className="readme-anchor" aria-label={`Jump to ${text}`}>
                        <Hash className="h-3.5 w-3.5" strokeWidth={1.7} />
                      </a>
                    )}
                    {children}
                  </h2>
                );
              },
              h3: ({ id, children }) => {
                const text = getNodeText(children);
                return (
                  <h3 id={id} className="group">
                    {id && (
                      <a href={`#${id}`} className="readme-anchor" aria-label={`Jump to ${text}`}>
                        <Hash className="h-3 w-3" strokeWidth={1.7} />
                      </a>
                    )}
                    {children}
                  </h3>
                );
              },
              a: ({ href, children }) => {
                const resolved = resolveGitHubLinkUrl(href, repoFullName, defaultBranch);
                if (!resolved) {
                  return <span>{children}</span>;
                }
                const isExternal = !resolved.startsWith('#');
                return (
                  <a
                    href={resolved}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                  >
                    {children}
                  </a>
                );
              },
              img: ({ src, alt }) => {
                const resolved = resolveGitHubAssetUrl(
                  typeof src === 'string' ? src : undefined,
                  repoFullName,
                  defaultBranch
                );
                if (!resolved) return null;
                const altText = alt ?? '';
                const badge = isBadgeImageUrl(resolved, altText);
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolved}
                    alt={altText}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className={
                      badge
                        ? 'inline-block h-5 w-auto align-middle mr-1.5 my-1 rounded-[4px]'
                        : 'my-4 max-w-full h-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                    }
                  />
                );
              },
              pre: ({ children }) => {
                let codeClassName = '';
                if (
                  children &&
                  typeof children === 'object' &&
                  'props' in children &&
                  typeof (children as { props?: { className?: unknown } }).props?.className ===
                    'string'
                ) {
                  codeClassName = (children as { props: { className: string } }).props.className;
                }
                return <CodeBlock className={codeClassName}>{children}</CodeBlock>;
              },
              code: ({ className, children }) => {
                const isBlock = Boolean(className?.includes('hljs') || className?.includes('language-'));
                if (isBlock) {
                  return <code className={className}>{children}</code>;
                }
                return <code className="readme-inline-code">{children}</code>;
              },
              table: ({ children }) => (
                <div className="my-5 overflow-x-auto thin-scroll rounded-2xl border border-[var(--border-subtle)]">
                  <table>{children}</table>
                </div>
              ),
              input: ({ type, checked }) => {
                if (type === 'checkbox') {
                  return (
                    <input
                      type="checkbox"
                      checked={Boolean(checked)}
                      readOnly
                      className="mr-2 align-middle accent-[var(--accent-live)]"
                    />
                  );
                }
                return null;
              },
            }}
          >
            {processedMarkdown}
          </ReactMarkdown>
        </div>

        {hasToc && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)] mb-3">
                <ListTree className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>On this page</span>
              </div>
              <nav
                aria-label="README table of contents"
                className="border-l border-[var(--border-subtle)] space-y-1 max-h-[60vh] overflow-y-auto thin-scroll"
              >
                {headings.map((h) => {
                  const isActive = activeId === h.id;
                  return (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={`block -ml-px border-l py-1 text-[12px] leading-[1.4] transition-colors ${
                        h.level === 1
                          ? 'pl-3 font-medium'
                          : h.level === 2
                            ? 'pl-3'
                            : 'pl-5 text-[11.5px]'
                      } ${
                        isActive
                          ? 'border-[var(--accent-live)] text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:border-[var(--border-active)]'
                      }`}
                    >
                      {h.text}
                    </a>
                  );
                })}
              </nav>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
