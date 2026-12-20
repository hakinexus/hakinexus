import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublicRepo, mapPrivateRepoMetadata } from './privacy';
import { privateRepoNodeSchema } from './schemas';

test('mapPrivateRepoMetadata exposes only metadata and strips sensitive fields', () => {
  const mapped = mapPrivateRepoMetadata({
    name: 'internal-engine',
    description: 'Core billing state machine.',
    isPrivate: true,
    isArchived: false,
    createdAt: '2026-01-10T00:00:00Z',
    pushedAt: new Date().toISOString(),
    licenseInfo: { spdxId: 'NOASSERTION', name: 'Proprietary' },
    repositoryTopics: { nodes: [{ topic: { name: 'payments' } }, { topic: { name: 'rust' } }] },
    primaryLanguage: { name: 'Rust', color: '#dea584' },
    languages: {
      edges: [
        { size: 800, node: { name: 'Rust', color: '#dea584' } },
        { size: 200, node: { name: 'SQL', color: '#e38c00' } },
      ],
    },
  });

  assert.equal(mapped.slug, 'internal-engine');
  assert.equal(mapped.name, 'internal-engine');
  assert.equal(mapped.fullName, 'internal-engine');
  assert.equal(mapped.summary, 'Core billing state machine.');
  assert.equal(mapped.isPrivate, true);
  assert.equal(mapped.url, '');
  assert.equal(mapped.liveUrl, undefined);
  assert.equal(mapped.defaultBranch, undefined);
  assert.equal(mapped.commits, 0);
  assert.equal(mapped.stars, 0);
  assert.equal(mapped.forks, 0);
  assert.equal(mapped.openIssues, 0);
  assert.equal(mapped.pinned, false);
  assert.equal(mapped.license, 'Proprietary');
  assert.deepEqual(mapped.topics, ['payments', 'rust']);
  assert.equal(mapped.languageBreakdown?.[0].percentage, 80);
  assert.equal(isPublicRepo(mapped), false);
});

test('mapPrivateRepoMetadata provides neutral summary when description is empty', () => {
  const mapped = mapPrivateRepoMetadata({
    name: 'sandbox',
    description: null,
    isPrivate: true,
    isArchived: true,
    pushedAt: '2025-01-01T00:00:00Z',
    primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
    languages: { edges: [] },
  });

  assert.equal(mapped.summary, 'Private TypeScript repository.');
  assert.equal(mapped.status, 'stable');
  assert.equal(mapped.license, '');
});

test('privateRepoNodeSchema strictly rejects non-private nodes', () => {
  const result = privateRepoNodeSchema.safeParse({
    name: 'public-site',
    description: 'Should be rejected',
    isPrivate: false,
    isArchived: false,
    pushedAt: '2026-01-01T00:00:00Z',
    primaryLanguage: null,
    languages: { edges: [] },
  });

  assert.equal(result.success, false);
});
