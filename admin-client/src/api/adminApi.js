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
  listPlayers: async (paramsOrSearch, page = 0, size = 20) => {
    const params =
      typeof paramsOrSearch === 'string' || paramsOrSearch === undefined
        ? { search: paramsOrSearch || undefined, page, size }
        : {
            search: paramsOrSearch.search || undefined,
            status: paramsOrSearch.status || undefined,
            highWager: paramsOrSearch.highWager || undefined,
            highWinRate: paramsOrSearch.highWinRate || undefined,
            from: paramsOrSearch.from ? new Date(paramsOrSearch.from).toISOString() : undefined,
            to: paramsOrSearch.to ? new Date(paramsOrSearch.to).toISOString() : undefined,
            sortBy: paramsOrSearch.sortBy || 'createdAt',
            sortDir: paramsOrSearch.sortDir || 'desc',
            page: paramsOrSearch.page ?? 0,
            size: paramsOrSearch.size ?? 20,
          };
    const { data } = await adminClient.get('/admin/players', { params });
    return data;
  },
  getPlayerDetail: async (id) => {
    const { data } = await adminClient.get(`/admin/players/${id}`);
    return data;
  },
  getPlayerOverview: async (playerId) => {
    const { data } = await adminClient.get(`/admin/players/${playerId}/overview`);
    return data;
  },
  getPlayerBets: async (playerId, params = {}) => {
    const { data } = await adminClient.get(`/admin/players/${playerId}/bets`, {
      params: {
        from: params.from ? new Date(params.from).toISOString() : undefined,
        to: params.to ? new Date(params.to).toISOString() : undefined,
        result: params.result || undefined,
        option: params.option || undefined,
        minStake: params.minStake || undefined,
        maxStake: params.maxStake || undefined,
        roundId: params.roundId || undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data;
  },
  getPlayerWallet: async (playerId, page = 0, size = 20) => {
    const { data } = await adminClient.get(`/admin/players/${playerId}/wallet`, {
      params: { page, size },
    });
    return data;
  },
  updatePlayerStatus: async (id, active) => {
    const { data } = await adminClient.patch(`/admin/players/${id}/status`, { active });
    return data;
  },
  updatePlayerLimits: async (playerId, payload) => {
    const { data } = await adminClient.patch(`/admin/players/${playerId}/limits`, payload);
    return data;
  },
  adjustPlayerBalance: async (id, payload) => {
    const { data } = await adminClient.post(`/admin/players/${id}/wallet-adjustment`, payload);
    return data;
  },
  listBets: async (params = {}) => {
    const { data } = await adminClient.get('/admin/bets', {
      params: {
        player: params.player || undefined,
        from: params.from ? new Date(params.from).toISOString() : undefined,
        to: params.to ? new Date(params.to).toISOString() : undefined,
        option: params.option || undefined,
        result: params.result || undefined,
        minStake: params.minStake || undefined,
        maxStake: params.maxStake || undefined,
        diceTotal: params.diceTotal || undefined,
        minPayout: params.minPayout || undefined,
        roundId: params.roundId || undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data;
  },
  getBetDetail: async (roundId) => {
    const { data } = await adminClient.get(`/admin/bets/${roundId}`);
    return data;
  },
  getReportsOverview: async () => {
    const { data } = await adminClient.get('/admin/reports/overview');
    return data;
  },
  getPlayerAnalytics: async (params = {}) => {
    const { data } = await adminClient.get('/admin/reports/player-analytics', {
      params: {
        search: params.search || undefined,
        sortBy: params.sortBy || 'totalWagered',
        sortDir: params.sortDir || 'desc',
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data;
  },
  getProfitTarget: async () => {
    const { data } = await adminClient.get('/admin/profit-target');
    return data;
  },
  updateProfitTarget: async (payload) => {
    const { data } = await adminClient.put('/admin/profit-target', payload);
    return data;
  },
  exportBetsCsv: async (params = {}) => {
    const { data } = await adminClient.get('/admin/reports/export/bets', {
      params: {
        player: params.player || undefined,
        from: params.from ? new Date(params.from).toISOString() : undefined,
        to: params.to ? new Date(params.to).toISOString() : undefined,
        option: params.option || undefined,
        result: params.result || undefined,
      },
      responseType: 'text',
    });
    return data;
  },
  exportPlayersCsv: async (params = {}) => {
    const { data } = await adminClient.get('/admin/reports/export/players', {
      params: {
        search: params.search || undefined,
        status: params.status || undefined,
        highWager: params.highWager || undefined,
        highWinRate: params.highWinRate || undefined,
      },
      responseType: 'text',
    });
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
  getPlatformMargin: async () => {
    const { data } = await adminClient.get('/admin/platform-margin');
    return data;
  },
  updatePlatformMargin: async (payload) => {
    const { data } = await adminClient.put('/admin/platform-margin', payload);
    return data;
  },
};
