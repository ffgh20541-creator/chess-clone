import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface DailyTasks {
  playGame: boolean;
  playBot: boolean;
  winGame: boolean;
  solvePuzzle: boolean;
}

interface SettingsState {
  // Звук
  sound: boolean;
  volume: number; // 0..1
  // Доска
  boardTheme: string;
  animations: boolean;
  autoQueen: boolean; // авто-превращение в ферзя без диалога
  // Локальная игра — имена игроков
  localNames: { white: string; black: string };
  // Уроки
  completedLessons: string[];
  // Ежедневные задачи
  dailyDate: string;
  dailyTasks: DailyTasks;
  dailyPuzzleDate: string;
  dailyPuzzleSolved: boolean;
  streak: number;
  lastFullDay: string | null;

  toggleSound: () => void;
  setVolume: (v: number) => void;
  setBoardTheme: (id: string) => void;
  toggleAnimations: () => void;
  toggleAutoQueen: () => void;
  setLocalName: (side: 'white' | 'black', name: string) => void;
  completeLesson: (id: string) => void;
  markDaily: (task: keyof DailyTasks) => void;
  solveDailyPuzzle: () => void;
  touchDaily: () => void;
  resetSettings: () => void;
}

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayStr(): string {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function emptyTasks(): DailyTasks {
  return { playGame: false, playBot: false, winGame: false, solvePuzzle: false };
}

const DEFAULTS = {
  sound: true,
  volume: 0.5,
  boardTheme: 'green',
  animations: true,
  autoQueen: false,
  localNames: { white: 'Белые', black: 'Черные' },
  completedLessons: [] as string[],
  streak: 0,
  lastFullDay: null as string | null,
};

/** Настройки приложения, прогресс уроков и ежедневные задачи (localStorage). */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      dailyDate: todayStr(),
      dailyTasks: emptyTasks(),
      dailyPuzzleDate: todayStr(),
      dailyPuzzleSolved: false,

      toggleSound: () => set((s) => ({ sound: !s.sound })),
      setVolume: (v) => set({ volume: Math.min(1, Math.max(0, v)) }),
      setBoardTheme: (id) => set({ boardTheme: id }),
      toggleAnimations: () => set((s) => ({ animations: !s.animations })),
      toggleAutoQueen: () => set((s) => ({ autoQueen: !s.autoQueen })),
      setLocalName: (side, name) =>
        set((s) => ({ localNames: { ...s.localNames, [side]: name.slice(0, 20) } })),
      completeLesson: (id) =>
        set((s) =>
          s.completedLessons.includes(id) ? {} : { completedLessons: [...s.completedLessons, id] },
        ),

      /** Смена суток: сброс задач; серия живёт, только если вчера всё было закрыто. */
      touchDaily: () => {
        const s = get();
        const today = todayStr();
        if (s.dailyDate === today) {
          if (s.dailyPuzzleDate === today) return;
          set({ dailyPuzzleDate: today, dailyPuzzleSolved: false });
          return;
        }
        const keepStreak = s.lastFullDay !== null && s.lastFullDay === yesterdayStr();
        set({
          dailyDate: today,
          dailyTasks: emptyTasks(),
          streak: keepStreak ? s.streak : 0,
          ...(s.dailyPuzzleDate !== today ? { dailyPuzzleDate: today, dailyPuzzleSolved: false } : {}),
        });
      },

      markDaily: (task) => {
        get().touchDaily();
        const s = get();
        if (s.dailyTasks[task]) return;
        const tasks = { ...s.dailyTasks, [task]: true };
        set({ dailyTasks: tasks });
        // день полностью закрыт
        if (tasks.playGame && tasks.playBot && tasks.winGame && tasks.solvePuzzle) {
          const today = todayStr();
          if (s.lastFullDay !== today) {
            const streak = s.lastFullDay === yesterdayStr() ? s.streak + 1 : 1;
            set({ lastFullDay: today, streak });
          }
        }
      },

      solveDailyPuzzle: () => {
        get().touchDaily();
        const s = get();
        if (!s.dailyPuzzleSolved) set({ dailyPuzzleSolved: true });
        get().markDaily('solvePuzzle');
      },

      resetSettings: () =>
        set({
          ...DEFAULTS,
          dailyDate: todayStr(),
          dailyTasks: emptyTasks(),
          dailyPuzzleDate: todayStr(),
          dailyPuzzleSolved: false,
        }),
    }),
    {
      name: 'chess-settings',
      partialize: (s) => ({
        sound: s.sound,
        volume: s.volume,
        boardTheme: s.boardTheme,
        animations: s.animations,
        autoQueen: s.autoQueen,
        localNames: s.localNames,
        completedLessons: s.completedLessons,
        dailyDate: s.dailyDate,
        dailyTasks: s.dailyTasks,
        dailyPuzzleDate: s.dailyPuzzleDate,
        dailyPuzzleSolved: s.dailyPuzzleSolved,
        streak: s.streak,
        lastFullDay: s.lastFullDay,
      }),
    },
  ),
);
