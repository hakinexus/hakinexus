import crypto from 'node:crypto';

export function computeWebhookSignature(payload: string, secret: string): string {
  const digest = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
  return `sha256=${digest}`;
}

export function verifyGitHubWebhookSignature(
  payload: string,
  signatureHeader: string | null | undefined,
  secret: string | undefined
): boolean {
  if (!secret || !signatureHeader) return false;
  if (!signatureHeader.startsWith('sha256=')) return false;

  const expected = computeWebhookSignature(payload, secret);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signatureHeader, 'utf8');

  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
