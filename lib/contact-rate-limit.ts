type RateLimitEntry = { count: number; resetAt: number };

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_PER_EMAIL = 5;
const RATE_LIMIT_MAX_GLOBAL = 30;

const rateLimitByEmail = new Map<string, RateLimitEntry>();
const globalRateLimit: RateLimitEntry = { count: 0, resetAt: 0 };

function pruneRateLimit(map: Map<string, RateLimitEntry>, now: number) {
  for (const [key, entry] of map) {
    if (entry.resetAt <= now) map.delete(key);
  }
}

function takeRateLimitToken(map: Map<string, RateLimitEntry>, key: string, now: number, max: number): boolean {
  const entry = map.get(key);
  if (!entry || entry.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

function takeGlobalRateLimitToken(now: number): boolean {
  if (globalRateLimit.resetAt <= now) {
    globalRateLimit.count = 1;
    globalRateLimit.resetAt = now + RATE_LIMIT_WINDOW_MS;
    return true;
  }
  if (globalRateLimit.count >= RATE_LIMIT_MAX_GLOBAL) return false;
  globalRateLimit.count += 1;
  return true;
}

export function checkContactMessageRateLimit(email: string, now = Date.now()): boolean {
  pruneRateLimit(rateLimitByEmail, now);
  const emailKey = email.toLowerCase();
  const allowedGlobal = takeGlobalRateLimitToken(now);
  const allowedEmail = takeRateLimitToken(rateLimitByEmail, emailKey, now, RATE_LIMIT_MAX_PER_EMAIL);
  return allowedGlobal && allowedEmail;
}

export function resetContactMessageRateLimitForTests() {
  rateLimitByEmail.clear();
  globalRateLimit.count = 0;
  globalRateLimit.resetAt = 0;
}
