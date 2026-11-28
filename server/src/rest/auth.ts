import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { signToken } from '../auth.js';

export const authRouter = Router();

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function publicUser(u: {
  id: string;
  username: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}) {
  return {
    id: u.id,
    username: u.username,
    rating: u.rating,
    wins: u.wins,
    losses: u.losses,
    draws: u.draws,
  };
}

/** POST /api/auth/register */
authRouter.post('/register', async (req: Request, res: Response) => {
  const { username, password } = (req.body ?? {}) as { username?: string; password?: string };
  if (!username || !USERNAME_RE.test(username)) {
    res.status(400).json({ error: 'Имя пользователя: 3–20 символов (латиница, цифры, _)' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: 'Пароль: минимум 6 символов' });
    return;
  }
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    res.status(409).json({ error: 'Это имя уже занято' });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { username, passwordHash } });
  res.json({ token: signToken({ id: user.id, username: user.username }), user: publicUser(user) });
});

/** POST /api/auth/login */
authRouter.post('/login', async (req: Request, res: Response) => {
  const { username, password } = (req.body ?? {}) as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: 'Введите имя и пароль' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: 'Неверное имя или пароль' });
    return;
  }
  res.json({ token: signToken({ id: user.id, username: user.username }), user: publicUser(user) });
});
