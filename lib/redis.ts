const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

export function isRedisConfigured(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

export async function redisGetJson<T>(key: string): Promise<T | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;

  try {
    const res = await fetch(`${REDIS_URL.replace(/\/$/, '')}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) return null;
    return JSON.parse(data.result) as T;
  } catch {
    return null;
  }
}

export async function redisSetJson<T>(key: string, value: T, ttlSeconds = 3600): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) return;

  try {
    const encoded = JSON.stringify(value);
    await fetch(
      `${REDIS_URL.replace(/\/$/, '')}/set/${encodeURIComponent(key)}/${encodeURIComponent(encoded)}/EX/${ttlSeconds}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
        cache: 'no-store',
      }
    );
  } catch {
    // Non-fatal fallback: caller continues serving fresh or snapshot data
  }
}
