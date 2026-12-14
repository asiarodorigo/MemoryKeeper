import React from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { MemoryKeeperProvider, useMemoryKeeper } from './hooks/useMemoryKeeper';
import { ActivityPage } from './pages/ActivityPage';
import { AuthPage } from './pages/AuthPage';
import { DiaryPage } from './pages/DiaryPage';
import { GameDetailPage } from './pages/GameDetailPage';
import { LandingPage } from './pages/LandingPage';
import { LibraryPage } from './pages/LibraryPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const AppRouter: React.FC = () => {
  const { route } = useMemoryKeeper();

  if (route.page === 'landing') {
    return <LandingPage />;
  }

  if (route.page === 'login') {
    return <AuthPage mode="login" />;
  }

  if (route.page === 'register') {
    return <AuthPage mode="register" />;
  }

  return (
    <div className="app-shell">
      <AppLayout>
        {route.page === 'library' && <LibraryPage />}
        {route.page === 'diary' && <DiaryPage />}
        {route.page === 'game-detail' && (
          <GameDetailPage gameId={route.gameId} />
        )}
        {route.page === 'activity' && <ActivityPage />}
        {route.page === 'profile' && <ProfilePage />}
        {route.page === 'settings' && <SettingsPage />}
      </AppLayout>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MemoryKeeperProvider>
      <AppRouter />
    </MemoryKeeperProvider>
  );
};

export default App;
