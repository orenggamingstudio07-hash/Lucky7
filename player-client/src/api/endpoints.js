import { apiClient } from './client';
export const playerApi = {
    register: async (payload) => {
        const { data } = await apiClient.post('/auth/register', payload);
        return data;
    },
    login: async (payload) => {
        const { data } = await apiClient.post('/auth/login', payload);
        return data;
    },
    launchSession: async (payload) => {
        const { data } = await apiClient.post('/auth/launch', payload);
        return data;
    },
    logout: async (refreshToken) => {
        await apiClient.post('/auth/logout', { refreshToken });
    },
    me: async () => {
        const { data } = await apiClient.get('/auth/me');
        return data;
    },
    getConfig: async () => {
        const { data } = await apiClient.get('/game/config');
        return data;
    },
    rollDice: async (payload, idempotencyKey) => {
        const { data } = await apiClient.post('/game/roll', payload, {
            headers: { 'X-Idempotency-Key': idempotencyKey },
        });
        return data;
    },
    getHistory: async (page = 0, size = 20) => {
        const { data } = await apiClient.get('/game/history', {
            params: { page, size },
        });
        return data;
    },
    getWallet: async () => {
        const { data } = await apiClient.get('/wallet');
        return data;
    },
    getTransactions: async (page = 0, size = 20) => {
        const { data } = await apiClient.get('/wallet/transactions', {
            params: { page, size },
        });
        return data;
    },
};
