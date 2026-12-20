import type { RepositoryRecord } from '@/types';
import type { ValidatedPrivateRepoNode } from '@/lib/github/schemas';

/**
 * Maps a metadata-only private GitHub repository GraphQL node into a safe
 * RepositoryRecord. Intentionally strips/omits URLs, branches, commit history,
 * star/fork/issue counts, and live links so only "what it is" is exposed.
 */
export function mapPrivateRepoMetadata(node: ValidatedPrivateRepoNode): RepositoryRecord {
  const slug = node.name.toLowerCase();
  const repoLangTotal = node.languages.edges.reduce((sum, edge) => sum + edge.size, 0);
  const languageBreakdown = node.languages.edges
    .filter((edge) => edge.size > 0)
    .map((edge) => ({
      name: edge.node.name,
      color: edge.node.color ?? '#71717a',
      bytes: edge.size,
      percentage: repoLangTotal > 0 ? Number(((edge.size / repoLangTotal) * 100).toFixed(1)) : 0,
    }));

  const primaryLanguage = node.primaryLanguage?.name ?? languageBreakdown[0]?.name ?? 'Code';
  const languageColor = node.primaryLanguage?.color ?? languageBreakdown[0]?.color ?? '#71717a';
  const topics = (node.repositoryTopics?.nodes ?? []).map((t) => t.topic.name);
  const license =
    node.licenseInfo?.spdxId && node.licenseInfo.spdxId !== 'NOASSERTION'
      ? node.licenseInfo.spdxId
      : node.licenseInfo?.name ?? '';

  const daysSincePush = Math.max(
    0,
    (Date.now() - new Date(node.pushedAt).getTime()) / 86_400_000
  );
  const status: RepositoryRecord['status'] = node.isArchived
    ? 'stable'
    : daysSincePush <= 45
      ? 'active'
      : daysSincePush <= 180
        ? 'maintained'
        : 'stable';

  return {
    slug,
    name: node.name,
    fullName: node.name,
    summary: node.description?.trim() || `Private ${primaryLanguage} repository.`,
    language: primaryLanguage,
    languageColor,
    languageBreakdown,
    stars: 0,
    forks: 0,
    commits: 0,
    openIssues: 0,
    pinned: false,
    archived: node.isArchived,
    isPrivate: true,
    createdAt: node.createdAt,
    updatedAt: node.pushedAt,
    url: '',
    topics,
    stack: Array.from(
      new Set([
        ...(node.primaryLanguage?.name ? [node.primaryLanguage.name] : []),
        ...languageBreakdown.slice(0, 3).map((l) => l.name),
        ...topics.slice(0, 3),
      ])
    ),
    license,
    status,
  };
}

export function isPublicRepo(repo: Pick<RepositoryRecord, 'isPrivate'>): boolean {
  return !repo.isPrivate;
}
