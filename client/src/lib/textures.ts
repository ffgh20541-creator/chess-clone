/**
 * Процедурные текстуры (feTurbulence в SVG-шуме), встроенные как data-URI.
 * Никаких внешних файлов: древесное волокно, мрамор, камень, фетр, велюр.
 */

export type TextureKind = 'canvas' | 'wood' | 'marble' | 'stone' | 'velvet' | 'none';

interface GrainOptions {
  baseFrequency: string;
  octaves: number;
  seed: number;
  /** цвет зерна 0..1 (r, g, b) */
  tint: [number, number, number];
  /** сила зерна 0..1 */
  alpha: number;
  /** 'fractalNoise' — мягкие волокна; 'turbulence' — резкие прожилки (мрамор) */
  type?: 'fractalNoise' | 'turbulence';
}

function grainDataUri(o: GrainOptions): string {
  const [r, g, b] = o.tint;
  const type = o.type ?? 'fractalNoise';
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'>` +
    `<filter id='t'>` +
    `<feTurbulence type='${type}' baseFrequency='${o.baseFrequency}' numOctaves='${o.octaves}' seed='${o.seed}' stitchTiles='stitch'/>` +
    `<feColorMatrix type='matrix' values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${o.alpha} 0'/>` +
    `</filter>` +
    `<rect width='140' height='140' filter='url(#t)'/>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const PRESETS: Record<Exclude<TextureKind, 'none'>, (seed: number) => { light: GrainOptions; dark: GrainOptions }> = {
  // фетровый коврик — едва заметное мелкое зерно
  canvas: (seed) => ({
    light: { baseFrequency: '0.85 0.85', octaves: 2, seed, tint: [0.2, 0.2, 0.15], alpha: 0.06 },
    dark: { baseFrequency: '0.8 0.8', octaves: 2, seed: seed + 1, tint: [0.05, 0.1, 0.03], alpha: 0.11 },
  }),
  // древесное волокно — вытянутые горизонтальные волокна
  wood: (seed) => ({
    light: { baseFrequency: '0.012 0.55', octaves: 4, seed, tint: [0.45, 0.3, 0.14], alpha: 0.17 },
    dark: { baseFrequency: '0.01 0.48', octaves: 4, seed: seed + 1, tint: [0.16, 0.09, 0.04], alpha: 0.32 },
  }),
  // мрамор — резкие прожилки
  marble: (seed) => ({
    light: { baseFrequency: '0.008 0.014', octaves: 5, seed, tint: [0.35, 0.42, 0.5], alpha: 0.13, type: 'turbulence' },
    dark: { baseFrequency: '0.009 0.013', octaves: 5, seed: seed + 1, tint: [0.07, 0.1, 0.16], alpha: 0.2, type: 'turbulence' },
  }),
  // камень
  stone: (seed) => ({
    light: { baseFrequency: '0.05 0.05', octaves: 5, seed, tint: [0.35, 0.35, 0.36], alpha: 0.1 },
    dark: { baseFrequency: '0.045 0.045', octaves: 5, seed: seed + 1, tint: [0.05, 0.05, 0.06], alpha: 0.16 },
  }),
  // велюр
  velvet: (seed) => ({
    light: { baseFrequency: '0.02 0.04', octaves: 4, seed, tint: [0.4, 0.32, 0.55], alpha: 0.1 },
    dark: { baseFrequency: '0.018 0.035', octaves: 4, seed: seed + 1, tint: [0.1, 0.06, 0.2], alpha: 0.16 },
  }),
};

/** Слой зерна для клетки (url для CSS background-image) или null. */
export function grainLayer(kind: TextureKind, part: 'light' | 'dark', seed: number): string | null {
  if (kind === 'none') return null;
  const preset = PRESETS[kind](seed)[part];
  return grainDataUri(preset);
}

/** Тёмная древесина для рамки доски. */
export function frameGrain(seed = 42): string {
  return grainDataUri({
    baseFrequency: '0.004 0.14',
    octaves: 4,
    seed,
    tint: [0.13, 0.08, 0.03],
    alpha: 0.4,
  });
}
