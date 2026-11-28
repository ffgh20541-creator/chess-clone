import type { NextFunction, Request, Response } from 'express';
import { verifyToken, type TokenUser } from '../auth.js';

/** Запрос с проверенным JWT (используется в роутах через приведение типа). */
export interface AuthedRequest extends Request {
  user?: TokenUser;
}

/** Проверяет заголовок Authorization: Bearer <token>. */
export function authRequired(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Требуется авторизация' });
    return;
  }
  (req as AuthedRequest).user = user;
  next();
}
