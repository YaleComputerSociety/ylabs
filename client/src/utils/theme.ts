/**
 * Light and dark mode for the whole client.
 *
 * The active theme lives on `<html data-theme>`, which is what every `--yr-*` token in
 * `index.css` keys off. `public/assets/theme-init.js` applies the saved choice before the bundle
 * loads, so a dark-mode reader never sees a light flash; this module owns every change
 * after that. localStorage is per origin, so this choice does not follow a student to
 * another y/cs product; each product passes its theme to Yalemoji explicitly instead.
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

/** Must match the key in `public/assets/theme-init.js`. */
export const THEME_STORAGE_KEY = 'ylabs:theme';

export const currentTheme = (): Theme =>
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
    ? 'dark'
    : 'light';

export const storedTheme = (): Theme => {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const applyTheme = (theme: Theme): void => {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The theme still applies for this page when storage is unavailable.
  }
};

export const subscribeToTheme = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};

/** The active theme, kept in step with `<html data-theme>` however it changes. */
export const useTheme = (): Theme =>
  useSyncExternalStore(subscribeToTheme, currentTheme, () => 'light');
