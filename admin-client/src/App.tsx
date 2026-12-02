import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminAuthProvider, useAdminAuth } from './auth/useAdminAuth';
import { AdminLayout } from './components/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { GameConfigPage } from './pages/GameConfigPage';
import { PlayersPage } from './pages/PlayersPage';
import { RoundsPage } from './pages/RoundsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

function AppRoutes() {
  const { accessToken, user } = useAdminAuth();
  const isAdmin = !!accessToken && user?.role === 'ADMIN';

  return (
    <Routes>
      <Route
        path="/login"
        element={isAdmin ? <Navigate to="/" replace /> : <AdminLoginPage />}
      />
      <Route element={isAdmin ? <AdminLayout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/config" element={<GameConfigPage />} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/rounds" element={<RoundsPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/audit-logs" element={<AuditLogsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminAuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AdminAuthProvider>
    </QueryClientProvider>
  );
}

export default App;
