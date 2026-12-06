import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  YALEMOJI_RETURN_KEY,
  YALEMOJI_STORAGE_KEY,
  clearYalemojiCache,
  isYalemojiConfirmed,
  markYalemojiVisit,
  subscribeYalemoji,
  toYalemojiAvatar,
} from '../yalemojiCache';

// Synthetic netids and asset paths only.
const avatar = (version: number) => ({
  version,
  png_url: `https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/${version}/avatar.png`,
  svg_url: `https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/${version}/avatar.svg`,
  background_url: `https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/${version}/bg.svg`,
});

const respondWith = (body: unknown, status = 200) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(body), { status }));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.stubEnv('VITE_APP_SERVER', 'https://api.example.test');
});

afterEach(() => {
  clearYalemojiCache();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
});

describe('yalemoji cache', () => {
  it('fetches at once when nothing is cached, from the y/labs API with credentials', async () => {
    const fetch = respondWith({ netid: 'zz999', yalemoji: avatar(1) });
    const listener = vi.fn();

    subscribeYalemoji('zz999', listener);
    await flush();

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/users/me/yalemoji');
    expect(init).toMatchObject({ credentials: 'include', cache: 'no-store' });
    expect(listener).toHaveBeenLastCalledWith(avatar(1));
    expect(JSON.parse(localStorage.getItem(YALEMOJI_STORAGE_KEY) || '{}')).toEqual({
      netid: 'zz999',
      avatar: avatar(1),
    });
  });

  it('shares one request between subscribers', async () => {
    const fetch = respondWith({ netid: 'zz999', yalemoji: avatar(1) });
    const first = vi.fn();
    const second = vi.fn();

    subscribeYalemoji('zz999', first);
    subscribeYalemoji('zz999', second);
    await flush();

    expect(fetch).toHaveBeenCalledOnce();
    expect(second).toHaveBeenLastCalledWith(avatar(1));
  });

  it('shows a cached avatar immediately and refreshes it five seconds after load', async () => {
    vi.useFakeTimers();
    localStorage.setItem(
      YALEMOJI_STORAGE_KEY,
      JSON.stringify({ netid: 'zz999', avatar: avatar(1) }),
    );
    const fetch = respondWith({ netid: 'zz999', yalemoji: avatar(2) });
    const listener = vi.fn();

    subscribeYalemoji('zz999', listener);
    expect(listener).toHaveBeenLastCalledWith(avatar(1));
    expect(fetch).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenLastCalledWith(avatar(2));
  });

  it('never shows an avatar cached for a different netid', () => {
    respondWith({ netid: 'yy888', yalemoji: null });
    localStorage.setItem(
      YALEMOJI_STORAGE_KEY,
      JSON.stringify({ netid: 'zz999', avatar: avatar(1) }),
    );
    const listener = vi.fn();

    subscribeYalemoji('yy888', listener);

    expect(listener).toHaveBeenCalledWith(null);
    expect(listener).not.toHaveBeenCalledWith(avatar(1));
  });

  it('ignores a response for another netid', async () => {
    respondWith({ netid: 'yy888', yalemoji: avatar(1) });
    const listener = vi.fn();

    subscribeYalemoji('zz999', listener);
    await flush();

    expect(listener).not.toHaveBeenCalledWith(avatar(1));
  });

  it('keeps the last avatar when the lookup is unavailable or the network fails', async () => {
    vi.useFakeTimers();
    localStorage.setItem(
      YALEMOJI_STORAGE_KEY,
      JSON.stringify({ netid: 'zz999', avatar: avatar(1) }),
    );
    respondWith({ error: 'Yalemoji lookup unavailable' }, 503);
    const listener = vi.fn();

    subscribeYalemoji('zz999', listener);
    await vi.advanceTimersByTimeAsync(5000);

    expect(listener).toHaveBeenLastCalledWith(avatar(1));
    expect(listener).not.toHaveBeenCalledWith(null);
  });

  it('confirms "no avatar" only after the API answers, never on an unavailable lookup', async () => {
    const unavailable = respondWith({ error: 'Yalemoji lookup unavailable' }, 503);
    subscribeYalemoji('zz999', vi.fn());
    expect(isYalemojiConfirmed('zz999')).toBe(false);
    await flush();
    expect(unavailable).toHaveBeenCalledTimes(1);
    expect(isYalemojiConfirmed('zz999')).toBe(false);

    clearYalemojiCache();
    vi.restoreAllMocks();
    respondWith({ netid: 'zz999', yalemoji: null });
    const confirmedAtCall: boolean[] = [];
    const listener = vi.fn(() => {
      confirmedAtCall.push(isYalemojiConfirmed('zz999'));
    });
    subscribeYalemoji('ZZ999', listener);
    await flush();
    await flush();

    expect(listener).toHaveBeenLastCalledWith(null);
    // The listener call that delivers the answer already sees it confirmed.
    expect(confirmedAtCall).toEqual([false, true]);
    expect(isYalemojiConfirmed(' zz999 ')).toBe(true);

    markYalemojiVisit();
    expect(isYalemojiConfirmed('zz999')).toBe(false);
  });

  it('refreshes when the student comes back from Yalemoji', async () => {
    const fetch = respondWith({ netid: 'zz999', yalemoji: null });
    const listener = vi.fn();
    subscribeYalemoji('zz999', listener);
    await flush();
    expect(listener).toHaveBeenLastCalledWith(null);

    markYalemojiVisit();
    expect(sessionStorage.getItem(YALEMOJI_RETURN_KEY)).toBe('true');
    fetch.mockImplementation(
      async () => new Response(JSON.stringify({ netid: 'zz999', yalemoji: avatar(4) })),
    );
    window.dispatchEvent(new Event('focus'));
    await flush();

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(avatar(4));
    expect(sessionStorage.getItem(YALEMOJI_RETURN_KEY)).toBeNull();
  });

  it('does not refresh on focus without a Yalemoji visit', async () => {
    const fetch = respondWith({ netid: 'zz999', yalemoji: null });
    subscribeYalemoji('zz999', vi.fn());
    await flush();

    window.dispatchEvent(new Event('focus'));
    await flush();

    expect(fetch).toHaveBeenCalledOnce();
  });

  it('forgets everything on sign-out, so the next account starts clean', async () => {
    respondWith({ netid: 'zz999', yalemoji: avatar(1) });
    subscribeYalemoji('zz999', vi.fn());
    await flush();
    markYalemojiVisit();

    clearYalemojiCache();

    expect(localStorage.getItem(YALEMOJI_STORAGE_KEY)).toBeNull();
    expect(sessionStorage.getItem(YALEMOJI_RETURN_KEY)).toBeNull();
  });

  it('drops a response that lands after sign-out', async () => {
    let answer: (response: Response) => void = () => {};
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    );
    const listener = vi.fn();
    subscribeYalemoji('zz999', listener);

    clearYalemojiCache();
    answer(new Response(JSON.stringify({ netid: 'zz999', yalemoji: avatar(1) })));
    await flush();

    expect(listener).not.toHaveBeenCalledWith(avatar(1));
    expect(localStorage.getItem(YALEMOJI_STORAGE_KEY)).toBeNull();
  });
});

describe('toYalemojiAvatar', () => {
  it('keeps only the four public fields of a well-formed avatar', () => {
    expect(toYalemojiAvatar({ ...avatar(3), extra: 'x' })).toEqual(avatar(3));
  });

  it('refuses non-https assets and bad versions', () => {
    expect(
      toYalemojiAvatar({ ...avatar(3), png_url: 'http://example.test/a.png' }),
    ).toBeUndefined();
    expect(toYalemojiAvatar({ ...avatar(3), png_url: 'javascript:alert(1)' })).toBeUndefined();
    expect(toYalemojiAvatar({ ...avatar(3), version: 0 })).toBeUndefined();
  });

  it('re-serializes an asset url so it cannot close a CSS url()', () => {
    const result = toYalemojiAvatar({
      ...avatar(3),
      background_url: 'https://storage.googleapis.com/yalemoji-avatars/a"b).svg',
    });
    expect(result?.background_url).not.toContain('"');
  });
});
