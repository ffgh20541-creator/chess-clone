import { Chess, type Square } from 'chess.js';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react';
import {
  Chessboard,
  type ChessboardOptions,
  type PieceDropHandlerArgs,
  type PieceHandlerArgs,
  type SquareHandlerArgs,
} from 'react-chessboard';
import { selectViewFen, useGameStore, type Side } from '../../store/gameStore';
import { PromotionDialog, type PromotionPiece } from './PromotionDialog';

const LIGHT = '#eeeed2';
const DARK = '#769656';

export function baseColor(square: string): string {
  const file = square.charCodeAt(0) - 97; // a=0 … h=7
  const rank = Number(square[1]);
  return (file + rank) % 2 === 0 ? LIGHT : DARK;
}

/** Полупрозрачная заливка поверх базового цвета клетки (последний ход, выбор). */
export function overlayStyle(square: string, rgba: string): CSSProperties {
  return { background: `linear-gradient(${rgba}, ${rgba}), ${baseColor(square)}` };
}

/** Красное свечение — король под шахом. */
export function checkStyle(square: string): CSSProperties {
  return {
    background: `radial-gradient(ellipse at center, rgba(233,4,4,0.55) 0 25%, rgba(181,0,0,0.35) 45%, transparent 68%), ${baseColor(square)}`,
  };
}

/** Точка на клетке — возможный тихий ход. */
function dotStyle(square: string): CSSProperties {
  return {
    background: `radial-gradient(circle, rgba(0,0,0,0.19) 0 23%, transparent 24%), ${baseColor(square)}`,
  };
}

/** Кольцо на клетке — возможное взятие. */
function ringStyle(square: string): CSSProperties {
  return {
    background: `radial-gradient(circle, transparent 0 78%, rgba(0,0,0,0.19) 79% 100%), ${baseColor(square)}`,
  };
}

interface PromotionPending {
  from: Square;
  to: Square;
  side: Side;
}

