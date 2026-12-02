import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export const usePlayerStore = create()(persist((set) => ({
    accessToken: null,
    refreshToken: null,
    user: null,
    soundEnabled: true,
    setAuth: (accessToken, refreshToken, user) => set({ accessToken, refreshToken, user }),
    setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
    setCoinBalance: (balance) => set((state) => ({
        user: state.user ? { ...state.user, coinBalance: balance } : null,
    })),
    setUser: (user) => set({ user }),
    toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
    clearAuth: () => set({ accessToken: null, refreshToken: null, user: null }),
}), {
    name: 'seven-up-down-player-auth',
}));
