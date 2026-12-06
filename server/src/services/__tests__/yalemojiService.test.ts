import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getYalemojiAvatar,
  parseYalemojiAvatar,
  yalemojiApiOrigin,
  yalemojiNetid,
} from '../yalemojiService';

// Synthetic values only: the key is a placeholder and the netid belongs to no one.
const TEST_KEY = 'test-server-only-yalemoji-key';
const avatar = {
  version: 3,
  png_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/3/avatar.png',
  svg_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/3/avatar.svg',
  background_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/3/background.svg',
};

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );

describe('getYalemojiAvatar', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubEnv('YALEMOJI_API_KEY', TEST_KEY);
    vi.stubEnv('YALEMOJI_API_URL', '');
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('asks for the lower-cased session netid with the server-only key and returns only the four public fields', async () => {
    const fetch = respond({ netid: 'zz999', avatar: { ...avatar, private_field: 'hidden' } });

    await expect(getYalemojiAvatar('ZZ999')).resolves.toEqual(avatar);

    const [url, options] = fetch.mock.calls[0];
    expect(String(url)).toBe('https://www.yalemoji.com/api/v1/users/zz999');
    expect(options?.headers).toEqual({ Authorization: `Bearer ${TEST_KEY}` });
    expect(options?.redirect).toBe('error');
    expect(options?.signal).toBeInstanceOf(AbortSignal);
  });

  it('reads 404 as a confirmed missing avatar', async () => {
    respond({ error: 'not found' }, 404);
    await expect(getYalemojiAvatar('zz999')).resolves.toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([401, 429, 500, 503])(
    'reads status %i as unavailable, never as missing',
    async (status) => {
      respond({ error: 'nope' }, status);
      await expect(getYalemojiAvatar('zz999')).resolves.toBeUndefined();
    },
  );

  it('reads a network failure or timeout as unavailable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new DOMException('The operation was aborted due to timeout', 'TimeoutError'),
    );
    await expect(getYalemojiAvatar('zz999')).resolves.toBeUndefined();
  });

  it('reads a malformed body as unavailable', async () => {
    respond({ avatar: { ...avatar, png_url: 'http://insecure.example/avatar.png' } });
    await expect(getYalemojiAvatar('zz999')).resolves.toBeUndefined();
  });

  it('makes no request without a key or with an invalid netid', async () => {
    const fetch = respond({ avatar });
    vi.stubEnv('YALEMOJI_API_KEY', '');
    await expect(getYalemojiAvatar('zz999')).resolves.toBeUndefined();

    vi.stubEnv('YALEMOJI_API_KEY', TEST_KEY);
    for (const netid of ['', '9zz', 'zz/../admin', 'zz 999', undefined, { netId: 'zz999' }]) {
      await expect(getYalemojiAvatar(netid)).resolves.toBeUndefined();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('never writes the key, the netid, or the upstream error into the log', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error(`leak ${TEST_KEY} zz999`));
    await getYalemojiAvatar('zz999');
    const logged = warn.mock.calls.flat().join(' ');
    expect(logged).not.toContain(TEST_KEY);
    expect(logged).not.toContain('zz999');
    expect(logged).not.toContain('leak');
  });
});

describe('yalemojiApiOrigin', () => {
  it('defaults to the public Yalemoji origin', () => {
    expect(yalemojiApiOrigin({}).toString()).toBe('https://www.yalemoji.com/');
  });

  it('accepts loopback http only in development', () => {
    const local = { YALEMOJI_API_URL: 'http://localhost:3001' };
    expect(yalemojiApiOrigin({ ...local, NODE_ENV: 'development' }).host).toBe('localhost:3001');
    expect(() => yalemojiApiOrigin({ ...local, NODE_ENV: 'production' })).toThrow();
    expect(() =>
      yalemojiApiOrigin({ YALEMOJI_API_URL: 'http://example.com', NODE_ENV: 'development' }),
    ).toThrow();
  });

  it('refuses credentials in the origin', () => {
    expect(() =>
      yalemojiApiOrigin({ YALEMOJI_API_URL: 'https://user:pass@yalemoji.com' }),
    ).toThrow();
  });
});

describe('avatar parsing', () => {
  it('requires a positive safe integer version and three https asset urls', () => {
    expect(parseYalemojiAvatar(avatar)).toEqual(avatar);
    expect(parseYalemojiAvatar({ ...avatar, version: 0 })).toBeUndefined();
    expect(parseYalemojiAvatar({ ...avatar, version: 1.5 })).toBeUndefined();
    expect(parseYalemojiAvatar({ ...avatar, svg_url: undefined })).toBeUndefined();
    expect(
      parseYalemojiAvatar({ ...avatar, background_url: 'https://u:p@yalemoji.com/x.svg' }),
    ).toBeUndefined();
    expect(parseYalemojiAvatar(null)).toBeUndefined();
  });

  it('normalizes a netid that starts with a letter', () => {
    expect(yalemojiNetid(' ZZ999 ')).toBe('zz999');
    expect(yalemojiNetid('999zz')).toBeUndefined();
  });
});
