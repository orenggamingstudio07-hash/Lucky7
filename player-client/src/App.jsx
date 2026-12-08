import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePlayerStore } from './store/usePlayerStore';
import { playerApi } from './api/endpoints';
import { clearLaunchParamsFromAddressBar, readLaunchParamsFromUrl } from './utils/launchSession';
import { Header } from './components/Header';
import { GamePage } from './pages/GamePage';
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 2,
            retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000),
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
        },
    },
});
function PageLoader() {
    return (<div className="flex-1 flex items-center justify-center py-12 text-xs font-semibold text-amber-200/80">
      Loading...
    </div>);
}
function ProtectedLayout() {
    const { accessToken, setAuth, setUser, clearAuth } = usePlayerStore();
    const [bootError, setBootError] = useState(false);

    useEffect(() => {
        if (accessToken) {
            playerApi
                .me()
                .then((profile) => setUser(profile))
                .catch(() => clearAuth());
            return;
        }
        let cancelled = false;
        setBootError(false);
        playerApi
            .guestSession()
            .then((res) => {
                if (cancelled) return;
                setAuth(res.accessToken, res.refreshToken, res.user);
            })
            .catch(() => {
                if (!cancelled) setBootError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [accessToken, setAuth, setUser, clearAuth]);

    if (!accessToken) {
        return (<div className="h-[100dvh] bg-[#140204] flex items-center justify-center text-sm font-bold text-amber-200">
          {bootError ? 'Unable to connect to game server. Please refresh.' : 'Starting game...'}
        </div>);
    }
    return (<div className="h-[100dvh] overflow-hidden bg-[#140204] flex justify-center">
      <div className="mobile-shell h-[100dvh] max-h-[100dvh] overflow-hidden bg-royal-crimson text-amber-50">
        <Header />
        <div className="flex-1 flex flex-col min-h-0">
          <Outlet />
        </div>
      </div>
    </div>);
}
export function App() {
    const setAuth = usePlayerStore((s) => s.setAuth);
    const [bootingLaunch, setBootingLaunch] = useState(() => Boolean(readLaunchParamsFromUrl()));

    useEffect(() => {
        const launch = readLaunchParamsFromUrl();
        if (!launch) return;
        let cancelled = false;
        playerApi
            .launchSession(launch)
            .then((res) => {
                if (cancelled) return;
                setAuth(res.accessToken, res.refreshToken, res.user);
                clearLaunchParamsFromAddressBar();
            })
            .catch(() => {
                // Fall back to guest session if launch token exchange fails
            })
            .finally(() => {
                if (!cancelled) setBootingLaunch(false);
            });
        return () => {
            cancelled = true;
        };
    }, [setAuth]);

    if (bootingLaunch) {
        return (<div className="h-[100dvh] bg-[#140204] flex items-center justify-center text-sm font-bold text-amber-200">
          Launching game...
        </div>);
    }

    return (<QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<ProtectedLayout />}>
              <Route path="/" element={<GamePage />}/>
              <Route path="/history" element={<HistoryPage />}/>
              <Route path="/transactions" element={<TransactionsPage />}/>
              <Route path="/profile" element={<ProfilePage />}/>
            </Route>
            <Route path="*" element={<Navigate to="/" replace/>}/>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>);
}
export default App;
