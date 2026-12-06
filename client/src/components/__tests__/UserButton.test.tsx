import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import UserContext from '../../contexts/UserContext';
import UserButton from '../UserButton';
import { YALEMOJI_STORAGE_KEY, clearYalemojiCache } from '../../utils/yalemojiCache';

const originalLocation = window.location;

const renderUserButton = () =>
  render(
    <MemoryRouter>
      <UserContext.Provider
        value={
          {
            user: { netId: 'abc123', userType: 'student' },
            isAuthenticated: true,
            isLoading: false,
            refreshUser: vi.fn(),
          } as any
        }
      >
        <UserButton />
      </UserContext.Provider>
    </MemoryRouter>,
  );

beforeEach(() => {
  // No test reaches the network; a test that cares about the avatar answers for itself.
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async () => new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 }),
  );
});

afterEach(() => {
  cleanup();
  clearYalemojiCache();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-theme');
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllEnvs();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('UserButton', () => {
  it('navigates logout through the safe API URL builder', () => {
    vi.stubEnv('VITE_APP_SERVER', 'https://api.example.test/api');
    const locationMock = {
      ...originalLocation,
      pathname: '/programs',
      origin: 'https://app.example.test',
      href: 'https://app.example.test/programs',
    };
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: locationMock,
    });

    renderUserButton();

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('menuitem', { name: /logout/i }));

    expect(window.location.href).toBe('https://api.example.test/api/logout');
    expect(sessionStorage.getItem('logoutReturnPath')).toBe('/programs');
    expect(localStorage.getItem('logoutReturnPath')).toBeNull();
  });

  it('does not persist oversized logout return paths', () => {
    vi.stubEnv('VITE_APP_SERVER', 'https://api.example.test/api');
    const locationMock = {
      ...originalLocation,
      pathname: `/${'a'.repeat(2048)}`,
      origin: 'https://app.example.test',
      href: `https://app.example.test/${'a'.repeat(2048)}`,
    };
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: locationMock,
    });

    renderUserButton();

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('menuitem', { name: /logout/i }));

    expect(window.location.href).toBe('https://api.example.test/api/logout');
    expect(sessionStorage.getItem('logoutReturnPath')).toBeNull();
  });
});

const syntheticAvatar = {
  version: 2,
  png_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/avatar.png',
  svg_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/avatar.svg',
  background_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/bg.svg',
};

const answerYalemoji = (yalemoji: unknown) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify({ netid: 'abc123', yalemoji })));

describe('UserButton Yalemoji', () => {
  it('shows the Yalemoji over its own background, and a larger one in the menu', async () => {
    answerYalemoji(syntheticAvatar);
    renderUserButton();

    const button = screen.getByRole('button', { name: 'Open user menu' });
    await waitFor(() => expect(button.querySelector('img')).not.toBeNull());
    expect(button.querySelector('img')?.getAttribute('src')).toBe(syntheticAvatar.png_url);
    expect(getComputedStyle(button.querySelector('.yr-avatar-tile')!).backgroundImage).toContain(
      syntheticAvatar.background_url,
    );

    fireEvent.click(button);
    const edit = screen.getByRole('menuitem', { name: 'Edit your Yalemoji' });
    expect(within(edit).getByAltText('Your Yalemoji').getAttribute('src')).toBe(
      syntheticAvatar.png_url,
    );
    expect(edit.getAttribute('href')).toBe('https://yalemoji.com/editor?ref=ylabs&mode=light');
    expect(edit.getAttribute('target')).toBe('_blank');
    expect(edit.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.queryByText('Make your Yalemoji')).toBeNull();
  });

  it('shows initials and offers to make a Yalemoji when the student has none', async () => {
    const fetch = answerYalemoji(null);
    renderUserButton();
    await waitFor(() => expect(fetch).toHaveBeenCalled());

    const button = screen.getByRole('button', { name: 'Open user menu' });
    expect(button.textContent).toBe('AC');
    fireEvent.click(button);

    const create = screen.getByRole('menuitem', { name: 'Make your Yalemoji' });
    expect(create.getAttribute('href')).toBe('https://yalemoji.com/create?ref=ylabs&mode=light');
  });

  it('shows initials and offers nothing when the lookup is unavailable', async () => {
    // beforeEach answers every request with 503, the server's "lookup unavailable".
    const fetch = vi.mocked(globalThis.fetch);
    renderUserButton();
    await waitFor(() => expect(fetch).toHaveBeenCalled());

    const button = screen.getByRole('button', { name: 'Open user menu' });
    expect(button.textContent).toBe('AC');
    fireEvent.click(button);

    const menu = screen.getByRole('menu');
    expect(within(menu).getByText('AC')).toBeTruthy();
    expect(screen.queryByText('Make your Yalemoji')).toBeNull();
    expect(screen.queryByRole('menuitem', { name: /yalemoji/i })).toBeNull();
    expect(menu.querySelector('a[href*="yalemoji.com"]')).toBeNull();
    expect(screen.getByRole('menuitem', { name: /logout/i })).toBeTruthy();
  });

  it('offers nothing while the first lookup is still pending', () => {
    vi.mocked(globalThis.fetch).mockImplementation(() => new Promise<Response>(() => {}));
    renderUserButton();

    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));

    expect(screen.queryByText('Make your Yalemoji')).toBeNull();
    expect(screen.queryByRole('menuitem', { name: /yalemoji/i })).toBeNull();
  });

  it('passes dark mode to Yalemoji when dark is active', async () => {
    document.documentElement.dataset.theme = 'dark';
    answerYalemoji(null);
    renderUserButton();

    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));
    const create = await screen.findByRole('menuitem', { name: 'Make your Yalemoji' });
    expect(create.getAttribute('href')).toContain('mode=dark');
  });

  it('falls back to initials when the avatar image fails, but still offers to edit it', async () => {
    answerYalemoji(syntheticAvatar);
    renderUserButton();

    const button = screen.getByRole('button', { name: 'Open user menu' });
    await waitFor(() => expect(button.querySelector('img')).not.toBeNull());
    fireEvent.error(button.querySelector('img')!);

    expect(button.querySelector('img')).toBeNull();
    expect(button.textContent).toBe('AC');
    fireEvent.click(button);
    expect(screen.getByRole('menuitem', { name: 'Edit your Yalemoji' })).toBeTruthy();
  });

  it('marks a Yalemoji visit so the avatar refreshes on return', async () => {
    answerYalemoji(null);
    renderUserButton();
    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));

    const create = await screen.findByRole('menuitem', { name: 'Make your Yalemoji' });
    // Stop jsdom from navigating, after React has handled the click.
    window.addEventListener('click', (event) => event.preventDefault(), { once: true });
    fireEvent.click(create);

    expect(sessionStorage.getItem('ylabs:yalemoji-return')).toBe('true');
  });

  it('clears the cached avatar on logout', async () => {
    vi.stubEnv('VITE_APP_SERVER', 'https://api.example.test/api');
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        pathname: '/research',
        href: 'https://app.example.test/research',
      },
    });
    answerYalemoji(syntheticAvatar);
    renderUserButton();
    await waitFor(() => expect(localStorage.getItem(YALEMOJI_STORAGE_KEY)).not.toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /logout/i }));

    expect(localStorage.getItem(YALEMOJI_STORAGE_KEY)).toBeNull();
  });
});
