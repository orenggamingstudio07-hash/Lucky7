import { createContext, useContext, useState, useCallback } from 'react';
const STORAGE_KEY = 'seven-up-down-admin-auth';
const AdminAuthContext = createContext(null);
function readStoredAuth() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    }
    catch {
        return null;
    }
}
export function AdminAuthProvider({ children }) {
    const [auth, setAuthState] = useState(() => readStoredAuth());
    const setAuth = useCallback((accessToken, refreshToken, user) => {
        const next = { accessToken, refreshToken, user };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setAuthState(next);
    }, []);
    const clearAuth = useCallback(() => {
        localStorage.removeItem(STORAGE_KEY);
        setAuthState(null);
    }, []);
    return (<AdminAuthContext.Provider value={{
            accessToken: auth?.accessToken ?? null,
            refreshToken: auth?.refreshToken ?? null,
            user: auth?.user ?? null,
            setAuth,
            clearAuth,
        }}>
      {children}
    </AdminAuthContext.Provider>);
}
export function useAdminAuth() {
    const ctx = useContext(AdminAuthContext);
    if (!ctx)
        throw new Error('useAdminAuth must be used inside AdminAuthProvider');
    return ctx;
}
