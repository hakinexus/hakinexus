import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { verifyGitHubWebhookSignature } from '@/lib/github/webhook';

export async function POST(req: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const signature = req.headers.get('x-hub-signature-256');
  const event = req.headers.get('x-github-event') ?? 'unknown';

  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'Webhook secret is not configured on the server.' },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  if (!verifyGitHubWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 401 });
  }

  if (event === 'ping' || event === 'push' || event === 'pull_request' || event === 'repository') {
    revalidateTag('github');
  }

  return NextResponse.json({ ok: true, event, revalidated: true });
}
