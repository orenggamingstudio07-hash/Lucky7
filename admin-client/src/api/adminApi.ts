import { adminClient } from './client';
import type {
  AdminAuditLog,
  AdminDashboard,
  AdminPlayerDetail,
  AdminPlayerSummary,
  AdminRound,
  AdminTransaction,
  AuthResponse,
  BetOption,
  GameConfig,
  PageResponse,
  RoundResult,
  TransactionType,
} from '../types/admin';

export const adminApi = {
  login: async (payload: { email: string; password: string }) => {
    const { data } = await adminClient.post<AuthResponse>('/admin/auth/login', payload);
    return data;
  },
  logout: async (refreshToken: string) => {
    await adminClient.post('/auth/logout', { refreshToken });
  },
  getDashboard: async () => {
    const { data } = await adminClient.get<AdminDashboard>('/admin/dashboard');
    return data;
  },
  getGameConfig: async () => {
    const { data } = await adminClient.get<GameConfig>('/admin/game-config');
    return data;
  },
  updateGameConfig: async (payload: {
    minStake: number;
    maxStake: number;
    stakeStep: number;
    lowMultiplier: number;
    sevenMultiplier: number;
    highMultiplier: number;
    gameEnabled: boolean;
  }) => {
    const { data } = await adminClient.put<GameConfig>('/admin/game-config', payload);
    return data;
  },
  listPlayers: async (search: string, page = 0, size = 20) => {
    const { data } = await adminClient.get<PageResponse<AdminPlayerSummary>>('/admin/players', {
      params: { search: search || undefined, page, size },
    });
    return data;
  },
  getPlayerDetail: async (id: string) => {
    const { data } = await adminClient.get<AdminPlayerDetail>(`/admin/players/${id}`);
    return data;
  },
  updatePlayerStatus: async (id: string, active: boolean) => {
    const { data } = await adminClient.patch<AdminPlayerSummary>(`/admin/players/${id}/status`, { active });
    return data;
  },
  adjustPlayerBalance: async (
    id: string,
    payload: { type: 'CREDIT' | 'DEBIT'; amount: number; reason: string }
  ) => {
    const { data } = await adminClient.post(`/admin/players/${id}/balance-adjustment`, payload);
    return data;
  },
  listRounds: async (params: {
    username?: string;
    option?: BetOption | '';
    result?: RoundResult | '';
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }) => {
    const { data } = await adminClient.get<PageResponse<AdminRound>>('/admin/rounds', {
      params: {
        username: params.username || undefined,
        option: params.option || undefined,
        result: params.result || undefined,
        from: params.from ? new Date(params.from).toISOString() : undefined,
        to: params.to ? new Date(params.to).toISOString() : undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data;
  },
  listTransactions: async (params: {
    username?: string;
    type?: TransactionType | '';
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }) => {
    const { data } = await adminClient.get<PageResponse<AdminTransaction>>('/admin/transactions', {
      params: {
        username: params.username || undefined,
        type: params.type || undefined,
        from: params.from ? new Date(params.from).toISOString() : undefined,
        to: params.to ? new Date(params.to).toISOString() : undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data;
  },
  listAuditLogs: async (page = 0, size = 20) => {
    const { data } = await adminClient.get<PageResponse<AdminAuditLog>>('/admin/audit-logs', {
      params: { page, size },
    });
    return data;
  },
};
