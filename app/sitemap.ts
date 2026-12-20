import type { MetadataRoute } from 'next';
import { getGitHubArchive } from '@/lib/github/client';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.APP_URL ?? 'https://hakinexus.dev';
  const archive = await getGitHubArchive();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/projects`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/activity`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/stack`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/log`, lastModified: now, changeFrequency: 'weekly', priority: 0.75 },
  ];

  const repoRoutes: MetadataRoute.Sitemap = archive.repositories
    .filter((repo) => !repo.isPrivate)
    .map((repo) => ({
      url: `${baseUrl}/projects/${repo.slug}`,
      lastModified: new Date(repo.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  return [...staticRoutes, ...repoRoutes];
}
