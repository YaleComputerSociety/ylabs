/**
 * Document-lived cache of the signed-in student's Yalemoji avatar.
 *
 * Ported from the y/cs reference (YaleComputerSociety/Yalies, `hooks/yalemojiCache.ts`):
 * - a cached avatar renders immediately, then refreshes once, five seconds after load;
 * - with nothing cached, the first subscriber fetches at once;
 * - every subscriber shares one entry and one in-flight request;
 * - a failed or unavailable lookup keeps the last avatar rather than clearing it;
 * - returning from a Yalemoji tab refreshes, so a newly saved avatar shows without a reload.
 *
 * The browser only ever talks to the y/labs API, which holds the Yalemoji key.
 */
import { buildApiUrl } from './apiBaseUrl';

export interface YalemojiAvatar {
  version: number;
  png_url: string;
  svg_url: string;
  background_url: string;
}

type Listener = (avatar: YalemojiAvatar | null) => void;

interface Entry {
  avatar: YalemojiAvatar | null;
  /** True once the server has answered for this document, so `null` is a real "none". */
  confirmed: boolean;
  listeners: Set<Listener>;
  inflight?: Promise<void>;
  cancelDelay?: () => void;
}

export const YALEMOJI_STORAGE_KEY = 'ylabs:yalemoji';
export const YALEMOJI_RETURN_KEY = 'ylabs:yalemoji-return';
export const YALEMOJI_ENDPOINT = '/users/me/yalemoji';
export const YALEMOJI_REFRESH_DELAY_MS = 5000;

const entries = new Map<string, Entry>();
let returningFromYalemoji = false;
let listeningForReturn = false;

const httpsUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The four public fields, with each asset URL re-serialized by the URL parser, so a value
 * placed in a CSS `url("...")` can never carry a raw quote. Anything else is `undefined`.
 */
export const toYalemojiAvatar = (value: unknown): YalemojiAvatar | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const avatar = value as Partial<Record<keyof YalemojiAvatar, unknown>>;
  const png_url = httpsUrl(avatar.png_url);
  const svg_url = httpsUrl(avatar.svg_url);
  const background_url = httpsUrl(avatar.background_url);
  if (
    typeof avatar.version !== 'number' ||
    !Number.isSafeInteger(avatar.version) ||
    avatar.version < 1 ||
    !png_url ||
    !svg_url ||
    !background_url
  ) {
    return undefined;
  }
  return { version: avatar.version, png_url, svg_url, background_url };
};

const sameNetid = (left: unknown, right: string) =>
  typeof left === 'string' && left.trim().toLowerCase() === right.trim().toLowerCase();

/** A stored avatar is only trusted for the netid it was stored under. */
const readCachedAvatar = (netid: string): YalemojiAvatar | null => {
  try {
    const cached = JSON.parse(window.localStorage.getItem(YALEMOJI_STORAGE_KEY) || 'null');
    if (!sameNetid(cached?.netid, netid)) return null;
    return toYalemojiAvatar(cached?.avatar) ?? null;
  } catch {
    return null;
  }
};

const notify = (entry: Entry) => entry.listeners.forEach((listener) => listener(entry.avatar));

