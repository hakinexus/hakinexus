export type CommitTag =
  | 'feat'
  | 'fix'
  | 'perf'
  | 'refactor'
  | 'docs'
  | 'chore'
  | 'test'
  | 'breaking';

export type ContributionTypeFilter = 'all' | 'commits' | 'prs' | 'reviews' | 'issues';

export type TimeframeOption = string;

export interface ModifiedFile {
  path: string;
  additions: number;
  deletions: number;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
}

export interface CommitRecord {
  sha: string;
  shortSha: string;
  repo: string;
  repoFullName?: string;
  branch: string;
  message: string;
  subject: string;
  body?: string;
  tag: CommitTag;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  additions: number;
  deletions: number;
  changedFilesCount?: number;
  filesLoaded?: boolean;
  files: ModifiedFile[];
  url: string;
}

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
  repos: Record<string, number>;
  topRepo: string | null;
  previewMessage: string | null;
}

export interface LanguageShare {
  name: string;
  color: string;
  bytes: number;
  percentage: number;
  repoCount: number;
}

export interface RepoLanguageBreakdown {
  name: string;
  color: string;
  bytes: number;
  percentage: number;
}

export interface RepositoryRecord {
  slug: string;
  name: string;
  fullName: string;
  summary: string;
  language: string;
  languageColor: string;
  languageBreakdown?: RepoLanguageBreakdown[];
  stars: number;
  forks: number;
  commits: number;
  openIssues: number;
  pinned: boolean;
  archived: boolean;
  isPrivate?: boolean;
  featuredImage?: string;
  previewImages?: {
    light?: string;
    dark?: string;
  };
  defaultBranch?: string;
  createdAt?: string;
  updatedAt: string; // ISO
  url: string;
  liveUrl?: string;
  topics: string[];
  stack: string[];
  license: string;
  status: 'active' | 'maintained' | 'stable';
}

export interface ProfileSummary {
  handle: string;
  displayName: string;
  statement: string;
  bio: string;
  location: string;
  timezone: string;
  email: string;
  instagramHandle: string;
  avatarUrl: string;
  followers: number;
  following: number;
  publicRepos: number;
  privateRepos?: number;
  joinedYear?: number;
  lastSyncedAt: string;
  lastPushAt: string;
  lastPushRepo: string;
  dataSource: 'github-live' | 'snapshot';
  links: {
    github: string;
    instagram: string;
    email: string;
  };
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  totalDays: number;
  activePercentage: number;
  longestStreakStart: string | null;
  longestStreakEnd: string | null;
}

export interface EngineeringTotals {
  prsMerged: number;
  codeReviews: number;
  issuesClosed: number;
  starsEarned: number;
}

export interface RhythmDay {
  day: string;
  short: string;
  dayIndex: number; // 0 = Sun
  commits: number;
  peakHour: string;
}

export interface MonthlyOutput {
  month: string; // YYYY-MM
  label: string;
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  total: number;
}

export interface GitHubArchiveData {
  profile: ProfileSummary;
  days: ContributionDay[];
  repositories: RepositoryRecord[];
  languages: LanguageShare[];
  commits: CommitRecord[];
  totals: EngineeringTotals;
  availableYears: string[];
  buildMeta: {
    sha: string;
    version: string;
    cachedAt: string;
  };
}

export interface ProjectCaseStudy {
  slug: string;
  repoSlug: string;
  title: string;
  year: string;
  role: string;
  duration: string;
  summary: string;
  architectureDiagram: 'kinetik' | 'lattice' | 'trace' | 'vault';
  metrics: { label: string; value: string }[];
  sections: {
    id: string;
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    code?: {
      filename: string;
      language: string;
      content: string;
    };
  }[];
  readmeSnippet: string;
}

export interface JournalEntry {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  readTime: string;
  category: string;
  summary: string;
  repoSlug?: string;
  repoUrl?: string;
  sections: {
    id: string;
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    code?: {
      filename: string;
      language: string;
      content: string;
    };
  }[];
}

export interface StackItem {
  name: string;
  category: 'Languages' | 'Topics & Domains' | 'Frameworks & Tools';
  note: string;
  color?: string;
  bytes?: number;
  percentage?: number;
  since: string;
  repos: string[];
}
