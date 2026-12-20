import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractReadmeHeadings,
  isBadgeImageUrl,
  preprocessReadmeMarkdown,
  resolveGitHubAssetUrl,
  resolveGitHubLinkUrl,
  slugifyHeading,
} from './markdown';
import { aggregateLanguageShares } from './github/metrics';
import type { RepositoryRecord } from '@/types';

test('slugifyHeading and extractReadmeHeadings skip fenced blocks and deduplicate IDs', () => {
  const md = [
    '# Fokus',
    '```bash',
    '# not a heading',
    '```',
    '## Setup',
    '### Local Dev',
    '## Setup',
  ].join('\n');

  assert.equal(slugifyHeading('Hello, [World](https://example.com)!'), 'hello-world');
  const headings = extractReadmeHeadings(md);
  assert.deepEqual(headings, [
    { id: 'fokus', text: 'Fokus', level: 1 },
    { id: 'setup', text: 'Setup', level: 2 },
    { id: 'local-dev', text: 'Local Dev', level: 3 },
    { id: 'setup-1', text: 'Setup', level: 2 },
  ]);
});

test('resolveGitHubAssetUrl resolves relative paths and rejects unsafe protocols', () => {
  assert.equal(
    resolveGitHubAssetUrl('./assets/hero.png', 'hakinexus/fokus', 'main'),
    'https://raw.githubusercontent.com/hakinexus/fokus/main/assets/hero.png'
  );
  assert.equal(
    resolveGitHubAssetUrl(
      'https://github.com/hakinexus/fokus/blob/main/docs/shot.png',
      'hakinexus/fokus',
      'main'
    ),
    'https://raw.githubusercontent.com/hakinexus/fokus/main/docs/shot.png'
  );
  assert.equal(resolveGitHubAssetUrl('javascript:alert(1)', 'hakinexus/fokus', 'main'), '');
  assert.equal(resolveGitHubAssetUrl('data:image/svg+xml,<svg/>', 'hakinexus/fokus', 'main'), '');
});

test('resolveGitHubLinkUrl handles anchors, relative docs, and blocks unsafe URLs', () => {
  assert.equal(resolveGitHubLinkUrl('#install', 'hakinexus/fokus', 'main'), '#install');
  assert.equal(
    resolveGitHubLinkUrl('./docs/guide.md', 'hakinexus/fokus', 'main'),
    'https://github.com/hakinexus/fokus/blob/main/docs/guide.md'
  );
  assert.equal(resolveGitHubLinkUrl('javascript:void(0)', 'hakinexus/fokus', 'main'), '');
  assert.equal(isBadgeImageUrl('https://img.shields.io/badge/build-passing-green', 'build'), true);
});

test('aggregateLanguageShares merges public and private repo breakdowns accurately', () => {
  const repos: RepositoryRecord[] = [
    {
      slug: 'pub',
      name: 'pub',
      fullName: 'hakinexus/pub',
      summary: 'Public repo',
      language: 'TypeScript',
      languageColor: '#3178c6',
      languageBreakdown: [{ name: 'TypeScript', color: '#3178c6', bytes: 700, percentage: 100 }],
      stars: 1,
      forks: 0,
      commits: 5,
      openIssues: 0,
      pinned: false,
      archived: false,
      updatedAt: '2026-12-01T00:00:00Z',
      url: 'https://github.com/hakinexus/pub',
      topics: [],
      stack: ['TypeScript'],
      license: 'MIT',
      status: 'active',
    },
    {
      slug: 'priv',
      name: 'priv',
      fullName: 'priv',
      summary: 'Private repo',
      language: 'Kotlin',
      languageColor: '#A97BFF',
      languageBreakdown: [{ name: 'Kotlin', color: '#A97BFF', bytes: 300, percentage: 100 }],
      stars: 0,
      forks: 0,
      commits: 0,
      openIssues: 0,
      pinned: false,
      archived: false,
      isPrivate: true,
      updatedAt: '2026-11-01T00:00:00Z',
      url: '',
      topics: [],
      stack: ['Kotlin'],
      license: '',
      status: 'active',
    },
  ];

  const shares = aggregateLanguageShares(repos);
  assert.equal(shares.length, 2);
  assert.equal(shares[0].name, 'TypeScript');
  assert.equal(shares[0].percentage, 70);
  assert.equal(shares[1].name, 'Kotlin');
  assert.equal(shares[1].percentage, 30);
});

test('preprocessReadmeMarkdown unwraps layout tags and comments while preserving code', () => {
  const raw = [
    '<!-- top comment -->',
    '<div align="center">',
    '# Ashno',
    '<p><img alt="Version" src="https://img.shields.io/badge/v-1.0-green"><img alt="Bad" src="javascript:alert(1)"></p>',
    '</div>',
    '### 1_essentials',
    '<details>',
    '<summary>Highlights</summary>',
    '- Fast CLI<br/>',
    '- Uses `<details>` syntax safely',
    '</details>',
    '<sub>Built by <a href="https://github.com/hakinexus">hakinexus</a></sub>',
    '```html',
    '<details><summary>Keep me</summary></details>',
    '```',
  ].join('\n');

  const out = preprocessReadmeMarkdown(raw);
  assert.ok(!out.includes('<!-- top comment -->'));
  assert.ok(!out.includes('<div align="center">'));
  assert.ok(!out.includes('<p>'));
  assert.ok(!out.includes('<sub>'));
  assert.ok(out.includes('![Version](https://img.shields.io/badge/v-1.0-green)'));
  assert.ok(!out.includes('javascript:alert(1)'));
  assert.ok(out.includes('Built by [hakinexus](https://github.com/hakinexus)'));
  assert.ok(out.includes('**Highlights**'));
  assert.ok(out.includes('`<details>`'));
  assert.ok(out.includes('<details><summary>Keep me</summary></details>'));
  assert.equal(out.split('<details>').length - 1, 2);

  const headings = extractReadmeHeadings(out);
  assert.equal(headings.find((h) => h.level === 3)?.text, '1_essentials');
});

