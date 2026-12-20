import { getGitHubArchive } from '@/lib/github/client';

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export async function GET() {
  const baseUrl = process.env.APP_URL ?? 'https://hakinexus.dev';
  const archive = await getGitHubArchive();

  const items = archive.repositories
    .filter((repo) => !repo.isPrivate)
    .slice(0, 15)
    .map(
      (repo) => `
    <item>
      <title>${escapeXml(repo.name)}</title>
      <link>${escapeXml(`${baseUrl}/projects/${repo.slug}`)}</link>
      <guid>${escapeXml(`${baseUrl}/projects/${repo.slug}`)}</guid>
      <pubDate>${new Date(repo.updatedAt).toUTCString()}</pubDate>
      <description>${escapeXml(repo.summary)}</description>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>hakinexus — Engineering Log</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(archive.profile.statement)}</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
    },
  });
}
