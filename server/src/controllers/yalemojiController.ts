/**
 * The signed-in account holder's own Yalemoji avatar.
 */
import { Request, Response } from 'express';
import { getYalemojiAvatar, yalemojiNetid } from '../services/yalemojiService';

const sessionNetid = (request: Request): unknown => {
  const currentUser = request.user as { netId?: unknown } | undefined;
  return currentUser?.netId;
};

/**
 * Answers `{ netid, yalemoji }`, where `yalemoji` is the avatar or `null` when the person
 * has none. The netid comes only from the session, never from the request, so one person
 * can never ask for another person's avatar through this route.
 *
 * An unavailable lookup answers 503 rather than `yalemoji: null`, so the client keeps
 * whatever avatar it last confirmed instead of offering to create a new one.
 */
export const getOwnYalemoji = async (request: Request, response: Response) => {
  response.setHeader('Cache-Control', 'no-store, private, max-age=0');
  const netid = yalemojiNetid(sessionNetid(request));
  const yalemoji = netid ? await getYalemojiAvatar(netid) : undefined;
  if (!netid || yalemoji === undefined) {
    return response.status(503).json({ error: 'Yalemoji lookup unavailable' });
  }
  return response.status(200).json({ netid, yalemoji });
};
