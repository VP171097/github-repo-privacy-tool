/**
 * Rate-limit aware fetch wrapper for the GitHub REST API.
 *
 * - Tracks the X-RateLimit-* headers so the UI can show remaining quota.
 * - Throttles bulk calls: mutating requests (POST/PUT/PATCH/DELETE) are spaced out,
 *   and requests pause until the reset time when the quota is nearly exhausted.
 * - Backs off and retries on 403/429 rate-limit responses (Retry-After, primary and
 *   secondary limits). Permission errors (plain 403) are never retried.
 */

export const GITHUB_API_BASE = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
    this.data = data;
  }
}

const sleepDefault = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const defaults = {
  mutationGapMs: 500, // minimum gap between write requests (GitHub asks for >= 1s per write sustained)
  minRemaining: 5, // pause when this few requests are left in the quota
  maxRetries: 3,
  maxWaitMs: 10 * 60 * 1000, // never wait longer than this for a retry; fail instead
  sleep: sleepDefault,
  now: () => Date.now()
};

let config = { ...defaults };
let lastMutationAt = 0;

const emptyState = {
  limit: null,
  remaining: null,
  used: null,
  reset: null, // epoch seconds
  resource: null,
  waitingUntil: 0, // epoch ms
  waitReason: ''
};
let state = { ...emptyState };
const listeners = new Set();

function emit() {
  const snapshot = { ...state };
  listeners.forEach((fn) => fn(snapshot));
}

export function getRateLimit() {
  return { ...state };
}

export function subscribeRateLimit(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Test helper: override timing/config and clear tracked state. */
export function configureHttp(overrides = {}) {
  config = { ...defaults, ...overrides };
  lastMutationAt = 0;
  state = { ...emptyState };
}

function recordHeaders(headers) {
  const remaining = headers.get('x-ratelimit-remaining');
  if (remaining === null) return;
  state = {
    ...state,
    limit: Number(headers.get('x-ratelimit-limit')) || state.limit,
    remaining: Number(remaining),
    used: Number(headers.get('x-ratelimit-used')) || null,
    reset: Number(headers.get('x-ratelimit-reset')) || state.reset,
    resource: headers.get('x-ratelimit-resource') || state.resource
  };
  emit();
}

async function pause(ms, reason) {
  state = { ...state, waitingUntil: config.now() + ms, waitReason: reason };
  emit();
  await config.sleep(ms);
  state = { ...state, waitingUntil: 0, waitReason: '' };
  emit();
}

async function throttle(method) {
  if (method !== 'GET' && method !== 'HEAD') {
    const gap = config.mutationGapMs - (config.now() - lastMutationAt);
    if (gap > 0) await config.sleep(gap);
  }
  if (state.remaining !== null && state.remaining <= config.minRemaining && state.reset) {
    const wait = state.reset * 1000 - config.now() + 1000;
    if (wait > 0 && wait <= config.maxWaitMs) {
      await pause(wait, 'Rate limit nearly exhausted - waiting for reset');
      state = { ...state, remaining: null };
    }
  }
}

/** How long to wait before retrying a 403/429, or null if it should not be retried. */
async function retryDelay(res, attempt) {
  const retryAfter = res.headers.get('retry-after');
  if (retryAfter !== null && !Number.isNaN(Number(retryAfter))) {
    return finite(Number(retryAfter) * 1000 + 500);
  }
  if (res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    if (reset) return finite(Math.max(reset * 1000 - config.now(), 0) + 1000);
  }
  let message = '';
  try {
    message = (await res.clone().json()).message || '';
  } catch {
    message = '';
  }
  if (/secondary rate limit|abuse detection/i.test(message)) return finite(60000 * (attempt + 1));
  if (res.status === 429) return finite(1000 * 2 ** attempt);
  return null;
}

function finite(ms) {
  return ms <= config.maxWaitMs ? ms : null;
}

export async function ghFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  for (let attempt = 0; ; attempt++) {
    await throttle(method);
    const res = await fetch(url, options);
    recordHeaders(res.headers);
    if (method !== 'GET' && method !== 'HEAD') lastMutationAt = config.now();
    if ((res.status === 403 || res.status === 429) && attempt < config.maxRetries) {
      const wait = await retryDelay(res, attempt);
      if (wait !== null) {
        await pause(wait, 'Rate limited by GitHub - backing off');
        continue;
      }
    }
    return res;
  }
}
