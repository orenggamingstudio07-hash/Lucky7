import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminAuthProvider, useAdminAuth } from './auth/useAdminAuth';
import { ToastProvider } from './components/ToastContext';
import { AdminLayout } from './components/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { GameConfigPage } from './pages/GameConfigPage';
import { PlayersPage } from './pages/PlayersPage';
import { PlayerDetailPage } from './pages/PlayerDetailPage';
import { AllBetsPage } from './pages/AllBetsPage';
import { PlayerAnalyticsPage } from './pages/PlayerAnalyticsPage';
import { ProfitReportsPage } from './pages/ProfitReportsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

const ADMIN_CONSOLE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT'];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
      refetchOnWindowFocus: false,
    },
  },
});

function AppRoutes() {
  const { accessToken, user } = useAdminAuth();
  const isAdmin = !!accessToken && ADMIN_CONSOLE_ROLES.includes(user?.role);

  return (
    <Routes>
      <Route path="/login" element={isAdmin ? <Navigate to="/" replace /> : <AdminLoginPage />} />
      <Route element={isAdmin ? <AdminLayout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/players/:playerId" element={<PlayerDetailPage />} />
        <Route path="/bets" element={<AllBetsPage />} />
        <Route path="/rounds" element={<AllBetsPage />} />
        <Route path="/player-analytics" element={<PlayerAnalyticsPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/config" element={<GameConfigPage />} />
        <Route path="/reports" element={<ProfitReportsPage />} />
        <Route path="/audit-logs" element={<AuditLogsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AdminAuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AdminAuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
