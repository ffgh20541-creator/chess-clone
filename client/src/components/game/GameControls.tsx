import { Chess, type Square } from 'chess.js';
import { useState } from 'react';
import { useGameStore, type Side } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Modal } from '../ui/Modal';
import { getBotEngine } from '../../engine';

function CtrlBtn({ title, label, onClick }: { title: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded bg-raised text-sm text-ink transition hover:bg-edge"
    >
      {label}
    </button>
  );
}

/** Кнопки под доской: звук, разворот доски, автоповорот, ничья, сдача, настройки. */
export function GameControls() {
  const active = useGameStore((s) => s.active);
  const historyLength = useGameStore((s) => s.history.length);
  const mode = useGameStore((s) => s.mode);
  const timeControl = useGameStore((s) => s.timeControl);
  const autoFlip = useGameStore((s) => s.autoFlip);
  const drawOfferBy = useGameStore((s) => s.drawOfferBy);
  const bot = useGameStore((s) => s.bot);
  const online = useGameStore((s) => s.online);
  const premove = useGameStore((s) => s.premove);
  const setPremove = useGameStore((s) => s.setPremove);
  const hintMove = useGameStore((s) => s.hintMove);
  const setHintMove = useGameStore((s) => s.setHintMove);
  const turn = useGameStore((s) => (s.chess ? s.chess.turn() : null));
  const flipBoard = useGameStore((s) => s.flipBoard);
  const toggleAutoFlip = useGameStore((s) => s.toggleAutoFlip);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);
  const resign = useGameStore((s) => s.resign);
  const offerDraw = useGameStore((s) => s.offerDraw);
  const answerDraw = useGameStore((s) => s.answerDraw);

  const sound = useSettingsStore((s) => s.sound);
  const toggleSound = useSettingsStore((s) => s.toggleSound);

  const [confirmResign, setConfirmResign] = useState(false);
  const [hintBusy, setHintBusy] = useState(false);

  const requestHint = async () => {
    const s = useGameStore.getState();
    if (!s.chess || hintBusy) return;
    setHintBusy(true);
    try {
      const engine = await getBotEngine();
      const fen = s.chess.fen();
      const res = await engine.bestMove(fen, 8, 1);
      const best = res.best;
      if (best) {
        const probe = new Chess(fen);
        const mv = probe.move({ from: best.from, to: best.to, promotion: best.promotion });
        const san = mv?.san ?? `${best.from}–${best.to}`;
        setHintMove({ from: best.from as Square, to: best.to as Square, san });
        setTimeout(() => setHintMove(null), 4500);
      }
    } catch (err) {
      console.error('Подсказка недоступна:', err);
    } finally {
      setHintBusy(false);
    }
  };

  // Против бота сдаётся всегда человек; в локальном режиме — тот, чей ход
  const humanSide: Side | null = bot ? (bot.color === 'w' ? 'b' : 'w') : null;
  const resignSide: Side | null = mode === 'bot' ? humanSide : turn;

  return (
    <div className="flex items-center gap-2 rounded-lg bg-panel p-2">
      <CtrlBtn
        title={sound ? 'Выключить звук' : 'Включить звук'}
        label={sound ? '🔊' : '🔇'}
        onClick={toggleSound}
      />
      <CtrlBtn title="Развернуть доску" label="⇅" onClick={flipBoard} />
      {mode === 'local' && (
        <CtrlBtn
          title={autoFlip ? 'Автоповорот доски: включён' : 'Автоповорот доски: выключен'}
          label="🔄"
          onClick={toggleAutoFlip}
        />
      )}

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {premove && mode === 'online' && (
          <button
            type="button"
            onClick={() => setPremove(null)}
            title="Отменить предход"
            className="rounded bg-raised px-3 py-1.5 text-sm font-semibold transition hover:bg-edge"
            style={{ borderLeft: '3px solid rgb(255,176,0)' }}
          >
            Предход {premove.from}–{premove.to} ✕
          </button>
        )}
        {mode === 'bot' && active && turn === humanSide && (
          <button
            type="button"
            title="Движок подскажет лучший ход (зелёная стрелка)"
            disabled={hintBusy}
            onClick={() => void requestHint()}
            className="rounded bg-raised px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-edge disabled:opacity-50"
          >
            {hintBusy ? '💡 Думаю…' : hintMove ? `💡 ${hintMove.san}` : '💡 Подсказка'}
          </button>
        )}
        {active && mode === 'online' && historyLength < 2 && (
          <button
            type="button"
            title="Отменить партию (пока не сделано двух ходов, без изменения рейтинга)"
            onClick={() => useGameStore.getState().onlineBridge?.abort()}
            className="rounded bg-raised px-3 py-1.5 text-sm font-semibold text-ink-dim transition hover:bg-edge"
          >
            Отменить
          </button>
        )}
        {active && (
          <button
            type="button"
            title="Предложить ничью"
            disabled={drawOfferBy !== null}
            onClick={() => turn && offerDraw(turn)}
            className="rounded bg-raised px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-edge disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mode === 'online' && online && drawOfferBy === online.mySide
              ? '½ Отправлено…'
              : '½ Ничья'}
          </button>
        )}
        {active && (
          <button
            type="button"
            title="Сдаться"
            onClick={() => setConfirmResign(true)}
            className="rounded bg-danger px-3 py-1.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            🏳 Сдаться
          </button>
        )}
        {!active && historyLength > 0 && (
          <>
            <button
              type="button"
              onClick={() => resetGame()}
              className="rounded bg-raised px-3 py-1.5 text-sm font-semibold transition hover:bg-edge"
            >
              Настройки
            </button>
            <button
              type="button"
              onClick={() => startGame(mode, timeControl)}
              className="rounded bg-accent px-3 py-1.5 text-sm font-bold text-shell transition hover:bg-accent-strong"
            >
              Новая партия
            </button>
          </>
        )}
      </div>

      {confirmResign && resignSide && (
        <Modal onClose={() => setConfirmResign(false)}>
          <div className="text-center">
            <h2 className="text-lg font-bold">Сдаться?</h2>
            <p className="mt-2 text-sm text-ink-dim">
              {mode === 'bot'
                ? 'Вы сдаётесь и проигрываете партию.'
                : `${resignSide === 'w' ? 'Белые' : 'Черные'} сдаются и проигрывают партию.`}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resign(resignSide);
                  setConfirmResign(false);
                }}
                className="rounded bg-danger px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Сдаться
              </button>
              <button
                type="button"
                onClick={() => setConfirmResign(false)}
                className="rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
              >
                Отмена
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* В онлайне инициатор сам себе ничью не подтверждает — ждём ответ соперника */}
      {drawOfferBy !== null && !(mode === 'online' && online && drawOfferBy === online.mySide) && (
        <Modal>
          <div className="text-center">
            <h2 className="text-lg font-bold">Предложение ничьей</h2>
            <p className="mt-2 text-sm text-ink-dim">
              {drawOfferBy === 'w' ? 'Белые' : 'Черные'} предлагают ничью. Принять?
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => answerDraw(true)}
                className="rounded bg-accent px-4 py-2 text-sm font-semibold text-shell transition hover:bg-accent-strong"
              >
                Принять
              </button>
              <button
                type="button"
                onClick={() => answerDraw(false)}
                className="rounded bg-raised px-4 py-2 text-sm font-semibold transition hover:bg-edge"
              >
                Отказать
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
