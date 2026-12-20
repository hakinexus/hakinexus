import { NextRequest, NextResponse } from 'next/server';
import { commitQuerySchema } from '@/lib/github/schemas';
import { getCommitFiles, getGitHubArchive } from '@/lib/github/client';

export async function GET(req: NextRequest) {
  const rawRepo = req.nextUrl.searchParams.get('repo') ?? '';
  const rawSha = req.nextUrl.searchParams.get('sha') ?? '';

  const parsed = commitQuerySchema.safeParse({ repo: rawRepo, sha: rawSha });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Scope requests strictly to public repositories owned by the configured GitHub user
  const allowedOwner = process.env.GITHUB_USERNAME?.toLowerCase();
  const [reqOwner, reqRepoName] = parsed.data.repo.toLowerCase().split('/');
  if (allowedOwner && reqOwner !== allowedOwner) {
    return NextResponse.json({ error: 'Repository outside archive scope.' }, { status: 403 });
  }

  const archive = await getGitHubArchive();
  const matchedRepo = archive.repositories.find(
    (r) =>
      r.slug === reqRepoName ||
      r.fullName.toLowerCase() === parsed.data.repo.toLowerCase()
  );
  if (!matchedRepo || matchedRepo.isPrivate) {
    return NextResponse.json({ error: 'Commit details are only available for public repositories.' }, { status: 403 });
  }

  const details = await getCommitFiles(parsed.data.repo, parsed.data.sha);
  if (!details) {
    return NextResponse.json({ files: [], additions: 0, deletions: 0 }, { status: 200 });
  }

  return NextResponse.json(details, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
