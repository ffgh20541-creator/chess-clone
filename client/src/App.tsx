import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { AnalysisPage } from './pages/AnalysisPage';
import { GamePage } from './pages/GamePage';
import { GameRoomPage } from './pages/GameRoomPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LessonViewPage } from './pages/LessonViewPage';
import { LessonsPage } from './pages/LessonsPage';
import { LoginPage } from './pages/LoginPage';
import { PuzzlePage } from './pages/PuzzlePage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { TOKEN_KEY } from './lib/socket';
import { useAuthStore } from './store/authStore';

export default function App() {
  // Если есть токен — обновляем профиль (рейтинг мог измениться)
  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY)) void useAuthStore.getState().fetchMe();
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/play/local" element={<GamePage setup="local" />} />
          <Route path="/play/bot" element={<GamePage setup="bot" />} />
          <Route path="/play/online" element={<GamePage setup="online" />} />
          <Route path="/game/:roomId" element={<GameRoomPage />} />
          <Route path="/lessons" element={<LessonsPage />} />
          <Route path="/lessons/:lessonId" element={<LessonViewPage />} />
          <Route path="/daily" element={<PuzzlePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/analysis/:gameId" element={<AnalysisPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-2xl px-4 py-16 text-center text-ink-dim">
                Страница не найдена
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
