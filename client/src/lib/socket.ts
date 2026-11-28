import { io, type Socket } from 'socket.io-client';

/**
 * Единственный socket.io-клиент приложения.
 * Подключение ленивое (autoConnect: false): реально установим его
 * на Шаге 4 — при входе в онлайн-игру.
 *
 * URL не указан: соединение идёт на тот же origin, а Vite в dev-режиме
 * проксирует /socket.io на сервер (см. vite.config.ts).
 */
let socket: Socket | null = null;

export function getSocket(): Socket {
  socket ??= io({
    autoConnect: false,
    auth: { token: localStorage.getItem('chess.token') },
  });
  return socket;
}

/** Токен авторизации (появится на Шаге 5). */
export const TOKEN_KEY = 'chess.token';
