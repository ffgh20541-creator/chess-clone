import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me';

export interface TokenUser {
  id: string;
  username: string;
}

/** Подписывает JWT на 30 дней. */
export function signToken(user: TokenUser): string {
  return jwt.sign(user, SECRET, { expiresIn: '30d' });
}

/** Проверяет JWT; возвращает пользователя или null. */
export function verifyToken(token: string | null | undefined): TokenUser | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SECRET) as TokenUser & { iat?: number };
    if (typeof payload.id !== 'string' || typeof payload.username !== 'string') return null;
    return { id: payload.id, username: payload.username };
  } catch {
    return null;
  }
}
