import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureHttp, getRateLimit, ghFetch } from '../services/http.js';

const res = (status, headers = {}, body = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

describe('ghFetch', () => {
  let sleeps;
  let clock;
  beforeEach(() => {
    sleeps = [];
    clock = 1_000_000;
    configureHttp({
      mutationGapMs: 500,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
      now: () => clock
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('records rate limit headers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(res(200, { 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '4999', 'x-ratelimit-reset': '2000' }))
    );
    await ghFetch('https://api.github.com/user');
    expect(getRateLimit()).toMatchObject({ limit: 5000, remaining: 4999, reset: 2000 });
  });

  it('spaces out mutating requests but not reads', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res(200)));
    await ghFetch('https://x/a', { method: 'GET' });
    await ghFetch('https://x/b', { method: 'PATCH' });
    expect(sleeps).toEqual([]);
    clock += 100;
    await ghFetch('https://x/c', { method: 'PATCH' });
    expect(sleeps).toEqual([400]);
  });

  it('retries after Retry-After on 429', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(res(429, { 'retry-after': '3' }))
      .mockResolvedValueOnce(res(200));
    vi.stubGlobal('fetch', fetchMock);
    const out = await ghFetch('https://x/a');
    expect(out.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleeps).toContain(3500);
  });

  it('waits for reset when the primary limit is exhausted', async () => {
    const reset = Math.floor(clock / 1000) + 20;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        res(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(reset) }, { message: 'API rate limit exceeded' })
      )
      .mockResolvedValueOnce(res(200));
    vi.stubGlobal('fetch', fetchMock);
    await ghFetch('https://x/a');
    expect(sleeps[0]).toBeGreaterThanOrEqual(20_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('backs off on secondary rate limits', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(res(403, {}, { message: 'You have exceeded a secondary rate limit.' }))
      .mockResolvedValueOnce(res(200));
    vi.stubGlobal('fetch', fetchMock);
    await ghFetch('https://x/a');
    expect(sleeps).toContain(60_000);
  });

  it('does not retry plain permission errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue(res(403, {}, { message: 'Resource not accessible by personal access token' }));
    vi.stubGlobal('fetch', fetchMock);
    const out = await ghFetch('https://x/a');
    expect(out.status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up after maxRetries', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => res(429, { 'retry-after': '1' }));
    vi.stubGlobal('fetch', fetchMock);
    const out = await ghFetch('https://x/a');
    expect(out.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('pauses before the quota hits zero', async () => {
    const reset = Math.floor(clock / 1000) + 30;
    const fetchMock = vi
      .fn()
      .mockResolvedValue(res(200, { 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '3', 'x-ratelimit-reset': String(reset) }));
    vi.stubGlobal('fetch', fetchMock);
    await ghFetch('https://x/a');
    await ghFetch('https://x/b');
    expect(sleeps.some((ms) => ms >= 30_000)).toBe(true);
  });
});
