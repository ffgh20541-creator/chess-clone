/**
 * Общие типы онлайн-режима: события Socket.io и структуры данных.
 * Зеркальная копия контракта хранится в client/src/types/online.ts.
 */

export type Side = 'w' | 'b';
export type PieceColorName = 'white' | 'black';

export const TIME_CONTROLS = [
  { id: '1+0', baseSec: 60, incSec: 0 },
  { id: '3+0', baseSec: 180, incSec: 0 },
  { id: '3+2', baseSec: 180, incSec: 2 },
  { id: '10+0', baseSec: 600, incSec: 0 },
] as const;

export function findTimeControl(id: string) {
  return TIME_CONTROLS.find((tc) => tc.id === id);
}

export interface PlayerPayload {
  name: string;
  rating: number | null;
  userId: string | null;
}

export interface MovePayload {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
  san: string;
  color: Side;
  captured?: string;
  fenAfter: string;
}

export interface ClocksPayload {
  whiteMs: number;
  blackMs: number;
  running: Side | null;
  serverNow: number;
}

export interface OutcomePayload {
  result: '1-0' | '0-1' | '1/2-1/2';
  reason: string;
  winner: PieceColorName | null;
}

export interface ChatMessagePayload {
  from: string;
  color: Side | 'system';
  text: string;
  at: number;
}

export interface GameStartPayload {
  roomId: string;
  gameId: string | null;
  status: 'active' | 'finished';
  timeControlId: string;
  timeControl: { baseSec: number; incSec: number };
  fen: string;
  history: MovePayload[];
  clocks: ClocksPayload;
  white: PlayerPayload;
  black: PlayerPayload;
  outcome: OutcomePayload | null;
  drawOfferBy: Side | null;
  youAre: Side;
}

export interface RatingPayload {
  whiteDelta: number;
  blackDelta: number;
  gameId: string | null;
}

export interface Ack {
  ok: boolean;
  error?: string;
}

export interface ClientToServerEvents {
  'queue:join': (tcId: string, ack: (res: Ack) => void) => void;
  'queue:leave': () => void;
  'room:create': (tcId: string, ack: (res: Ack & { roomId?: string }) => void) => void;
  'room:join': (roomId: string, ack: (res: Ack) => void) => void;
  resume: (roomId: string) => void;
  'game:move': (
    roomId: string,
    move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' },
  ) => void;
  'game:resign': (roomId: string) => void;
  'game:draw:offer': (roomId: string) => void;
  'game:draw:answer': (roomId: string, accept: boolean) => void;
  'game:chat': (roomId: string, text: string) => void;
  'game:rematch:offer': (roomId: string) => void;
  'game:rematch:answer': (roomId: string, accept: boolean) => void;
  'game:abort': (roomId: string) => void;
}

export interface ServerToClientEvents {
  'game:start': (payload: GameStartPayload) => void;
  'game:move': (roomId: string, move: MovePayload, fen: string, clocks: ClocksPayload) => void;
  'game:over': (roomId: string, outcome: OutcomePayload, rating: RatingPayload | null) => void;
  'game:clock': (roomId: string, clocks: ClocksPayload) => void;
  'game:draw:offered': (roomId: string, by: Side) => void;
  'game:draw:declined': (roomId: string, by: Side) => void;
  'game:chat': (roomId: string, msg: ChatMessagePayload) => void;
  'game:opponent:offline': (roomId: string, offline: boolean) => void;
  'game:rematch:offered': (roomId: string, by: Side) => void;
  'error:msg': (message: string) => void;
}
