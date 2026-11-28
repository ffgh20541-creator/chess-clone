export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

interface PromotionDialogProps {
  color: 'w' | 'b';
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PIECES: { code: PromotionPiece; white: string; black: string; label: string }[] = [
  { code: 'q', white: '♕', black: '♛', label: 'Ферзь' },
  { code: 'r', white: '♖', black: '♜', label: 'Ладья' },
  { code: 'b', white: '♗', black: '♝', label: 'Слон' },
  { code: 'n', white: '♘', black: '♞', label: 'Конь' },
];

/** Диалог выбора фигуры при превращении пешки. Отображается поверх доски. */
export function PromotionDialog({ color, onSelect, onCancel }: PromotionDialogProps) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/50" onClick={onCancel}>
      <div
        className="grid grid-cols-1 overflow-hidden rounded-lg border border-edge bg-panel-deep shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {PIECES.map((p) => (
          <button
            key={p.code}
            type="button"
            title={p.label}
            className="flex h-16 w-16 items-center justify-center text-4xl transition hover:bg-raised"
            onClick={() => onSelect(p.code)}
          >
            <span className={color === 'w' ? 'text-sq-light' : 'text-black'}>
              {color === 'w' ? p.white : p.black}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
