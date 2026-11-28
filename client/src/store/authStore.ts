import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/api';
import { TOKEN_KEY, refreshSocketAuth } from '../lib/socket';
import type { AuthUser } from '../types';

interface AuthState {
  user: AuthUser | null;
  error: string | null;
  busy: boolean;
  register: (username: string, password: string) => Promise<boolean>;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      error: null,
      busy: false,
      register: async (username, password) => {
        set({ busy: true, error: null });
        try {
          const { token, user } = await api.register(username, password);
          localStorage.setItem(TOKEN_KEY, token);
          refreshSocketAuth();
          set({ user, busy: false });
          return true;
        } catch (e) {
          set({ error: (e as Error).message, busy: false });
          return false;
        }
      },
      login: async (username, password) => {
        set({ busy: true, error: null });
        try {
          const { token, user } = await api.login(username, password);
          localStorage.setItem(TOKEN_KEY, token);
          refreshSocketAuth();
          set({ user, busy: false });
          return true;
        } catch (e) {
          set({ error: (e as Error).message, busy: false });
          return false;
        }
      },
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        refreshSocketAuth();
        set({ user: null });
      },
      fetchMe: async () => {
        try {
          const user = await api.me();
          set({ user });
        } catch {
          localStorage.removeItem(TOKEN_KEY);
          set({ user: null });
        }
      },
    }),
    {
      name: 'chess.auth',
      partialize: (s) => ({ user: s.user }),
    },
  ),
);
