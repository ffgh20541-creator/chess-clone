import { Route, Routes } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Placeholder } from './components/layout/Placeholder';
import { HomePage } from './pages/HomePage';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/play/local"
            element={<Placeholder title="Локальная партия (Pass & Play)" step={2} />}
          />
          <Route
            path="/play/bot"
            element={<Placeholder title="Игра против компьютера" step={3} />}
          />
          <Route path="/play/online" element={<Placeholder title="Онлайн-игра" step={4} />} />
          <Route
            path="/game/:roomId"
            element={<Placeholder title="Онлайн-партия по ссылке" step={4} />}
          />
          <Route path="/analysis" element={<Placeholder title="Анализ партии" step={5} />} />
          <Route
            path="/analysis/:gameId"
            element={<Placeholder title="Анализ партии" step={5} />}
          />
          <Route path="/history" element={<Placeholder title="История партий" step={5} />} />
          <Route path="/leaderboard" element={<Placeholder title="Рейтинг игроков" step={5} />} />
          <Route path="/login" element={<Placeholder title="Вход" step={5} />} />
          <Route path="/register" element={<Placeholder title="Регистрация" step={5} />} />
          <Route path="*" element={<Placeholder title="Страница не найдена" />} />
        </Routes>
      </main>
    </div>
  );
}
