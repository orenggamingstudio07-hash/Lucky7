import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { AdminUser } from '../types/admin';

const STORAGE_KEY = 'seven-up-down-admin-auth';

interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
}

interface AdminAuthContextValue {
  accessToken: string | null;
  refreshToken: string | null;
  user: AdminUser | null;
  setAuth: (accessToken: string, refreshToken: string, user: AdminUser) => void;
  clearAuth: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function readStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<StoredAuth | null>(() => readStoredAuth());

  const setAuth = useCallback((accessToken: string, refreshToken: string, user: AdminUser) => {
    const next: StoredAuth = { accessToken, refreshToken, user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuthState(next);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthState(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        accessToken: auth?.accessToken ?? null,
        refreshToken: auth?.refreshToken ?? null,
        user: auth?.user ?? null,
        setAuth,
        clearAuth,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
