/**
 * Yalemoji avatar lookup for the signed-in account holder.
 *
 * Mirrors the y/cs reference integration (YaleComputerSociety/Yalies, `yalemojiAvatar.ts`).
 * Only this server ever sends the y/labs Yalemoji app key. The browser receives the
 * four public avatar fields, which are opaque `https` asset URLs plus a version.
 *
 * The avatar is decoration, never a dependency: every failure here resolves rather than
 * throws, so a Yalemoji outage cannot affect sign-in or any page.
 */
import { isDevelopment } from '../utils/environment';
import { normalizedYaleNetid } from '../utils/yaleNetid';

export const DEFAULT_YALEMOJI_API_URL = 'https://www.yalemoji.com';
export const YALEMOJI_TIMEOUT_MS = 3_000;

export interface YalemojiAvatar {
  version: number;
  png_url: string;
  svg_url: string;
  background_url: string;
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

const yalemojiApiKey = (): string => String(process.env.YALEMOJI_API_KEY || '').trim();

const isHttpsAssetUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};

/**
 * The API origin is operator configuration, never request data. Remote origins must be
 * `https`; plain `http` is allowed only for a loopback Yalemoji during local development.
 */
export const yalemojiApiOrigin = (env: NodeJS.ProcessEnv = process.env): URL => {
  const origin = new URL(String(env.YALEMOJI_API_URL || '').trim() || DEFAULT_YALEMOJI_API_URL);
  const localDevelopmentHttp =
    origin.protocol === 'http:' && LOCAL_HOSTNAMES.has(origin.hostname) && isDevelopment(env);
  if (
    origin.username ||
    origin.password ||
    (origin.protocol !== 'https:' && !localDevelopmentHttp)
  ) {
    throw new Error('Invalid Yalemoji API URL');
  }
  return origin;
};

/** A Yalemoji netid starts with a letter, and the upstream path is keyed in lower case. */
export const yalemojiNetid = (value: unknown): string | undefined => {
  const netid = normalizedYaleNetid(value);
  return /^[a-z][a-z0-9]*$/.test(netid) ? netid : undefined;
};

/** Returns exactly the four public fields, or undefined for anything malformed. */
export const parseYalemojiAvatar = (value: unknown): YalemojiAvatar | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const avatar = value as Partial<Record<keyof YalemojiAvatar, unknown>>;
  if (
    typeof avatar.version !== 'number' ||
    !Number.isSafeInteger(avatar.version) ||
    avatar.version < 1 ||
    !isHttpsAssetUrl(avatar.png_url) ||
    !isHttpsAssetUrl(avatar.svg_url) ||
    !isHttpsAssetUrl(avatar.background_url)
  ) {
    return undefined;
  }
  return {
    version: avatar.version,
    png_url: avatar.png_url,
    svg_url: avatar.svg_url,
    background_url: avatar.background_url,
  };
};

/**
 * `null` means Yalemoji answered that this person has no avatar.
 * `undefined` means the lookup could not be made or could not be trusted: no key, an
 * invalid netid, a non-404 error status, a timeout, a redirect, or a malformed body.
 * Keeping the two apart lets the client keep a cached avatar through an outage instead
 * of treating the outage as "no avatar" and offering to create one.
 */
export async function getYalemojiAvatar(
  sessionNetid: unknown,
): Promise<YalemojiAvatar | null | undefined> {
  const key = yalemojiApiKey();
  const netid = yalemojiNetid(sessionNetid);
  if (!key || !netid) return undefined;

  try {
    const response = await fetch(
      new URL(`/api/v1/users/${encodeURIComponent(netid)}`, yalemojiApiOrigin()),
      {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(YALEMOJI_TIMEOUT_MS),
        redirect: 'error',
      },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Yalemoji status ${response.status}`);
    const body = (await response.json()) as { avatar?: unknown } | null;
    const avatar = parseYalemojiAvatar(body?.avatar);
    if (!avatar) throw new Error('Invalid Yalemoji avatar response');
    return avatar;
  } catch {
    // Neither the key, the netid, nor the upstream error text reaches the log.
    console.warn('[Yalemoji] Avatar lookup unavailable; using initials.');
    return undefined;
  }
}
