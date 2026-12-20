import type {
  CommitRecord,
  ContributionDay,
  GitHubArchiveData,
  ModifiedFile,
  RepositoryRecord,
} from '@/types';
import {
  githubGraphQLResponseSchema,
  privateRepositoriesGraphQLResponseSchema,
  type ValidatedContributionCollection,
} from '@/lib/github/schemas';
import { computeLevel, normalizeLanguageShares } from '@/lib/github/metrics';
import { mapPrivateRepoMetadata } from '@/lib/github/privacy';
import { getRepoPreviewImages } from '@/lib/github/previews';
import { parseConventionalCommit } from '@/lib/format';
import { getSnapshotArchive } from '@/lib/github/snapshot';
import { redisGetJson, redisSetJson } from '@/lib/redis';

const CACHE_KEY = 'hakinexus:github:archive:v4';
const INSTAGRAM_HANDLE = '@h.hijaz1';
const INSTAGRAM_URL = 'https://instagram.com/h.hijaz1';
const CONTACT_EMAIL = 'hakinexsus@gmail.com';

const PRIVATE_REPOS_QUERY = `
query HakiNexusPrivateMetadata {
  viewer {
    login
    repositories(first: 50, ownerAffiliations: OWNER, privacy: PRIVATE, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        description
        isPrivate
        isArchived
        createdAt
        pushedAt
        licenseInfo {
          spdxId
          name
        }
        repositoryTopics(first: 8) {
          nodes {
            topic { name }
          }
        }
        primaryLanguage { name color }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
  }
}
`;

async function fetchPrivateRepoMetadata(
  token: string,
  username: string
): Promise<{ totalCount: number; repos: RepositoryRecord[] }> {
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'hakinexus-archive',
      },
      body: JSON.stringify({ query: PRIVATE_REPOS_QUERY }),
      next: { revalidate: 300, tags: ['github'] },
    });

    if (!res.ok) return { totalCount: 0, repos: [] };

    const json = await res.json();
    const parsed = privateRepositoriesGraphQLResponseSchema.safeParse(json);
    if (!parsed.success) return { totalCount: 0, repos: [] };

    const { viewer } = parsed.data.data;
    if (viewer.login.toLowerCase() !== username.toLowerCase()) {
      return { totalCount: 0, repos: [] };
    }

    const repos = viewer.repositories.nodes.map((node) => mapPrivateRepoMetadata(node));
    return {
      totalCount: viewer.repositories.totalCount,
      repos,
    };
  } catch {
    return { totalCount: 0, repos: [] };
  }
}

function buildGraphQLQuery() {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const y0From = `${currentYear}-01-01T00:00:00Z`;
  const y0To = now.toISOString();
  const y1From = `${currentYear - 1}-01-01T00:00:00Z`;
  const y1To = `${currentYear - 1}-12-31T23:59:59Z`;
  const y2From = `${currentYear - 2}-01-01T00:00:00Z`;
  const y2To = `${currentYear - 2}-12-31T23:59:59Z`;

  const collectionFragment = (alias: string, from: string, to: string) => `
    ${alias}: contributionsCollection(from: "${from}", to: "${to}") {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 25) {
        repository {
          name
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          totalCount
          nodes {
            occurredAt
            commitCount
          }
        }
      }
      pullRequestContributionsByRepository(maxRepositories: 20) {
        repository { name }
        contributions(first: 50) {
          totalCount
          nodes { occurredAt }
        }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 20) {
        repository { name }
        contributions(first: 50) {
          totalCount
          nodes { occurredAt }
        }
      }
      issueContributionsByRepository(maxRepositories: 20) {
        repository { name }
        contributions(first: 50) {
          totalCount
          nodes { occurredAt }
        }
      }
    }
  `;

  return {
    years: [String(currentYear), String(currentYear - 1), String(currentYear - 2)],
    query: `
query HakiNexusArchive($login: String!) {
  user(login: $login) {
    login
    name
    bio
    avatarUrl
    createdAt
    followers { totalCount }
    following { totalCount }
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
        }
      }
    }
    repositories(first: 24, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        nameWithOwner
        description
        url
        homepageUrl
        stargazerCount
        forkCount
        isArchived
        createdAt
        pushedAt
        licenseInfo {
          spdxId
          name
        }
        issues(states: OPEN) {
          totalCount
        }
        repositoryTopics(first: 8) {
          nodes {
            topic { name }
          }
        }
        defaultBranchRef {
          name
          target {
            ... on Commit {
              history(first: 16) {
                totalCount
                nodes {
                  oid
                  abbreviatedOid
                  messageHeadline
                  messageBody
                  committedDate
                  url
                  additions
                  deletions
                  changedFilesIfAvailable
                }
              }
            }
          }
        }
        primaryLanguage { name color }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    ${collectionFragment('y0', y0From, y0To)}
    ${collectionFragment('y1', y1From, y1To)}
    ${collectionFragment('y2', y2From, y2To)}
  }
}
`,
  };
}

function sanitizeHomepageUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function mergeContributionDays(
  collections: ValidatedContributionCollection[],
  commits: CommitRecord[],
  publicRepoSlugs: Set<string>
): ContributionDay[] {
  const dayMap = new Map<
    string,
    {
      date: string;
      total: number;
      commits: number;
      prs: number;
      reviews: number;
      issues: number;
      repos: Record<string, number>;
    }
  >();

  const ensureDay = (date: string) => {
    let entry = dayMap.get(date);
    if (!entry) {
      entry = {
        date,
        total: 0,
        commits: 0,
        prs: 0,
        reviews: 0,
        issues: 0,
        repos: {},
      };
      dayMap.set(date, entry);
    }
    return entry;
  };

  for (const col of collections) {
    for (const week of col.contributionCalendar.weeks) {
      for (const d of week.contributionDays) {
        const entry = ensureDay(d.date);
        entry.total = Math.max(entry.total, d.contributionCount);
      }
    }

    for (const item of col.commitContributionsByRepository ?? []) {
      const repoName = item.repository.name.toLowerCase();
      // Preserve total calendar activity without exposing private repo names in commit breakdown
      const isPrivateContrib = item.repository.isPrivate === true || !publicRepoSlugs.has(repoName);
      for (const node of item.contributions.nodes ?? []) {
        const date = node.occurredAt.slice(0, 10);
        const entry = ensureDay(date);
        entry.commits += node.commitCount;
        if (!isPrivateContrib) {
          entry.repos[repoName] = (entry.repos[repoName] ?? 0) + node.commitCount;
        }
      }
    }

    for (const item of col.pullRequestContributionsByRepository ?? []) {
      for (const node of item.contributions.nodes ?? []) {
        ensureDay(node.occurredAt.slice(0, 10)).prs += 1;
      }
    }

    for (const item of col.pullRequestReviewContributionsByRepository ?? []) {
      for (const node of item.contributions.nodes ?? []) {
        ensureDay(node.occurredAt.slice(0, 10)).reviews += 1;
      }
    }

    for (const item of col.issueContributionsByRepository ?? []) {
      for (const node of item.contributions.nodes ?? []) {
        ensureDay(node.occurredAt.slice(0, 10)).issues += 1;
      }
    }
  }

  // Index latest real commit message per date for accurate hover tooltips
  const latestCommitByDate = new Map<string, CommitRecord>();
  for (const commit of commits) {
    if (!latestCommitByDate.has(commit.date)) {
      latestCommitByDate.set(commit.date, commit);
    }
  }

  const rawEntries = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const maxTotal = Math.max(
    1,
    ...rawEntries.map((d) => Math.max(d.total, d.commits + d.prs + d.reviews + d.issues))
  );

  return rawEntries.map((entry) => {
    const breakdownSum = entry.commits + entry.prs + entry.reviews + entry.issues;
    const total = Math.max(entry.total, breakdownSum);
    // Keep commit count truthful (if calendar shows private/other contributions, preserve calendar total)
    const commitsCount =
      entry.commits > 0
        ? entry.commits
        : Math.max(0, total - entry.prs - entry.reviews - entry.issues);

    let topRepo: string | null = null;
    let maxRepoCommits = 0;
    for (const [repo, count] of Object.entries(entry.repos)) {
      if (count > maxRepoCommits) {
        maxRepoCommits = count;
        topRepo = repo;
      }
    }

    const previewCommit = latestCommitByDate.get(entry.date);
    if (!topRepo && previewCommit) {
      topRepo = previewCommit.repo;
    }

    return {
      date: entry.date,
      commits: commitsCount,
      prs: entry.prs,
      reviews: entry.reviews,
      issues: entry.issues,
      total,
      level: computeLevel(total, maxTotal),
      repos: entry.repos,
      topRepo,
      previewMessage: previewCommit?.message ?? null,
    };
  });
}

