import { apiClient } from './client';
import type {
  AuthResponse,
  GameConfig,
  GameRound,
  PageResponse,
  RollRequest,
  RollResponse,
  UserProfile,
  WalletResponse,
  WalletTransaction,
} from '../types/api';

export const playerApi = {
  register: async (payload: {
    name: string;
    phoneNumber: string;
    password: string;
    confirmPassword: string;
  }) => {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  login: async (payload: { phoneNumber: string; password: string }) => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },
  logout: async (refreshToken: string) => {
    await apiClient.post('/auth/logout', { refreshToken });
  },
  me: async () => {
    const { data } = await apiClient.get<UserProfile>('/auth/me');
    return data;
  },
  getConfig: async () => {
    const { data } = await apiClient.get<GameConfig>('/game/config');
    return data;
  },
  rollDice: async (payload: RollRequest, idempotencyKey: string) => {
    const { data } = await apiClient.post<RollResponse>('/game/roll', payload, {
      headers: { 'X-Idempotency-Key': idempotencyKey },
    });
    return data;
  },
  getHistory: async (page = 0, size = 20) => {
    const { data } = await apiClient.get<PageResponse<GameRound>>('/game/history', {
      params: { page, size },
    });
    return data;
  },
  getWallet: async () => {
    const { data } = await apiClient.get<WalletResponse>('/wallet');
    return data;
  },
  getTransactions: async (page = 0, size = 20) => {
    const { data } = await apiClient.get<PageResponse<WalletTransaction>>('/wallet/transactions', {
      params: { page, size },
    });
    return data;
  },
};
