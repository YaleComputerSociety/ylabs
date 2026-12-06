import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

const getYalemojiAvatar = vi.fn();
vi.mock('../../services/yalemojiService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/yalemojiService')>()),
  getYalemojiAvatar: (netid: unknown) => getYalemojiAvatar(netid),
}));

const { getOwnYalemoji } = await import('../yalemojiController');
const router = (await import('../../routes/users')).default;

const avatar = {
  version: 2,
  png_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/avatar.png',
  svg_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/avatar.svg',
  background_url: 'https://storage.googleapis.com/yalemoji-avatars/avatars/opaque/2/background.svg',
};

const call = async (user: unknown, query: Record<string, unknown> = {}) => {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  await getOwnYalemoji(
    { user, query, params: query } as unknown as Request,
    res as unknown as Response,
  );
  return res;
};

describe('GET /api/users/me/yalemoji', () => {
  afterEach(() => getYalemojiAvatar.mockReset());

  it('is mounted behind isAuthenticated', () => {
    const layer = (router as any).stack.find((entry: any) => entry.route?.path === '/me/yalemoji');
    expect(layer?.route?.methods?.get).toBe(true);
    const names = layer.route.stack.map((entry: any) => entry.handle?.name);
    expect(names).toEqual(['isAuthenticated', 'getOwnYalemoji']);
  });

  it('answers the session netid and avatar, never cacheable', async () => {
    getYalemojiAvatar.mockResolvedValue(avatar);
    const res = await call({ netId: 'ZZ999' });
    expect(getYalemojiAvatar).toHaveBeenCalledWith('zz999');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ netid: 'zz999', yalemoji: avatar });
    expect(res.headers['Cache-Control']).toMatch(/no-store/);
  });

  it('answers yalemoji null when the person has no avatar', async () => {
    getYalemojiAvatar.mockResolvedValue(null);
    const res = await call({ netId: 'zz999' });
    expect(res.body).toEqual({ netid: 'zz999', yalemoji: null });
  });

  it('answers 503 when the lookup is unavailable, so the client keeps its last avatar', async () => {
    getYalemojiAvatar.mockResolvedValue(undefined);
    const res = await call({ netId: 'zz999' });
    expect(res.statusCode).toBe(503);
    expect(res.body).not.toHaveProperty('yalemoji');
  });

  it('ignores any netid the caller supplies', async () => {
    getYalemojiAvatar.mockResolvedValue(null);
    await call({ netId: 'zz999' }, { netid: 'yy888', netId: 'yy888' });
    expect(getYalemojiAvatar).toHaveBeenCalledWith('zz999');
  });
});