function buildFactualStatement(
  displayName: string,
  topLanguages: string[],
  publicRepos: number
): string {
  if (topLanguages.length === 0) {
    return `${displayName} — ${publicRepos} public ${publicRepos === 1 ? 'repository' : 'repositories'} documented commit by commit on GitHub.`;
  }
  const formatted =
    topLanguages.length === 1
      ? topLanguages[0]
      : topLanguages.length === 2
        ? `${topLanguages[0]} and ${topLanguages[1]}`
        : `${topLanguages[0]}, ${topLanguages[1]}, and ${topLanguages[2]}`;
  return `Software and interfaces built with ${formatted} — ${publicRepos} public ${publicRepos === 1 ? 'repository' : 'repositories'} synced live from GitHub.`;
}

export async function getGitHubArchive(): Promise<GitHubArchiveData> {
  const token = process.env.GITHUB_TOKEN;
  const username = process.env.GITHUB_USERNAME;
  const fallback = getSnapshotArchive();

  if (!token || !username) {
    return fallback;
  }

  try {
    const { query, years } = buildGraphQLQuery();
    const [res, privateResult] = await Promise.all([
      fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': 'hakinexus-archive',
        },
        body: JSON.stringify({
          query,
          variables: { login: username },
        }),
        next: { revalidate: 300, tags: ['github'] },
      }),
      fetchPrivateRepoMetadata(token, username),
    ]);

    if (!res.ok) {
      const cached = await redisGetJson<GitHubArchiveData>(CACHE_KEY);
      return cached ?? fallback;
    }

    const json = await res.json();
    const parsed = githubGraphQLResponseSchema.safeParse(json);
    if (!parsed.success) {
      const cached = await redisGetJson<GitHubArchiveData>(CACHE_KEY);
      return cached ?? fallback;
    }

    const { user } = parsed.data.data;
    const pinnedSet = new Set(
      (user.pinnedItems?.nodes ?? [])
        .map((n) => n?.name?.toLowerCase())
        .filter((n): n is string => Boolean(n))
    );

    // Aggregate global language shares across real public repositories
    const langMap = new Map<string, { name: string; color: string; bytes: number; repoCount: number }>();
    const allCommits: CommitRecord[] = [];
    const seenSha = new Set<string>();

    const liveRepositories: RepositoryRecord[] = user.repositories.nodes.map((node, index) => {
      const seenInRepo = new Set<string>();
      const repoLangTotal = node.languages.edges.reduce((s, e) => s + e.size, 0);
      const languageBreakdown = node.languages.edges
        .filter((e) => e.size > 0)
        .map((e) => ({
          name: e.node.name,
          color: e.node.color ?? '#71717a',
          bytes: e.size,
          percentage: repoLangTotal > 0 ? Number(((e.size / repoLangTotal) * 100).toFixed(1)) : 0,
        }));

      for (const edge of node.languages.edges) {
        const name = edge.node.name;
        const entry = langMap.get(name) ?? {
          name,
          color: edge.node.color ?? '#71717a',
          bytes: 0,
          repoCount: 0,
        };
        entry.bytes += edge.size;
        if (!seenInRepo.has(name)) {
          entry.repoCount += 1;
          seenInRepo.add(name);
        }
        langMap.set(name, entry);
      }

      const branchName = node.defaultBranchRef?.name ?? 'main';
      const history = node.defaultBranchRef?.target?.history;
      const slug = node.name.toLowerCase();

      for (const commitNode of history?.nodes ?? []) {
        if (seenSha.has(commitNode.oid)) continue;
        seenSha.add(commitNode.oid);
        const { tag, subject } = parseConventionalCommit(commitNode.messageHeadline);
        const trimmedBody = commitNode.messageBody?.trim();
        allCommits.push({
          sha: commitNode.oid,
          shortSha: commitNode.abbreviatedOid,
          repo: slug,
          repoFullName: node.nameWithOwner,
          branch: branchName,
          message: commitNode.messageHeadline,
          subject,
          body: trimmedBody || undefined,
          tag,
          date: commitNode.committedDate.slice(0, 10),
          timestamp: commitNode.committedDate,
          additions: commitNode.additions ?? 0,
          deletions: commitNode.deletions ?? 0,
          changedFilesCount: commitNode.changedFilesIfAvailable ?? undefined,
          filesLoaded: false,
          files: [],
          url: commitNode.url,
        });
      }

      const topics = (node.repositoryTopics?.nodes ?? []).map((t) => t.topic.name);
      const licenseId =
        node.licenseInfo?.spdxId && node.licenseInfo.spdxId !== 'NOASSERTION'
          ? node.licenseInfo.spdxId
          : node.licenseInfo?.name ?? 'No license';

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
        fullName: node.nameWithOwner,
        summary: node.description?.trim() || `${node.primaryLanguage?.name ?? 'Code'} repository on GitHub.`,
        language: node.primaryLanguage?.name ?? languageBreakdown[0]?.name ?? 'Code',
        languageColor: node.primaryLanguage?.color ?? languageBreakdown[0]?.color ?? '#71717a',
        languageBreakdown,
        stars: node.stargazerCount,
        forks: node.forkCount,
        commits: history?.totalCount ?? 0,
        openIssues: node.issues?.totalCount ?? 0,
        pinned: pinnedSet.size > 0 ? pinnedSet.has(slug) : index < 4,
        archived: node.isArchived,
        previewImages: getRepoPreviewImages(slug),
        defaultBranch: branchName,
        createdAt: node.createdAt,
        updatedAt: node.pushedAt,
        url: node.url,
        liveUrl: sanitizeHomepageUrl(node.homepageUrl),
        topics,
        stack: Array.from(
          new Set([
            ...(node.primaryLanguage?.name ? [node.primaryLanguage.name] : []),
            ...languageBreakdown.slice(0, 3).map((l) => l.name),
            ...topics.slice(0, 3),
          ])
        ),
        license: licenseId,
        status,
      };
    });

    const publicRepoSlugs = new Set(liveRepositories.map((r) => r.slug));
    const privateRepositories = privateResult.repos.filter((r) => !publicRepoSlugs.has(r.slug));
    const allRepositories = [...liveRepositories, ...privateRepositories].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );

    // Sort real commits strictly newest first
    allCommits.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const collections = [user.y0, user.y1, user.y2].filter(
      (c): c is ValidatedContributionCollection => Boolean(c)
    );
    const liveDays = mergeContributionDays(collections, allCommits, publicRepoSlugs);
    const languages = normalizeLanguageShares(Array.from(langMap.values()));

    const joinedYear = user.createdAt ? Number(user.createdAt.slice(0, 4)) : undefined;
    const availableYears = years.filter((yr) => !joinedYear || Number(yr) >= joinedYear);

    const displayName = user.name?.trim() || user.login;
    const realBio = user.bio?.trim() ?? '';
    const topLangNames = languages.slice(0, 3).map((l) => l.name);
    const factualStatement =
      realBio.length > 0
        ? realBio
        : buildFactualStatement(displayName, topLangNames, user.repositories.totalCount);

    const latestPublicRepo = liveRepositories[0];
    const latestCommit = allCommits[0];

    const archive: GitHubArchiveData = {
      profile: {
        handle: user.login,
        displayName,
        statement: factualStatement,
        bio:
          realBio.length > 0
            ? realBio
            : `Building with ${topLangNames.join(', ') || 'modern web technologies'} on GitHub.`,
        location: '',
        timezone: '',
        email: CONTACT_EMAIL,
        instagramHandle: INSTAGRAM_HANDLE,
        avatarUrl: user.avatarUrl,
        followers: user.followers.totalCount,
        following: user.following.totalCount,
        publicRepos: user.repositories.totalCount,
        privateRepos: privateRepositories.length > 0 ? privateResult.totalCount : 0,
        joinedYear,
        lastSyncedAt: new Date().toISOString(),
        lastPushAt:
          latestPublicRepo?.updatedAt ?? latestCommit?.timestamp ?? new Date().toISOString(),
        lastPushRepo: latestPublicRepo?.fullName ?? `${user.login}`,
        dataSource: 'github-live',
        links: {
          github: `https://github.com/${user.login}`,
          instagram: INSTAGRAM_URL,
          email: `mailto:${CONTACT_EMAIL}`,
        },
      },
      days: liveDays,
      repositories: allRepositories,
      languages,
      commits: allCommits,
      totals: {
        prsMerged: user.y0.totalPullRequestContributions,
        codeReviews: user.y0.totalPullRequestReviewContributions,
        issuesClosed: user.y0.totalIssueContributions,
        starsEarned: liveRepositories.reduce((s, r) => s + r.stars, 0),
      },
      availableYears: availableYears.length > 0 ? availableYears : [String(new Date().getUTCFullYear())],
      buildMeta: {
        sha: latestCommit?.shortSha ?? '',
        version: 'live',
        cachedAt: new Date().toISOString(),
      },
    };

    await redisSetJson(CACHE_KEY, archive, 1800);
    return archive;
  } catch {
    const cached = await redisGetJson<GitHubArchiveData>(CACHE_KEY);
    return cached ?? fallback;
  }
}

