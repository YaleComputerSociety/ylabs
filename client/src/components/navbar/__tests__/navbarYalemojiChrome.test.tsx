import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import AppsDropdown, { YCS_APPS } from '../AppsDropdown';
import ThemeToggle from '../ThemeToggle';
import { THEME_STORAGE_KEY } from '../../../utils/theme';

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('ThemeToggle', () => {
  it('switches theme on <html>, persists it, and reports its pressed state', async () => {
    render(<ThemeToggle />);

    const toDark = screen.getByRole('button', { name: 'Switch to dark mode' });
    expect(toDark.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(toDark);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    const toLight = await screen.findByRole('button', { name: 'Switch to light mode' });
    expect(toLight.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(toLight);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});

describe('AppsDropdown', () => {
  const openLauncher = () => {
    render(
      <MemoryRouter>
        <AppsDropdown />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Yale apps' }));
    return screen.getByRole('navigation', { name: 'y/cs apps' });
  };

  it('lists every y/cs app, each opening in a new tab', () => {
    const grid = openLauncher();
    const links = within(grid).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual(YCS_APPS.map((app) => app.name));
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
    expect(screen.getByText(/is a/).textContent).toBe('y/labs is a y/cs product');
  });

  it('opens Yalemoji with the y/labs referral and the active theme, and marks the visit', () => {
    document.documentElement.dataset.theme = 'dark';
    const grid = openLauncher();
    const yalemoji = within(grid).getByRole('link', { name: 'Yalemoji' });

    expect(yalemoji.getAttribute('href')).toBe('https://yalemoji.com/?ref=ylabs&mode=dark');
    window.addEventListener('click', (event) => event.preventDefault(), { once: true });
    fireEvent.click(yalemoji);
    expect(sessionStorage.getItem('ylabs:yalemoji-return')).toBe('true');
  });
});
