import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

function HeaderLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded px-3 py-1.5 transition ${
          isActive ? 'bg-raised text-ink' : 'text-ink-dim hover:text-ink'
        }`
      }
    >
      {children}
    </NavLink>
  );
}

/** Верхняя панель в стиле Chess.com. */
export function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-panel/80 backdrop-blur-md shadow-[0_1px_12px_rgba(0,0,0,0.35)]">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
        <NavLink to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded bg-accent text-lg font-black leading-none text-shell">
            ♞
          </span>
          <span className="text-lg font-extrabold tracking-tight">Шахматы</span>
        </NavLink>

        <nav className="ml-4 flex items-center gap-1 text-sm font-semibold">
          <HeaderLink to="/">Играть</HeaderLink>
          <HeaderLink to="/lessons">Уроки</HeaderLink>
          <HeaderLink to="/history">История</HeaderLink>
          <HeaderLink to="/leaderboard">Рейтинг</HeaderLink>
        </nav>

        <div className="ml-auto flex items-center gap-2 text-sm font-semibold">
          {user ? (
            <>
              <NavLink
                to="/leaderboard"
                className="rounded bg-raised px-3 py-1.5 text-ink transition hover:bg-edge"
                title="Ваш профиль"
              >
                {user.username} <span className="text-ink-dim">({user.rating})</span>
              </NavLink>
              <button
                type="button"
                onClick={logout}
                className="rounded px-3 py-1.5 text-ink-dim transition hover:text-ink"
              >
                Выйти
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded px-3 py-1.5 text-ink-dim transition hover:text-ink"
              >
                Войти
              </NavLink>
              <NavLink
                to="/register"
                className="rounded bg-accent px-3 py-1.5 text-shell transition hover:bg-accent-strong"
              >
                Регистрация
              </NavLink>
            </>
          )}
          <NavLink
            to="/settings"
            title="Настройки"
            className={({ isActive }) =>
              `grid h-9 w-9 place-items-center rounded text-lg transition ${
                isActive ? 'bg-raised text-ink' : 'text-ink-dim hover:text-ink'
              }`
            }
          >
            ⚙
          </NavLink>
        </div>
      </div>
    </header>
  );
}
