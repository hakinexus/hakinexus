import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWebhookSignature, verifyGitHubWebhookSignature } from './webhook';

test('verifyGitHubWebhookSignature accepts valid HMAC SHA-256 signature', () => {
  const secret = 'test-webhook-secret';
  const payload = JSON.stringify({ ref: 'refs/heads/main' });
  const signature = computeWebhookSignature(payload, secret);
  assert.equal(verifyGitHubWebhookSignature(payload, signature, secret), true);
});

test('verifyGitHubWebhookSignature rejects tampered payload or invalid headers', () => {
  const secret = 'test-webhook-secret';
  const payload = JSON.stringify({ ref: 'refs/heads/main' });
  const signature = computeWebhookSignature(payload, secret);

  assert.equal(verifyGitHubWebhookSignature('{"ref":"refs/heads/dev"}', signature, secret), false);
  assert.equal(verifyGitHubWebhookSignature(payload, 'sha256=deadbeef', secret), false);
  assert.equal(verifyGitHubWebhookSignature(payload, 'md5=1234', secret), false);
  assert.equal(verifyGitHubWebhookSignature(payload, signature, undefined), false);
  assert.equal(verifyGitHubWebhookSignature(payload, null, secret), false);
});
