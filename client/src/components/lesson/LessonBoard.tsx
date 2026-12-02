import { Chess, type Square } from 'chess.js';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import {
  dotStyle,
  frameBackground,
  overlayStyle,
  ringStyle,
  squareBackground,
} from '../../lib/boardStyle';
import { getBoardTheme } from '../../lib/boardThemes';
import { useSettingsStore } from '../../store/settingsStore';

export interface LessonMove {
  from: string;
  to: string;
}

interface LessonBoardProps {
  fen: string;
  /** Разрешено ли двигать фигуры. */
  interactive: boolean;
  /** Возвращает true, если ход принят; false — фигура вернётся на место. */
  onMove: (move: LessonMove) => boolean;
  /** Ориентация доски. */
  orientation?: 'white' | 'black';
}

/**
 * Автономная интерактивная доска для уроков и задач:
 * позиция полностью управляется родителем (fen), ходы проверяет callback.
 */
export function LessonBoard({ fen, interactive, onMove, orientation = 'white' }: LessonBoardProps) {
  const theme = getBoardTheme(useSettingsStore((s) => s.boardTheme));
  const animations = useSettingsStore((s) => s.animations);

  const [chess, setChess] = useState(() => new Chess(fen));
  const [selected, setSelected] = useState<Square | null>(null);

  useEffect(() => {
    setChess(new Chess(fen));
    setSelected(null);
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selected || !interactive) return [] as { to: Square; capture: boolean }[];
    return chess
      .moves({ square: selected, verbose: true })
      .map((m) => ({ to: m.to as Square, capture: Boolean(m.captured) }));
  }, [selected, chess, interactive]);

  const attemptMove = (from: string, to: string): boolean => {
    if (!interactive) return false;
    const ok = onMove({ from, to });
    // при успехе родитель обновит fen (фигура «оживёт»); при провале позиция не меняется
    setSelected(null);
    return ok;
  };

  const canDragPiece = ({ piece }: { piece: { pieceType: string } }): boolean =>
    interactive && chess.turn() === 'w' && piece.pieceType.startsWith('w');

  const handleSquareClick = ({ square }: { square: string }): void => {
    if (!interactive) return;
    const sq = square as Square;
    if (selected) {
      const target = legalTargets.find((t) => t.to === sq);
      if (target) {
        attemptMove(selected, sq);
        return;
      }
    }
    const piece = chess.get(sq);
    if (piece && piece.color === 'w') {
      setSelected(sq === selected ? null : sq);
    } else {
      setSelected(null);
    }
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }): boolean => {
    if (!targetSquare) return false;
    return attemptMove(sourceSquare, targetSquare);
  };

  const squareStyles = useMemo(() => {
    const styles: Record<string, CSSProperties> = {};
    if (selected) {
      styles[selected] = overlayStyle(selected, 'rgba(247, 246, 105, 0.61)', theme);
    }
    for (const t of legalTargets) {
      styles[t.to] = t.capture ? ringStyle(t.to, theme) : dotStyle(t.to, theme);
    }
    return styles;
  }, [selected, legalTargets, theme]);

  const options = useMemo<ChessboardOptions>(
    () => ({
      id: 'lesson-board',
      position: fen,
      boardOrientation: orientation,
      animationDurationInMs: animations ? 200 : 0,
      allowDragging: interactive,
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
    [fen, orientation, animations, interactive, squareStyles, theme, canDragPiece, handleSquareClick, handlePieceDrop],
  );

  return (
    <div
      className="relative mx-auto w-full rounded-lg p-[10px]"
      style={{
        ...frameBackground(theme),
        maxWidth: 'min(100%, calc(100dvh - 220px))',
        boxShadow: '0 14px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
      }}
    >
      <Chessboard options={options} />
    </div>
  );
}
