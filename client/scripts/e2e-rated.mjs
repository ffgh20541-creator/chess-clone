#!/usr/bin/env node
/**
 * Серверный e2e-тест рейтинговой онлайн-партии (Шаги 4–5):
 * два авторизованных сокета (anna и boris) → матчмейкинг → ходы → сдача →
 * проверка Эло, сохранения партии и REST-истории.
 *
 * Запуск (сервер на :3001): node scripts/e2e-rated.mjs
 */
import { io } from 'socket.io-client';

const API = 'http://localhost:3001';
const TC = '3+0';

async function ensureUser(username) {
  const res = await fetch(`${API}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'parol123' }),
  });
  if (res.ok) return (await res.json()).token;
  const login = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'parol123' }),
  });
  if (!login.ok) throw new Error(`Не удалось войти как ${username}`);
  return (await login.json()).token;
}

async function api(path, token) {
  const res = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${path}: ${data.error ?? res.status}`);
  return data;
}

function waitArgs(sock, event) {
  return new Promise((resolve) => sock.once(event, (...args) => resolve(args)));
}

const tokenA = await ensureUser('anna');
const tokenB = await ensureUser('boris');
console.log('[1] Пользователи готовы: anna, boris');

const sockA = io(API, { auth: { token: tokenA } });
const sockB = io(API, { auth: { token: tokenB } });
await Promise.all([waitArgs(sockA, 'connect'), waitArgs(sockB, 'connect')]);
console.log('[2] Оба сокета подключены (JWT в handshake)');

const startA = waitArgs(sockA, 'game:start');
const startB = waitArgs(sockB, 'game:start');
sockA.emit('queue:join', TC, () => {});
sockB.emit('queue:join', TC, () => {});

const [gameA] = await startA;
const [gameB] = await startB;
const rated = gameA.white.userId !== null && gameA.black.userId !== null;
console.log(
  `[3] Матчмейкинг: anna=${gameA.youAre}, boris=${gameB.youAre}, рейтинговая=${rated ? 'да' : 'НЕТ (ошибка)'}`,
);
if (!rated) process.exit(1);

const whiteSock = gameA.youAre === 'w' ? sockA : sockB;
const blackSock = gameA.youAre === 'w' ? sockB : sockA;
const roomId = gameA.roomId;

// Белые: e4 → чёрные получают широковещательный ход
const movePromise = waitArgs(blackSock, 'game:move');
whiteSock.emit('game:move', roomId, { from: 'e2', to: 'e4' });
const [, move, , clocks] = await movePromise;
console.log(
  `[4] Ход «${move.san}» доставлен сопернику ✓ (ходят теперь: ${clocks.running === 'b' ? 'чёрные' : 'белые'})`,
);

// Чёрные сдаются
const overA = waitArgs(sockA, 'game:over');
const overB = waitArgs(sockB, 'game:over');
blackSock.emit('game:resign', roomId);
const [, outcomeA, ratingA] = await overA;
const [, outcomeB, ratingB] = await overB;
console.log(`[5] Результат: ${outcomeA.result} (${outcomeA.reason}) — обе стороны уведомлены ✓`);

const annaDelta = gameA.youAre === 'w' ? ratingA?.whiteDelta : ratingA?.blackDelta;
const borisDelta = gameA.youAre === 'b' ? ratingB?.whiteDelta : ratingB?.blackDelta;
console.log(`[6] Дельты Эло: anna ${annaDelta > 0 ? '+' : ''}${annaDelta}, boris ${borisDelta} (gameId: ${ratingA?.gameId})`);
if (annaDelta !== 16 || borisDelta !== -16) {
  console.error('⚠ Ожидалось anna +16, boris -16');
  process.exit(1);
}

sockA.disconnect();
sockB.disconnect();

const meA = await api('/api/users/me', tokenA);
const meB = await api('/api/users/me', tokenB);
console.log(`[7] Рейтинги: anna=${meA.rating}, boris=${meB.rating} (ожидалось 816/784)`);
if (meA.rating !== 816 || meB.rating !== 784) process.exit(1);

const mine = await api('/api/games/mine', tokenA);
const row = mine[0];
console.log(
  `[8] История anna: ${mine.length} партия — ${row.result}, vs ${row.myColor === 'w' ? row.black : row.white}, дельта ${row.myDelta}`,
);
if (row.result !== '1-0' && row.result !== '0-1') process.exit(1);

const board = await api('/api/leaderboard', null);
console.log(`[9] Лидерборд: ${board.slice(0, 3).map((u) => `${u.username}(${u.rating})`).join(', ')}`);

console.log('\n✔✔ E2E рейтинговой онлайн-партии пройден полностью');
process.exit(0);
