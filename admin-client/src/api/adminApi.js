import { adminClient } from './client';
export const adminApi = {
    login: async (payload) => {
        const { data } = await adminClient.post('/admin/auth/login', payload);
        return data;
    },
    logout: async (refreshToken) => {
        await adminClient.post('/auth/logout', { refreshToken });
    },
    getDashboard: async () => {
        const { data } = await adminClient.get('/admin/dashboard');
        return data;
    },
    getGameConfig: async () => {
        const { data } = await adminClient.get('/admin/game-config');
        return data;
    },
    updateGameConfig: async (payload) => {
        const { data } = await adminClient.put('/admin/game-config', payload);
        return data;
    },
    listPlayers: async (search, page = 0, size = 20) => {
        const { data } = await adminClient.get('/admin/players', {
            params: { search: search || undefined, page, size },
        });
        return data;
    },
    getPlayerDetail: async (id) => {
        const { data } = await adminClient.get(`/admin/players/${id}`);
        return data;
    },
    updatePlayerStatus: async (id, active) => {
        const { data } = await adminClient.patch(`/admin/players/${id}/status`, { active });
        return data;
    },
    adjustPlayerBalance: async (id, payload) => {
        const { data } = await adminClient.post(`/admin/players/${id}/balance-adjustment`, payload);
        return data;
    },
    listRounds: async (params) => {
        const { data } = await adminClient.get('/admin/rounds', {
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
    listTransactions: async (params) => {
        const { data } = await adminClient.get('/admin/transactions', {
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
        const { data } = await adminClient.get('/admin/audit-logs', {
            params: { page, size },
        });
        return data;
    },
};
