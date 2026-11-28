import { Router, type Request, type Response } from 'express';
import { prisma } from '../db.js';
import { authRequired, type AuthedRequest } from './middleware.js';

export const gamesRouter = Router();

/** GET /api/games/mine — история моих партий. */
gamesRouter.get('/mine', authRequired, async (req: Request, res: Response) => {
  const auth = (req as AuthedRequest).user!;
  const games = await prisma.game.findMany({
    where: { OR: [{ whiteId: auth.id }, { blackId: auth.id }], status: 'finished' },
    orderBy: { endedAt: 'desc' },
    take: 30,
    include: {
      white: { select: { username: true } },
      black: { select: { username: true } },
    },
  });
  res.json(
    games.map((g) => ({
      id: g.id,
      result: g.result,
      reason: g.reason,
      timeControl: g.timeControl,
      white: g.white.username,
      black: g.black.username,
      myColor: g.whiteId === auth.id ? 'w' : 'b',
      myDelta: g.whiteId === auth.id ? g.whiteRatingDelta : g.blackRatingDelta,
      endedAt: g.endedAt,
    })),
  );
});

/** GET /api/games/:id — партия в PGN (для анализа). */
gamesRouter.get('/:id', async (req: Request, res: Response) => {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      white: { select: { username: true } },
      black: { select: { username: true } },
    },
  });
  if (!game) {
    res.status(404).json({ error: 'Партия не найдена' });
    return;
  }
  res.json({
    id: game.id,
    pgn: game.pgn,
    result: game.result,
    reason: game.reason,
    timeControl: game.timeControl,
    white: { username: game.white.username, ratingBefore: game.whiteRatingBefore },
    black: { username: game.black.username, ratingBefore: game.blackRatingBefore },
    whiteRatingDelta: game.whiteRatingDelta,
    blackRatingDelta: game.blackRatingDelta,
    endedAt: game.endedAt,
  });
});
