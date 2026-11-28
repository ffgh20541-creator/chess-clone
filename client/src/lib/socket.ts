import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/online';

export const TOKEN_KEY = 'chess.token';
export const ROOM_KEY = 'chess.room';

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

/**
 * Единственный socket.io-клиент приложения.
 * Без VITE_SERVER_URL соединение идёт на тот же origin:
 * в dev-режиме Vite проксирует /socket.io на сервер (см. vite.config.ts),
 * в production клиент раздаётся самим сервером.
 */
export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (!socket) {
    const url = import.meta.env.VITE_SERVER_URL as string | undefined;
    socket = io(url, {
      autoConnect: false,
      auth: { token: localStorage.getItem(TOKEN_KEY) },
    });
  }
  return socket;
}

/** Перечитывает JWT (после входа/выхода) и переподключает сокет. */
export function refreshSocketAuth(): void {
  if (!socket) return;
  socket.auth = { token: localStorage.getItem(TOKEN_KEY) };
  if (socket.connected) {
    socket.disconnect().connect();
  }
}
