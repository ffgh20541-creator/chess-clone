import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  sound: boolean;
  toggleSound: () => void;
}

/** Настройки приложения (сохраняются в localStorage). */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      sound: true,
      toggleSound: () => set((s) => ({ sound: !s.sound })),
    }),
    { name: 'chess-settings' },
  ),
);
