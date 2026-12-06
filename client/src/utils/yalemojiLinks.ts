/**
 * The three Yalemoji destinations a y/cs product links to.
 *
 * `ref` attributes the visit to y/labs. Confirm the identifier with the Yalemoji team
 * before launch; Yalies uses `ref=yalies`. `mode` is added at click time by
 * `YalemojiLink`, from the active theme.
 */
export const YALEMOJI_REF = 'ylabs';

export const YALEMOJI_HOME_URL = `https://yalemoji.com?ref=${YALEMOJI_REF}`;
export const YALEMOJI_EDITOR_URL = `https://yalemoji.com/editor?ref=${YALEMOJI_REF}`;
export const YALEMOJI_CREATE_URL = `https://yalemoji.com/create?ref=${YALEMOJI_REF}`;

export const withYalemojiMode = (href: string, mode: 'light' | 'dark'): string => {
  const url = new URL(href);
  url.searchParams.set('mode', mode);
  return url.toString();
};
