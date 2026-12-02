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
import {
  checkStyle,
  dotStyle,
  frameBackground,
  overlayStyle,
  ringStyle,
  squareBackground,
} from '../../lib/boardStyle';
import { getBoardTheme } from '../../lib/boardThemes';
import { selectViewFen, useGameStore, type Side } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { PromotionDialog, type PromotionPiece } from './PromotionDialog';

interface PromotionPending {
  from: Square;
  to: Square;
  side: Side;
}

/** Доска в стиле Chess.com: тема настраивается, подсветки, превращение пешки. */
export function ChessBoard() {
  const fen = useGameStore(selectViewFen);
  const orientation = useGameStore((s) => s.orientation);
  const viewPly = useGameStore((s) => s.viewPly);
  const history = useGameStore((s) => s.history);

  const theme = getBoardTheme(useSettingsStore((s) => s.boardTheme));
  const animations = useSettingsStore((s) => s.animations);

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
      styles[viewedLastMove.from] = overlayStyle(viewedLastMove.from, 'rgba(247, 246, 105, 0.41)', theme);
      styles[viewedLastMove.to] = overlayStyle(viewedLastMove.to, 'rgba(247, 246, 105, 0.41)', theme);
    }
    if (selected) {
      styles[selected] = overlayStyle(selected, 'rgba(247, 246, 105, 0.61)', theme);
    }
    for (const t of legalTargets) {
      styles[t.to] = t.capture ? ringStyle(t.to, theme) : dotStyle(t.to, theme);
    }
    if (viewedCheckSquare) {
      styles[viewedCheckSquare] = checkStyle(viewedCheckSquare, theme);
    }
    return styles;
  }, [viewedLastMove, selected, legalTargets, viewedCheckSquare, theme]);

  const options = useMemo<ChessboardOptions>(
    () => ({
      id: 'main-board',
      position: fen,
      boardOrientation: orientation,
      animationDurationInMs: animations ? 200 : 0,
      allowDragging: true,
      allowDragOffBoard: false,
      boardStyle: {
        borderRadius: '2px',
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.45)',
      },
      darkSquareStyle: squareBackground(theme, 'dark'),
      lightSquareStyle: squareBackground(theme, 'light'),
      squareStyles,
      canDragPiece,
      onSquareClick: handleSquareClick,
      onPieceDrop: handlePieceDrop,
    }),
    [
      fen,
      orientation,
      animations,
      theme,
      squareStyles,
      canDragPiece,
      handleSquareClick,
      handlePieceDrop,
    ],
  );

  return (
    <div
      className="relative mx-auto w-full rounded-lg p-[10px]"
      style={{
        ...frameBackground(theme),
        maxWidth: 'min(100%, calc(100dvh - 150px))',
        boxShadow: '0 14px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
      }}
    >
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