const refresh = (netid: string, entry: Entry): Promise<void> => {
  entry.cancelDelay?.();
  if (entry.inflight) return entry.inflight;
  entry.inflight = (async () => {
    try {
      const response = await fetch(buildApiUrl(YALEMOJI_ENDPOINT), {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!response.ok) return;
      const result = (await response.json()) as { netid?: unknown; yalemoji?: unknown };
      // A response for anyone other than the current subscriber, or after a sign-out
      // cleared the cache, must never land.
      if (!sameNetid(result.netid, netid) || entries.get(netid) !== entry) return;
      const avatar = result.yalemoji === null ? null : toYalemojiAvatar(result.yalemoji);
      if (avatar === undefined) return;
      entry.avatar = avatar;
      entry.confirmed = true;
      try {
        window.localStorage.setItem(
          YALEMOJI_STORAGE_KEY,
          JSON.stringify({ netid, avatar: entry.avatar }),
        );
      } catch {
        // The in-memory entry still serves this document.
      }
      notify(entry);
    } catch {
      // Keep the last avatar through network failures.
    } finally {
      entry.inflight = undefined;
    }
  })();
  return entry.inflight;
};

const refreshOnReturn = () => {
  if (document.visibilityState === 'hidden') return;
  const active = Array.from(entries).filter(([, entry]) => entry.listeners.size > 0);
  if (active.length === 0) return;
  try {
    returningFromYalemoji ||= window.sessionStorage.getItem(YALEMOJI_RETURN_KEY) === 'true';
  } catch {
    // The in-memory flag still works without storage.
  }
  if (!returningFromYalemoji) return;
  returningFromYalemoji = false;
  try {
    window.sessionStorage.removeItem(YALEMOJI_RETURN_KEY);
  } catch {
    // Storage may be disabled.
  }
  active.forEach(([netid, entry]) => void refresh(netid, entry));
};

/** Call when the student opens Yalemoji, so coming back refreshes the avatar. */
export const markYalemojiVisit = (): void => {
  returningFromYalemoji = true;
  entries.forEach((entry) => {
    // A visit invalidates a confirmed "no avatar"; only a new answer can confirm it again.
    entry.confirmed = false;
  });
  try {
    window.sessionStorage.setItem(YALEMOJI_RETURN_KEY, 'true');
  } catch {
    // The in-memory flag covers the new-tab case.
  }
};

/** Forget every avatar, in memory and in storage. Call on sign-out. */
export const clearYalemojiCache = (): void => {
  entries.forEach((entry) => entry.cancelDelay?.());
  entries.clear();
  returningFromYalemoji = false;
  try {
    window.localStorage.removeItem(YALEMOJI_STORAGE_KEY);
    window.sessionStorage.removeItem(YALEMOJI_RETURN_KEY);
  } catch {
    // Storage may be disabled.
  }
};

const scheduleDelayedRefresh = (netid: string, entry: Entry) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    const navigation = performance.getEntriesByType?.('navigation')[0] as
      PerformanceNavigationTiming | undefined;
    const elapsed = navigation?.loadEventEnd ? performance.now() - navigation.loadEventEnd : 0;
    timer = setTimeout(
      () => void refresh(netid, entry),
      Math.max(0, YALEMOJI_REFRESH_DELAY_MS - elapsed),
    );
  };
  entry.cancelDelay = () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener('load', schedule);
    entry.cancelDelay = undefined;
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
};

/**
 * True once the y/labs API has answered for `netid` in this document. A `null` avatar
 * means "none" only when this is true; before an answer, or when the lookup is
 * unavailable, `null` only means "not known". Read it inside a listener: every listener
 * call follows any change to it.
 */
export const isYalemojiConfirmed = (netid: string): boolean =>
  entries.get(netid.trim().toLowerCase())?.confirmed === true;

/**
 * Subscribe to the avatar for `netid`. The listener is called at once with whatever is
 * cached, then again whenever the avatar changes. Returns the unsubscribe function.
 */
export const subscribeYalemoji = (netid: string, listener: Listener): (() => void) => {
  if (!listeningForReturn) {
    window.addEventListener('focus', refreshOnReturn);
    window.addEventListener('pageshow', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshOnReturn);
    listeningForReturn = true;
  }
  const key = netid.trim().toLowerCase();
  let entry = entries.get(key);
  const isNew = !entry;
  if (!entry) {
    entry = { avatar: readCachedAvatar(key), confirmed: false, listeners: new Set() };
    entries.set(key, entry);
  }
  const current = entry;
  current.listeners.add(listener);
  listener(current.avatar);
  refreshOnReturn();
  if (isNew && !current.inflight) {
    if (current.avatar) scheduleDelayedRefresh(key, current);
    else void refresh(key, current);
  }
  // A delayed refresh survives an unmount during navigation.
  return () => {
    current.listeners.delete(listener);
  };
};
