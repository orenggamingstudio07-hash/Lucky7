export type BetOption = 'LOW' | 'SEVEN' | 'HIGH';
export type RoundResult = 'WIN' | 'LOSS';
export type TransactionType = 'BET_DEBIT' | 'WIN_CREDIT' | 'ADMIN_ADJUSTMENT';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'PLAYER';
  coinBalance: number;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: AdminUser;
}

export interface DailyMetricPoint {
  date: string;
  rounds: number;
  totalStake: number;
  totalPayout: number;
}

export interface OptionDistributionPoint {
  option: string;
  count: number;
}

export interface AdminDashboard {
  totalPlayers: number;
  activePlayers: number;
  totalVirtualCoinBalance: number;
  totalRoundsToday: number;
  totalStakeToday: number;
  totalPayoutToday: number;
  netVirtualCoinMovementToday: number;
  winLossRatio: number;
  totalWins: number;
  totalLosses: number;
  dailyMetrics: DailyMetricPoint[];
  optionDistribution: OptionDistributionPoint[];
}

export interface GameConfig {
  minStake: number;
  maxStake: number;
  stakeStep: number;
  lowMultiplier: number;
  sevenMultiplier: number;
  highMultiplier: number;
  gameEnabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface AdminPlayerSummary {
  id: string;
  username: string;
  email: string;
  coinBalance: number;
  active: boolean;
  createdAt: string;
  totalRounds: number;
}

export interface GameRound {
  id: string;
  selectedOption: BetOption;
  stake: number;
  diceOne: number;
  diceTwo: number;
  total: number;
  multiplier: number;
  payout: number;
  result: RoundResult;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  gameRoundId: string | null;
  type: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AdminPlayerDetail {
  id: string;
  username: string;
  email: string;
  coinBalance: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  totalRounds: number;
  recentRounds: PageResponse<GameRound>;
  recentTransactions: PageResponse<WalletTransaction>;
}

export interface AdminRound {
  id: string;
  playerId: string;
  username: string;
  selectedOption: BetOption;
  stake: number;
  diceOne: number;
  diceTwo: number;
  total: number;
  multiplier: number;
  payout: number;
  result: RoundResult;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
}

export interface AdminTransaction {
  id: string;
  userId: string;
  username: string;
  gameRoundId: string | null;
  type: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminUsername: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValue: string;
  newValue: string;
  ipAddress: string;
  createdAt: string;
}
