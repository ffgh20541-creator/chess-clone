import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

interface AuthFormProps {
  mode: 'login' | 'register';
}

/** Форма входа / регистрации. */
export function AuthForm({ mode }: AuthFormProps) {
  const navigate = useNavigate();
  const busy = useAuthStore((s) => s.busy);
  const error = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok =
      mode === 'login' ? await login(username, password) : await register(username, password);
    if (ok) navigate('/');
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <div className="rounded-lg border border-edge bg-panel p-6">
        <h1 className="text-center text-xl font-bold">
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h1>
        <form className="mt-6 flex flex-col gap-3" onSubmit={submit}>
          <label className="flex flex-col gap-1 text-sm">
            Имя пользователя
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              minLength={3}
              maxLength={20}
              className="rounded bg-panel-deep px-3 py-2 outline-none focus:ring-1 focus:ring-accent"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              className="rounded bg-panel-deep px-3 py-2 outline-none focus:ring-1 focus:ring-accent"
            />
          </label>
          {error && <div className="rounded bg-danger/15 px-3 py-2 text-sm text-danger">{error}</div>}
          <button
            type="submit"
            disabled={busy}
            className="mt-2 rounded bg-accent py-2.5 text-sm font-bold text-shell transition hover:bg-accent-strong disabled:opacity-60"
          >
            {busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>
        <div className="mt-4 text-center text-sm text-ink-dim">
          {mode === 'login' ? (
            <>
              Нет аккаунта? <Link to="/register" className="text-accent hover:underline">Зарегистрируйтесь</Link>
            </>
          ) : (
            <>
              Уже есть аккаунт? <Link to="/login" className="text-accent hover:underline">Войдите</Link>
            </>
          )}
        </div>
      </div>
      {mode === 'register' && (
        <p className="mt-4 text-center text-xs text-ink-dim">
          3–20 символов латиницей, пароль от 6 символов. Стартовый рейтинг — 800.
        </p>
      )}
    </div>
  );
}
