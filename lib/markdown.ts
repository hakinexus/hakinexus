export interface ReadmeHeading {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

const UNSAFE_PROTOCOL_RE = /^\s*(javascript|vbscript|data):/i;
const ABSOLUTE_URL_RE = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;

export function slugifyHeading(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function createHeadingSlugger() {
  const counts = new Map<string, number>();
  return (text: string): string => {
    const base = slugifyHeading(text) || 'section';
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen}`;
  };
}

/**
 * Extracts ATX headings (levels 1–3) outside fenced code blocks to build
 * a synchronized Table of Contents for rendered READMEs.
 */
export function extractReadmeHeadings(markdown: string): ReadmeHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: ReadmeHeading[] = [];
  const nextSlug = createHeadingSlugger();
  let inFence = false;
  let fenceChar = '';

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const char = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = char;
      } else if (char === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      continue;
    }
    if (inFence) continue;

    const match = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const level = match[1].length as 1 | 2 | 3;
    const cleanText = match[2]
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[`*~]/g, '')
      .replace(/(^|\s)__+([^_]+)__+(?=\s|$)/g, '$1$2')
      .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1$2')
      .trim();

    if (!cleanText) continue;
    headings.push({
      id: nextSlug(cleanText),
      text: cleanText,
      level,
    });
  }

  return headings;
}

function normalizeRelativePath(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/^\/+/, '').replace(/^\.\//, '');
  const parts: string[] = [];
  for (const seg of cleaned.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      parts.pop();
    } else {
      parts.push(seg);
    }
  }
  return parts.join('/');
}

export function resolveGitHubAssetUrl(
  rawSrc: string | undefined,
  repoFullName: string,
  branch: string
): string {
  if (!rawSrc) return '';
  const trimmed = rawSrc.trim();
  if (!trimmed || UNSAFE_PROTOCOL_RE.test(trimmed)) return '';
  if (ABSOLUTE_URL_RE.test(trimmed)) {
    const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
    try {
      const url = new URL(normalized);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        // Convert github.com/.../blob/... links to raw.githubusercontent.com
        if (url.hostname === 'github.com') {
          const match = url.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
          if (match) {
            return `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${match[3]}`;
          }
        }
        return url.toString();
      }
      return '';
    } catch {
      return '';
    }
  }

  const [pathPart, queryOrHash] = trimmed.split(/([?#].*)/, 2);
  const resolved = normalizeRelativePath(pathPart);
  if (!resolved) return '';
  return `https://raw.githubusercontent.com/${repoFullName}/${encodeURIComponent(branch)}/${resolved}${queryOrHash ?? ''}`;
}

export function resolveGitHubLinkUrl(
  rawHref: string | undefined,
  repoFullName: string,
  branch: string
): string {
  if (!rawHref) return '';
  const trimmed = rawHref.trim();
  if (!trimmed || UNSAFE_PROTOCOL_RE.test(trimmed)) return '';
  if (trimmed.startsWith('#')) return trimmed;
  if (/^mailto:/i.test(trimmed)) return trimmed;
  if (ABSOLUTE_URL_RE.test(trimmed)) {
    const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
    try {
      const url = new URL(normalized);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : '';
    } catch {
      return '';
    }
  }

  const [pathPart, queryOrHash] = trimmed.split(/([?#].*)/, 2);
  const resolved = normalizeRelativePath(pathPart);
  if (!resolved) return '';
  return `https://github.com/${repoFullName}/blob/${encodeURIComponent(branch)}/${resolved}${queryOrHash ?? ''}`;
}

export function isBadgeImageUrl(src: string, alt: string): boolean {
  const lower = `${src} ${alt}`.toLowerCase();
  return (
    lower.includes('shields.io') ||
    lower.includes('badgen.net') ||
    lower.includes('badge') ||
    lower.includes('vercel.com/button') ||
    lower.includes('actions/workflows')
  );
}

/**
 * Safely unwraps harmless GitHub README layout HTML tags (such as
 * <details>/<summary>, <div align="...">, <p>, <sub>/<sup>, <img> badges,
 * <a href="...">, <br/>, and HTML comments) outside fenced code blocks and
 * inline code spans so Markdown renders cleanly without enabling raw HTML
 * injection (`rehype-raw`). All converted URLs still pass through ReactMarkdown
 * link/image protocol validation.
 */
export function preprocessReadmeMarkdown(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const out: string[] = [];
  let inFence = false;
  let fenceChar = '';
  let inComment = false;

  const extractAttr = (attrs: string, name: string): string => {
    const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
    const m = attrs.match(re);
    return (m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim();
  };

  const cleanNonCodeSegment = (segment: string): string => {
    let text = segment;

    // Strip single-line HTML comments
    text = text.replace(/<!--[\s\S]*?-->/g, '');

    // Convert <img ...> tags (e.g. Shields.io badges) to Markdown images
    text = text.replace(/<img\b([^>]*)\/?\s*>/gi, (_, attrs: string) => {
      const src = extractAttr(attrs, 'src');
      if (!src || UNSAFE_PROTOCOL_RE.test(src)) return '';
      const alt = extractAttr(attrs, 'alt').replace(/[[\]]/g, '');
      return `![${alt}](${src}) `;
    });

    // Convert <a href="...">label</a> to Markdown links
    text = text.replace(
      /<a\b([^>]*)>([\s\S]*?)<\/a>/gi,
      (_, attrs: string, inner: string) => {
        const href = extractAttr(attrs, 'href');
        const label = inner.replace(/<[^>]+>/g, '').trim();
        if (!href || !label || UNSAFE_PROTOCOL_RE.test(href)) {
          return label;
        }
        return `[${label}](${href})`;
      }
    );

    // Convert <summary>...</summary> to bold label
    text = text.replace(
      /<summary\b[^>]*>([\s\S]*?)<\/summary>/gi,
      (_, inner: string) => {
        const trimmed = inner.replace(/<[^>]+>/g, '').trim();
        return trimmed ? `\n\n**${trimmed}**\n\n` : '\n\n';
      }
    );

    // Strip standalone opening/closing <summary> if split across lines
    text = text.replace(/<\/?summary\b[^>]*>/gi, '\n\n');

    // Strip pure layout wrappers while preserving separation
    text = text.replace(/<\/?(?:details|div|center|picture)\b[^>]*>/gi, '\n\n');
    text = text.replace(/<\/?p\b[^>]*>/gi, '\n\n');
    text = text.replace(/<\/?(?:sub|sup)\b[^>]*>/gi, '');
    text = text.replace(/<source\b[^>]*\/?>/gi, '');
    text = text.replace(/<br\s*\/?>/gi, '\n');

    return text;
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const char = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = char;
      } else if (char === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    // Track multi-line HTML comments outside code fences
    let working = line;
    if (inComment) {
      const endIdx = working.indexOf('-->');
      if (endIdx === -1) {
        continue;
      }
      working = working.slice(endIdx + 3);
      inComment = false;
    }
    const startComment = working.indexOf('<!--');
    if (startComment !== -1 && working.indexOf('-->', startComment + 4) === -1) {
      working = working.slice(0, startComment);
      inComment = true;
    }

    // Split line preserving inline code spans (`...`, ``...``)
    const parts = working.split(/(`+[^`]*`+)/g);
    const cleaned = parts
      .map((part) => (part.startsWith('`') && part.endsWith('`') ? part : cleanNonCodeSegment(part)))
      .join('');

    out.push(cleaned);
  }

  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

