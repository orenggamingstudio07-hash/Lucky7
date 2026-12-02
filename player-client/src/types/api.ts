export type BetOption = 'LOW' | 'SEVEN' | 'HIGH';
export type RoundResult = 'WIN' | 'LOSS';
export type TransactionType = 'BET_DEBIT' | 'WIN_CREDIT' | 'ADMIN_ADJUSTMENT';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role: 'PLAYER' | 'ADMIN';
  coinBalance: number;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: UserProfile;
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

export interface RollRequest {
  selectedOption: BetOption;
  stake: number;
}

export interface RollResponse {
  roundId: string;
  diceOne: number;
  diceTwo: number;
  total: number;
  selectedOption: BetOption;
  stake: number;
  multiplier: number;
  payout: number;
  result: RoundResult;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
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

export interface WalletResponse {
  userId: string;
  username: string;
  coinBalance: number;
  updatedAt: string;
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