export async function getCommitsForDay(
  date: string,
  repoFilter?: string | null
): Promise<CommitRecord[]> {
  const token = process.env.GITHUB_TOKEN;
  const username = process.env.GITHUB_USERNAME;
  if (!token || !username) {
    return [];
  }

  const archive = await getGitHubArchive();
  const normalizedFilter = repoFilter && repoFilter !== 'all' ? repoFilter.toLowerCase() : null;

  const cachedMatches = archive.commits.filter(
    (c) => c.date === date && (!normalizedFilter || c.repo === normalizedFilter)
  );
  if (cachedMatches.length > 0) {
    return cachedMatches;
  }

  // Otherwise query GitHub GraphQL for commits on that exact UTC date across active public repos only
  const publicRepos = archive.repositories.filter((r) => !r.isPrivate);
  const candidateRepos = normalizedFilter
    ? publicRepos.filter((r) => r.slug === normalizedFilter).slice(0, 1)
    : publicRepos.slice(0, 8);

  if (candidateRepos.length === 0) return [];

  const since = `${date}T00:00:00Z`;
  const until = `${date}T23:59:59Z`;

  const repoQueries = candidateRepos
    .map((r, i) => {
      const [owner, name] = r.fullName.split('/');
      if (!owner || !name) return '';
      return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) {
        name
        nameWithOwner
        defaultBranchRef {
          name
          target {
            ... on Commit {
              history(first: 20, since: "${since}", until: "${until}") {
                nodes {
                  oid
                  abbreviatedOid
                  messageHeadline
                  messageBody
                  committedDate
                  url
                  additions
                  deletions
                  changedFilesIfAvailable
                }
              }
            }
          }
        }
      }`;
    })
    .filter(Boolean)
    .join('\n');

  if (!repoQueries) return [];

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'hakinexus-archive',
      },
      body: JSON.stringify({ query: `query DayCommits { ${repoQueries} }` }),
      next: { revalidate: 300 },
    });

    if (!res.ok) return [];
    const payload = (await res.json()) as {
      data?: Record<
        string,
        {
          name: string;
          nameWithOwner: string;
          defaultBranchRef?: {
            name: string;
            target?: {
              history?: {
                nodes?: Array<{
                  oid: string;
                  abbreviatedOid: string;
                  messageHeadline: string;
                  messageBody?: string | null;
                  committedDate: string;
                  url: string;
                  additions?: number;
                  deletions?: number;
                  changedFilesIfAvailable?: number | null;
                }>;
              };
            } | null;
          } | null;
        } | null
      >;
    };

    const out: CommitRecord[] = [];
    for (const repoNode of Object.values(payload.data ?? {})) {
      if (!repoNode?.defaultBranchRef?.target?.history?.nodes) continue;
      const slug = repoNode.name.toLowerCase();
      const branch = repoNode.defaultBranchRef.name;
      for (const n of repoNode.defaultBranchRef.target.history.nodes) {
        const { tag, subject } = parseConventionalCommit(n.messageHeadline);
        out.push({
          sha: n.oid,
          shortSha: n.abbreviatedOid,
          repo: slug,
          repoFullName: repoNode.nameWithOwner,
          branch,
          message: n.messageHeadline,
          subject,
          body: n.messageBody?.trim() || undefined,
          tag,
          date: n.committedDate.slice(0, 10),
          timestamp: n.committedDate,
          additions: n.additions ?? 0,
          deletions: n.deletions ?? 0,
          changedFilesCount: n.changedFilesIfAvailable ?? undefined,
          filesLoaded: false,
          files: [],
          url: n.url,
        });
      }
    }
    return out.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  } catch {
    return [];
  }
}

export async function getCommitFiles(
  repoFullName: string,
  sha: string
): Promise<{ files: ModifiedFile[]; additions: number; deletions: number } | null> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;

  const archive = await getGitHubArchive();
  const isPublic = archive.repositories.some(
    (r) => !r.isPrivate && r.fullName.toLowerCase() === repoFullName.toLowerCase()
  );
  if (!isPublic) return null;

  try {
    const res = await fetch(`https://api.github.com/repos/${repoFullName}/commits/${sha}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'hakinexus-archive',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      stats?: { additions?: number; deletions?: number };
      files?: Array<{
        filename: string;
        additions: number;
        deletions: number;
        status: string;
      }>;
    };

    const files: ModifiedFile[] = (json.files ?? []).slice(0, 30).map((f) => ({
      path: f.filename,
      additions: f.additions ?? 0,
      deletions: f.deletions ?? 0,
      status:
        f.status === 'added' || f.status === 'deleted' || f.status === 'renamed'
          ? f.status
          : 'modified',
    }));

    return {
      files,
      additions: json.stats?.additions ?? files.reduce((s, f) => s + f.additions, 0),
      deletions: json.stats?.deletions ?? files.reduce((s, f) => s + f.deletions, 0),
    };
  } catch {
    return null;
  }
}

export async function getRepoReadme(repoFullName: string): Promise<string | null> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;

  const archive = await getGitHubArchive();
  const isPublic = archive.repositories.some(
    (r) => !r.isPrivate && r.fullName.toLowerCase() === repoFullName.toLowerCase()
  );
  if (!isPublic) return null;

  try {
    const res = await fetch(`https://api.github.com/repos/${repoFullName}/readme`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'hakinexus-archive',
      },
      next: { revalidate: 600, tags: ['github'] },
    });

    if (!res.ok) return null;
    const text = await res.text();
    return text.trim() || null;
  } catch {
    return null;
  }
}
