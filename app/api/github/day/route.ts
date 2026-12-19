import { NextRequest, NextResponse } from 'next/server';
import { dayQuerySchema } from '@/lib/github/schemas';
import { getCommitsForDay, getGitHubArchive } from '@/lib/github/client';

export async function GET(req: NextRequest) {
  const rawDate = req.nextUrl.searchParams.get('date') ?? '';
  const rawRepo = req.nextUrl.searchParams.get('repo') ?? undefined;

  const parsed = dayQuerySchema.safeParse({ date: rawDate, repo: rawRepo });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { date, repo } = parsed.data;
  const [archive, commits] = await Promise.all([
    getGitHubArchive(),
    getCommitsForDay(date, repo ?? null),
  ]);

  const day = archive.days.find((d) => d.date === date) ?? null;

  return NextResponse.json(
    { date, day, commits },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    }
  );
}