/** Доска в стиле Chess.com: зелёно-бежевая, с подсветками и превращением пешки. */
export function ChessBoard() {
  const fen = useGameStore(selectViewFen);
  const orientation = useGameStore((s) => s.orientation);
  const viewPly = useGameStore((s) => s.viewPly);
  const history = useGameStore((s) => s.history);

  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<PromotionPending | null>(null);

  // Последний ход просматриваемой позиции
  const viewedLastMove = useMemo(() => {
    if (viewPly === 0) return null;
    const rec = history[viewPly - 1];
    return rec ? { from: rec.from, to: rec.to } : null;
  }, [viewPly, history]);

  // Король под шахом в просматриваемой позиции
  const viewedCheckSquare = useMemo(() => {
    try {
      const chess = new Chess(fen);
      if (!chess.isCheck()) return null;
      const turn = chess.turn();
      for (const row of chess.board()) {
        for (const cell of row) {
          if (cell && cell.type === 'k' && cell.color === turn) return cell.square;
        }
      }
    } catch {
      /* некорректный FEN не встречается — позиция всегда из chess.js */
    }
    return null;
  }, [fen]);

  // Возможные ходы для выбранной фигуры
  const legalTargets = useMemo(() => {
    if (!selected) return [] as { to: Square; capture: boolean }[];
    const chess = useGameStore.getState().chess;
    if (!chess) return [] as { to: Square; capture: boolean }[];
    return chess
      .moves({ square: selected, verbose: true })
      .map((m) => ({ to: m.to as Square, capture: Boolean(m.captured) }));
  }, [selected]);

  // Смена позиции сбрасывает выбор клетки
  useEffect(() => {
    setSelected(null);
  }, [fen]);

  const attemptMove = useCallback(
    (from: Square, to: Square): boolean => {
      const s = useGameStore.getState();
      const chess = s.chess;
      if (!chess) return false;

      // Превращение пешки — спрашиваем фигуру
      const piece = chess.get(from);
      if (piece?.type === 'p') {
        const lastRank = piece.color === 'w' ? '8' : '1';
        if (to[1] === lastRank) {
          const legal = chess
            .moves({ square: from, verbose: true })
            .some((m) => m.to === to && m.promotion);
          if (legal) {
            setPromotion({ from, to, side: piece.color });
            setSelected(null);
            return true;
          }
        }
      }

      const ok = s.makeMove(from, to);
      setSelected(null);
      return ok;
    },
    [],
  );

  // Клик-клик: выбрать фигуру / сделать ход / сбросить выбор
  const handleSquareClick = useCallback(
    ({ square }: SquareHandlerArgs) => {
      const s = useGameStore.getState();
      if (!s.active || s.viewPly !== s.history.length || !s.chess) {
        setSelected(null);
        return;
      }
      const sq = square as Square;
      if (selected) {
        const target = legalTargets.find((t) => t.to === sq);
        if (target) {
          attemptMove(selected, sq);
          return;
        }
      }
      const piece = s.chess.get(sq);
      if (piece && s.chess.turn() === piece.color) {
        setSelected(sq === selected ? null : sq);
      } else {
        setSelected(null);
      }
    },
    [selected, legalTargets, attemptMove],
  );

  // Перетаскивание фигуры
  const handlePieceDrop = useCallback(
    ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
      if (!targetSquare) return false;
      return attemptMove(sourceSquare as Square, targetSquare as Square);
    },
    [attemptMove],
  );

  // Разрешаем брать только свои фигуры на «живой» позиции
  const canDragPiece = useCallback(({ piece }: PieceHandlerArgs) => {
    const s = useGameStore.getState();
    if (!s.active || s.viewPly !== s.history.length || !s.chess) return false;
    const side: Side = piece.pieceType.startsWith('w') ? 'w' : 'b';
    return s.chess.turn() === side;
  }, []);

  const handlePromotionSelect = useCallback(
    (piece: PromotionPiece) => {
      if (!promotion) return;
      useGameStore.getState().makeMove(promotion.from, promotion.to, piece);
      setPromotion(null);
    },
    [promotion],
  );

  // Стили клеток: последний ход, выбор, возможные ходы, шах
  const squareStyles = useMemo(() => {
    const styles: Record<string, CSSProperties> = {};
    if (viewedLastMove) {
      styles[viewedLastMove.from] = overlayStyle(viewedLastMove.from, 'rgba(247, 246, 105, 0.41)');
      styles[viewedLastMove.to] = overlayStyle(viewedLastMove.to, 'rgba(247, 246, 105, 0.41)');
    }
    if (selected) {
      styles[selected] = overlayStyle(selected, 'rgba(247, 246, 105, 0.61)');
    }
    for (const t of legalTargets) {
      styles[t.to] = t.capture ? ringStyle(t.to) : dotStyle(t.to);
    }
    if (viewedCheckSquare) {
      styles[viewedCheckSquare] = checkStyle(viewedCheckSquare);
    }
    return styles;
  }, [viewedLastMove, selected, legalTargets, viewedCheckSquare]);

  const options = useMemo<ChessboardOptions>(
    () => ({
      id: 'main-board',
      position: fen,
      boardOrientation: orientation,
      animationDurationInMs: 200,
      allowDragging: true,
      allowDragOffBoard: false,
      boardStyle: { borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' },
      darkSquareStyle: { backgroundColor: DARK },
      lightSquareStyle: { backgroundColor: LIGHT },
      squareStyles,
      canDragPiece,
      onSquareClick: handleSquareClick,
      onPieceDrop: handlePieceDrop,
    }),
    [fen, orientation, squareStyles, canDragPiece, handleSquareClick, handlePieceDrop],
  );

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 'min(100%, calc(100dvh - 150px))' }}>
      <Chessboard options={options} />
      {promotion && (
        <PromotionDialog
          color={promotion.side}
          onSelect={handlePromotionSelect}
          onCancel={() => setPromotion(null)}
        />
      )}
    </div>
  );
}
