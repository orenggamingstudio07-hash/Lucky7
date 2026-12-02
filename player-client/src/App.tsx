import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePlayerStore } from './store/usePlayerStore';
import { playerApi } from './api/endpoints';
import { Header } from './components/Header';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { GamePage } from './pages/GamePage';
import { HistoryPage } from './pages/HistoryPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ProfilePage } from './pages/ProfilePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

function ProtectedLayout() {
  const { accessToken, setUser, clearAuth } = usePlayerStore();

  useEffect(() => {
    if (!accessToken) return;
    playerApi
      .me()
      .then((profile) => setUser(profile))
      .catch(() => clearAuth());
  }, [accessToken, setUser, clearAuth]);

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#140204] flex justify-center">
      <div className="mobile-shell h-[100dvh] max-h-[100dvh] overflow-hidden bg-royal-crimson text-amber-50">
        <Header />
        <div className="flex-1 flex flex-col min-h-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function App() {
  const accessToken = usePlayerStore((s) => s.accessToken);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={accessToken ? <Navigate to="/" replace /> : <LoginPage />}
          />
          <Route
            path="/register"
            element={accessToken ? <Navigate to="/" replace /> : <RegisterPage />}
          />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<GamePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
