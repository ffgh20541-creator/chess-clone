import { Router, type Request, type Response } from 'express';
import { prisma } from '../db.js';
import { authRequired, type AuthedRequest } from './middleware.js';

export const usersRouter = Router();

/** GET /api/users/me — профиль текущего пользователя. */
usersRouter.get('/me', authRequired, async (req: Request, res: Response) => {
  const auth = (req as AuthedRequest).user!;
  const user = await prisma.user.findUnique({ where: { id: auth.id } });
  if (!user) {
    res.status(404).json({ error: 'Пользователь не найден' });
    return;
  }
  res.json({
    id: user.id,
    username: user.username,
    rating: user.rating,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
  });
});
