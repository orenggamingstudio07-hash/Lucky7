import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '../types/api';

interface PlayerState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  soundEnabled: boolean;
  setAuth: (accessToken: string, refreshToken: string, user: UserProfile) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setCoinBalance: (balance: number) => void;
  setUser: (user: UserProfile) => void;
  toggleSound: () => void;
  clearAuth: () => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      soundEnabled: true,
      setAuth: (accessToken, refreshToken, user) =>
        set({ accessToken, refreshToken, user }),
      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),
      setCoinBalance: (balance) =>
        set((state) => ({
          user: state.user ? { ...state.user, coinBalance: balance } : null,
        })),
      setUser: (user) => set({ user }),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      clearAuth: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: 'seven-up-down-player-auth',
    }
  )
);
