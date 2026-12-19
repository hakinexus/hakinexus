'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CodeBlock({
  filename,
  language,
  content,
}: {
  filename: string;
  language: string;
  content: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="my-6 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 h-9">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
          <span className="text-[var(--text-secondary)]">{filename}</span>
          <span aria-hidden="true">·</span>
          <span>{language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy code from ${filename}`}
          className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--accent-live)]" strokeWidth={1.5} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto thin-scroll p-4 font-mono text-[12.5px] leading-[1.68] text-[var(--text-primary)]">
        <code>{content}</code>
      </pre>
    </div>
  );
}
