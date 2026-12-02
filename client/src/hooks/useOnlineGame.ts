import { useEffect } from 'react';
import type { Square } from 'chess.js';
import { getSocket, ROOM_KEY } from '../lib/socket';
import { useGameStore } from '../store/gameStore';
import type {
  ChatMessagePayload,
  ClocksPayload,
  GameStartPayload,
  MovePayload,
  OutcomePayload,
  RatingPayload,
  Side,
} from '../types/online';

/**
 * Связка Socket.io ↔ стор: регистрирует мост для ходов/ничьих/чата,
 * применяет события сервера (ходы, часы, результат) и восстанавливает партию.
 */
export function useOnlineGame(enabled: boolean, roomId?: string): void {
  useEffect(() => {
    if (!enabled) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const onGameStart = (p: GameStartPayload) => {
      sessionStorage.setItem(ROOM_KEY, p.roomId);
      useGameStore.getState().startOnlineGame(p);
    };

    const onMove = (_roomId: string, move: MovePayload, _fen: string, clocks: ClocksPayload) => {
      const st = useGameStore.getState();
      const online = st.online;
      // подтверждение нашего оптимистичного хода — не применяем повторно
      if (
        online?.pendingMove &&
        online.pendingMove.from === move.from &&
        online.pendingMove.to === move.to
      ) {
        useGameStore.setState({ online: { ...online, pendingMove: null } });
      } else {
        st.makeMove(move.from as Square, move.to as Square, move.promotion, {
          remote: true,
        });
      }
      useGameStore.getState().applyOnlineClocks(clocks);

      // Исполнение предхода, когда наступила наша очередь
      const cur = useGameStore.getState();
      const pm = cur.premove;
      if (
        pm &&
        cur.online &&
        cur.chess &&
        cur.active &&
        cur.chess.turn() === cur.online.mySide &&
        !cur.online.pendingMove
      ) {
        cur.setPremove(null);
        const ok = cur.makeMove(pm.from, pm.to, pm.promotion);
        if (!ok) {
          cur.addChatMessage({
            from: 'Система',
            color: 'system',
            text: 'Предход отменён — ход невозможен в новой позиции',
            at: Date.now(),
          });
        }
      }
    };

    const onOver = (_roomId: string, outcome: OutcomePayload, rating: RatingPayload | null) => {
      sessionStorage.removeItem(ROOM_KEY);
      useGameStore.getState().endOnlineGame(outcome, rating);
    };

    const onRematchOffered = (_roomId: string, by: Side) => {
      const s = useGameStore.getState();
      if (s.online && s.online.mySide !== by) {
        s.setRemoteRematchOffer(by);
      }
    };

    const onClocks = (_roomId: string, clocks: ClocksPayload) => {
      useGameStore.getState().applyOnlineClocks(clocks);
    };

    const onDrawOffered = (_roomId: string, by: Side) => {
      const s = useGameStore.getState();
      if (s.online && s.online.mySide !== by) {
        s.setRemoteDrawOffer(by);
        s.addChatMessage({ from: 'Система', color: 'system', text: 'Вам предлагают ничью', at: Date.now() });
      }
    };

    const onDrawDeclined = (_roomId: string, by: Side) => {
      const s = useGameStore.getState();
      s.setRemoteDrawOffer(null);
      s.addChatMessage({
        from: 'Система',
        color: 'system',
        text: `${by === 'w' ? 'Белые' : 'Черные'} отклонили ничью`,
        at: Date.now(),
      });
    };

    const onChat = (_roomId: string, msg: ChatMessagePayload) => {
      useGameStore.getState().addChatMessage(msg);
    };

    const onOffline = (_roomId: string, offline: boolean) => {
      useGameStore.getState().addChatMessage({
        from: 'Система',
        color: 'system',
        text: offline
          ? 'Соперник отключился — его часы продолжают идти'
          : 'Соперник вернулся',
        at: Date.now(),
      });
    };

    const onError = (message: string) => {
      const s = useGameStore.getState();
      if (s.active || s.online) {
        s.addChatMessage({ from: 'Система', color: 'system', text: message, at: Date.now() });
      } else {
        s.setOnlineJoinError(message);
      }
    };

    socket.on('game:start', onGameStart);
    socket.on('game:move', onMove);
    socket.on('game:over', onOver);
    socket.on('game:clock', onClocks);
    socket.on('game:draw:offered', onDrawOffered);
    socket.on('game:draw:declined', onDrawDeclined);
    socket.on('game:chat', onChat);
    socket.on('game:opponent:offline', onOffline);
    socket.on('game:rematch:offered', onRematchOffered);
    socket.on('error:msg', onError);

    // Мост: стор отправляет команды через него
    useGameStore.getState().setOnlineBridge({
      sendMove: (move) => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:move', roomIdNow, move);
        // страховка: если сервер не подтвердил за 6 секунд — разблокируем доску и ре-синхронизируем
        setTimeout(() => {
          const cur = useGameStore.getState().online;
          if (
            cur?.pendingMove &&
            cur.pendingMove.from === move.from &&
            cur.pendingMove.to === move.to
          ) {
            useGameStore.setState({ online: { ...cur, pendingMove: null } });
            useGameStore.getState().addChatMessage({
              from: 'Система',
              color: 'system',
              text: 'Ход не подтверждён — синхронизирую позицию',
              at: Date.now(),
            });
            socket.emit('resume', cur.roomId);
          }
        }, 6000);
      },
      resign: () => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:resign', roomIdNow);
      },
      offerDraw: () => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:draw:offer', roomIdNow);
      },
      answerDraw: (accept) => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:draw:answer', roomIdNow, accept);
      },
      sendChat: (text) => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:chat', roomIdNow, text);
      },
      abort: () => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:abort', roomIdNow);
      },
      rematchOffer: () => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:rematch:offer', roomIdNow);
      },
      rematchAnswer: (accept) => {
        const roomIdNow = useGameStore.getState().online?.roomId;
        if (roomIdNow) socket.emit('game:rematch:answer', roomIdNow, accept);
      },
    });

    // Вход по ссылке или восстановление активной партии
    if (roomId) {
      socket.emit('room:join', roomId, (res) => {
        if (!res.ok) useGameStore.getState().setOnlineJoinError(res.error ?? 'Комната недоступна');
      });
    } else {
      const saved = sessionStorage.getItem(ROOM_KEY);
      if (saved) socket.emit('resume', saved);
    }

    return () => {
      socket.off('game:start', onGameStart);
      socket.off('game:move', onMove);
      socket.off('game:over', onOver);
      socket.off('game:clock', onClocks);
      socket.off('game:draw:offered', onDrawOffered);
      socket.off('game:draw:declined', onDrawDeclined);
      socket.off('game:chat', onChat);
      socket.off('game:opponent:offline', onOffline);
      socket.off('game:rematch:offered', onRematchOffered);
      socket.off('error:msg', onError);
      useGameStore.getState().setOnlineBridge(null);
    };
  }, [enabled, roomId]);
}
