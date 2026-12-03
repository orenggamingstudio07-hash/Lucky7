import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { downloadCsv } from '../utils/csv';
import { useToast } from '../components/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';

export function PlayerDetailPage() {
  const { playerId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const initialTab = searchParams.get('tab');
  const [tab, setTabState] = useState(
    ['overview', 'bets', 'wallet', 'limits'].includes(initialTab) ? initialTab : 'overview'
  );
  const setTab = (nextTab) => {
    setTabState(nextTab);
    setSearchParams(nextTab === 'overview' ? {} : { tab: nextTab }, { replace: true });
  };

  // Bet history filters
  const [betPreset, setBetPreset] = useState('ALL');
  const [betFrom, setBetFrom] = useState('');
  const [betTo, setBetTo] = useState('');
  const [betResult, setBetResult] = useState('');
  const [betOption, setBetOption] = useState('');
  const [minStake, setMinStake] = useState('');
  const [maxStake, setMaxStake] = useState('');
  const [roundIdSearch, setRoundIdSearch] = useState('');
  const [betPage, setBetPage] = useState(0);

  // Wallet state
  const [walletPage, setWalletPage] = useState(0);
  const [adjType, setAdjType] = useState('CREDIT');
  const [adjAmount, setAdjAmount] = useState(500);
  const [adjReason, setAdjReason] = useState('');
  const [confirmAdjOpen, setConfirmAdjOpen] = useState(false);

  // Limits & Status state
  const [limitsForm, setLimitsForm] = useState({
    active: true,
    maxStakeLimit: '',
    dailyWagerLimit: '',
    cooldownSeconds: '',
    responsiblePlayMessage: '',
    adminNote: '',
  });

  const { data: overview, isLoading, isError, error } = useQuery({
    queryKey: ['adminPlayerOverview', playerId],
    queryFn: () => adminApi.getPlayerOverview(playerId),
    enabled: !!playerId,
  });

  useEffect(() => {
    if (overview) {
      setLimitsForm({
        active: overview.summary.active,
        maxStakeLimit: overview.maxStakeLimit ?? '',
        dailyWagerLimit: overview.dailyWagerLimit ?? '',
        cooldownSeconds: overview.cooldownSeconds ?? '',
        responsiblePlayMessage: overview.responsiblePlayMessage ?? '',
        adminNote: overview.adminNote ?? '',
      });
    }
  }, [overview]);

  const resolvedFrom = (() => {
    if (betPreset === 'TODAY') {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      return d.toISOString();
    }
    if (betPreset === '7D') {
      return new Date(Date.now() - 7 * 86400_000).toISOString();
    }
    if (betPreset === '30D') {
      return new Date(Date.now() - 30 * 86400_000).toISOString();
    }
    return betFrom;
  })();

  const { data: betsData, isLoading: betsLoading } = useQuery({
    queryKey: [
      'adminPlayerBets',
      playerId,
      resolvedFrom,
      betTo,
      betResult,
      betOption,
      minStake,
      maxStake,
      roundIdSearch,
      betPage,
    ],
    queryFn: () =>
      adminApi.getPlayerBets(playerId, {
        from: resolvedFrom || undefined,
        to: betTo || undefined,
        result: betResult || undefined,
        option: betOption || undefined,
        minStake: minStake || undefined,
        maxStake: maxStake || undefined,
        roundId: roundIdSearch || undefined,
        page: betPage,
        size: 15,
      }),
    enabled: !!playerId && tab === 'bets',
  });

  const { data: walletData, isLoading: walletLoading } = useQuery({
    queryKey: ['adminPlayerWallet', playerId, walletPage],
    queryFn: () => adminApi.getPlayerWallet(playerId, walletPage, 15),
    enabled: !!playerId && tab === 'wallet',
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminApi.adjustPlayerBalance(playerId, {
        type: adjType,
        amount: Number(adjAmount),
        reason: adjReason,
      }),
    onSuccess: () => {
      setConfirmAdjOpen(false);
      setAdjReason('');
      toast.success('Wallet adjustment applied and logged.');
      queryClient.invalidateQueries({ queryKey: ['adminPlayerOverview', playerId] });
      queryClient.invalidateQueries({ queryKey: ['adminPlayerWallet', playerId] });
      queryClient.invalidateQueries({ queryKey: ['adminPlayers'] });
      queryClient.invalidateQueries({ queryKey: ['adminTransactions'] });
    },
    onError: (err) => {
      setConfirmAdjOpen(false);
      toast.error(extractApiError(err, 'Failed to apply wallet adjustment.'));
    },
  });

  const limitsMutation = useMutation({
    mutationFn: () =>
      adminApi.updatePlayerLimits(playerId, {
        active: limitsForm.active,
        maxStakeLimit: limitsForm.maxStakeLimit !== '' ? Number(limitsForm.maxStakeLimit) : null,
        dailyWagerLimit: limitsForm.dailyWagerLimit !== '' ? Number(limitsForm.dailyWagerLimit) : null,
        cooldownSeconds: limitsForm.cooldownSeconds !== '' ? Number(limitsForm.cooldownSeconds) : null,
        responsiblePlayMessage: limitsForm.responsiblePlayMessage || null,
        adminNote: limitsForm.adminNote || null,
      }),
    onSuccess: () => {
      toast.success('Player limits & account status updated.');
      queryClient.invalidateQueries({ queryKey: ['adminPlayerOverview', playerId] });
      queryClient.invalidateQueries({ queryKey: ['adminPlayers'] });
    },
    onError: (err) => toast.error(extractApiError(err, 'Failed to update player limits.')),
  });

  if (isLoading) {
    return <p className="text-sm text-zinc-400">Loading player details...</p>;
  }
  if (isError || !overview) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => navigate('/players')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Players
        </button>
        <p className="text-sm text-red-300">{extractApiError(error, 'Player not found.')}</p>
      </div>
    );
  }

  const s = overview.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/players')}
            className="rounded-xl border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-gold-400"
          >
            <ArrowLeft className="h-4 w-4 inline mr-1" />
            Players
          </button>
          <div>
            <h1 className="text-2xl font-black text-gold-300">{s.username}</h1>
            <p className="text-xs text-zinc-400">
              {s.email} • <span className="font-mono">{s.id}</span>
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-black ${
            s.active
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'bg-red-500/20 text-red-300 border border-red-500/30'
          }`}
        >
          {s.active ? 'ACTIVE' : 'BLOCKED'}
        </span>
      </div>

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Current Balance', value: s.coinBalance.toLocaleString(), tone: 'text-gold-300' },
          { label: 'Total Bets', value: s.totalBets.toLocaleString(), tone: 'text-white' },
          { label: 'Total Wagered', value: s.totalWagered.toLocaleString(), tone: 'text-white' },
          { label: 'Total Payout', value: s.totalPayout.toLocaleString(), tone: 'text-white' },
          {
            label: 'Player P&L',
            value: `${s.playerPnl >= 0 ? '+' : ''}${s.playerPnl.toLocaleString()}`,
            tone: s.playerPnl >= 0 ? 'text-emerald-300' : 'text-red-300',
          },
          {
            label: 'Platform Net',
            value: `${s.platformNet >= 0 ? '+' : ''}${s.platformNet.toLocaleString()}`,
            tone: s.platformNet >= 0 ? 'text-emerald-300' : 'text-red-300',
          },
          { label: 'Win Rate', value: `${s.winRate}%`, tone: 'text-gold-300' },
          {
            label: 'Last Active',
            value: s.lastBetAt ? new Date(s.lastBetAt).toLocaleString() : s.lastLoginAt ? new Date(s.lastLoginAt).toLocaleString() : '—',
            tone: 'text-zinc-200 text-xs',
          },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-400">{card.label}</div>
            <div className={`mt-1.5 text-lg font-black tabular-nums ${card.tone}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-2">
        {[
          { id: 'overview', label: 'A. Overview' },
          { id: 'bets', label: 'B. Bet History' },
          { id: 'wallet', label: 'C. Wallet & Adjustments' },
          { id: 'limits', label: 'D. Limits & Status' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-crimson-700 text-gold-300 border border-gold-500/40'
                : 'text-zinc-400 hover:bg-obsidian-800 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab A: Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-3 text-xs">
            <h2 className="text-sm font-black text-gold-300">Profile &amp; Activity</h2>
            <div className="grid grid-cols-2 gap-2.5 text-zinc-300">
              <div><span className="text-zinc-500">Username:</span> <strong className="text-white">{s.username}</strong></div>
              <div><span className="text-zinc-500">Status:</span> <strong>{s.active ? 'Active' : 'Blocked'}</strong></div>
              <div><span className="text-zinc-500">Joined:</span> {new Date(s.createdAt).toLocaleString()}</div>
              <div><span className="text-zinc-500">Last Login:</span> {s.lastLoginAt ? new Date(s.lastLoginAt).toLocaleString() : '—'}</div>
              <div><span className="text-zinc-500">Last Bet:</span> {s.lastBetAt ? new Date(s.lastBetAt).toLocaleString() : '—'}</div>
              <div><span className="text-zinc-500">Max Stake Limit:</span> {overview.maxStakeLimit ?? 'None'}</div>
            </div>

            <h3 className="text-xs font-bold text-zinc-300 pt-2">Selection Preference (LOW / SEVEN / HIGH)</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.optionDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="option" stroke="#a1a1aa" fontSize={11} />
                  <YAxis stroke="#a1a1aa" fontSize={11} />
                  <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#f5b82e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-3 text-xs">
            <h2 className="text-sm font-black text-gold-300">Daily Wager vs Payout (Last 7 Days)</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.dailyMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} />
                  <YAxis stroke="#a1a1aa" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
                  <Bar dataKey="stakeTotal" name="Wagered" fill="#f5b82e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="payoutTotal" name="Payout" fill="#34d399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <h3 className="text-xs font-bold text-zinc-300 pt-2">Recent Activity</h3>
            {overview.recentBets.length === 0 ? (
              <p className="text-zinc-500">No recent bets.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {overview.recentBets.map((b) => (
                  <div key={b.id} className="flex justify-between rounded-lg bg-obsidian-950 px-3 py-1.5">
                    <span>{b.selectedOption} • Stake {b.stake} • Rolled {b.diceOne}+{b.diceTwo}={b.total}</span>
                    <span className={b.result === 'WIN' ? 'text-emerald-300 font-bold' : 'text-red-300'}>
                      {b.result} ({b.payout})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab B: Bet History */}
      {tab === 'bets' && (
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['ALL', 'TODAY', '7D', '30D', 'CUSTOM'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setBetPreset(p);
                    setBetPage(0);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                    betPreset === p
                      ? 'bg-gold-500 text-crimson-950 border-gold-300'
                      : 'border-zinc-700 text-zinc-300'
                  }`}
                >
                  {p === 'ALL' ? 'All Time' : p === 'TODAY' ? 'Today' : p === '7D' ? '7 Days' : p === '30D' ? '30 Days' : 'Custom'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (!betsData?.content) return;
                downloadCsv(
                  `player-${s.username}-bets.csv`,
                  ['RoundId', 'Date', 'Option', 'Stake', 'Dice1', 'Dice2', 'Total', 'Multiplier', 'Result', 'Payout', 'BalanceBefore', 'BalanceAfter'],
                  betsData.content.map((b) => [
                    b.id,
                    b.createdAt,
                    b.selectedOption,
                    b.stake,
                    b.diceOne,
                    b.diceTwo,
                    b.total,
                    b.multiplier,
                    b.result,
                    b.payout,
                    b.balanceBefore,
                    b.balanceAfter,
                  ])
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-crimson-800/60 px-3 py-1.5 text-xs font-bold text-gold-300"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {betPreset === 'CUSTOM' && (
              <>
                <input type="date" value={betFrom} onChange={(e) => setBetFrom(e.target.value)} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs" />
                <input type="date" value={betTo} onChange={(e) => setBetTo(e.target.value)} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs" />
              </>
            )}
            <select value={betResult} onChange={(e) => { setBetResult(e.target.value); setBetPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs">
              <option value="">All Results</option>
              <option value="WIN">WIN</option>
              <option value="LOSS">LOSS</option>
            </select>
            <select value={betOption} onChange={(e) => { setBetOption(e.target.value); setBetPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs">
              <option value="">All Options</option>
              <option value="LOW">LOW</option>
              <option value="SEVEN">SEVEN</option>
              <option value="HIGH">HIGH</option>
            </select>
            <input type="number" placeholder="Min Stake" value={minStake} onChange={(e) => { setMinStake(e.target.value); setBetPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs" />
            <input type="number" placeholder="Max Stake" value={maxStake} onChange={(e) => { setMaxStake(e.target.value); setBetPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs" />
            <input type="text" placeholder="Round ID..." value={roundIdSearch} onChange={(e) => { setRoundIdSearch(e.target.value); setBetPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-1.5 text-xs" />
          </div>

          {betsLoading ? (
            <p className="text-sm text-zinc-400">Loading bets...</p>
          ) : !betsData || betsData.content.length === 0 ? (
            <p className="text-sm text-zinc-400">No bets match your filters.</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                      <th className="py-2 pr-3">Round ID</th>
                      <th className="py-2 pr-3">Date &amp; Time</th>
                      <th className="py-2 pr-3">Option</th>
                      <th className="py-2 pr-3">Stake</th>
                      <th className="py-2 pr-3">Dice 1</th>
                      <th className="py-2 pr-3">Dice 2</th>
                      <th className="py-2 pr-3">Total</th>
                      <th className="py-2 pr-3">Mult</th>
                      <th className="py-2 pr-3">Result</th>
                      <th className="py-2 pr-3">Payout</th>
                      <th className="py-2 pr-3">Before</th>
                      <th className="py-2">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    {betsData.content.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2 pr-3 font-mono text-[10px] text-zinc-400">{b.id.slice(0, 8)}...</td>
                        <td className="py-2 pr-3 text-zinc-400">{new Date(b.createdAt).toLocaleString()}</td>
                        <td className="py-2 pr-3 font-bold text-gold-300">{b.selectedOption}</td>
                        <td className="py-2 pr-3 tabular-nums">{b.stake}</td>
                        <td className="py-2 pr-3 tabular-nums">{b.diceOne}</td>
                        <td className="py-2 pr-3 tabular-nums">{b.diceTwo}</td>
                        <td className="py-2 pr-3 font-bold tabular-nums">{b.total}</td>
                        <td className="py-2 pr-3 tabular-nums">{b.multiplier}x</td>
                        <td className={`py-2 pr-3 font-bold ${b.result === 'WIN' ? 'text-emerald-300' : 'text-red-300'}`}>{b.result}</td>
                        <td className="py-2 pr-3 font-bold tabular-nums">{b.payout}</td>
                        <td className="py-2 pr-3 tabular-nums">{b.balanceBefore}</td>
                        <td className="py-2 tabular-nums">{b.balanceAfter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between items-center text-xs text-zinc-400">
                <span>Page {betsData.page + 1} / {Math.max(1, betsData.totalPages)}</span>
                <div className="flex gap-2">
                  <button type="button" disabled={betPage === 0} onClick={() => setBetPage((p) => p - 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Prev</button>
                  <button type="button" disabled={betsData.last} onClick={() => setBetPage((p) => p + 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab C: Wallet & Adjustments */}
      {tab === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-3">
            <h2 className="text-sm font-black text-gold-300">Virtual Coin Adjustment</h2>
            <p className="text-xs text-zinc-400">Negative balance after debit is blocked. Reason is mandatory and logged.</p>
            <div className="flex gap-2">
              {['CREDIT', 'DEBIT'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAdjType(t)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold border ${
                    adjType === t ? 'bg-gold-500 text-crimson-950 border-gold-300' : 'border-zinc-700 text-zinc-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              value={adjAmount}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => setAdjAmount(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={2}
              placeholder="Mandatory reason..."
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={!adjReason.trim() || adjAmount <= 0}
              onClick={() => setConfirmAdjOpen(true)}
              className="w-full rounded-xl bg-gold-500 py-2.5 text-xs font-black text-crimson-950 disabled:opacity-40"
            >
              Apply Adjustment
            </button>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-3">
            <h2 className="text-sm font-black text-gold-300">Wallet Transaction History</h2>
            {walletLoading ? (
              <p className="text-xs text-zinc-400">Loading transactions...</p>
            ) : !walletData || walletData.content.length === 0 ? (
              <p className="text-xs text-zinc-400">No wallet transactions found.</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Before</th>
                        <th className="py-2 pr-3">After</th>
                        <th className="py-2 pr-3">Description / Reason</th>
                        <th className="py-2">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {walletData.content.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2 pr-3 font-bold text-gold-300">{tx.type}</td>
                          <td className="py-2 pr-3 tabular-nums">{tx.amount}</td>
                          <td className="py-2 pr-3 tabular-nums">{tx.balanceBefore}</td>
                          <td className="py-2 pr-3 tabular-nums">{tx.balanceAfter}</td>
                          <td className="py-2 pr-3 text-zinc-300">{tx.description}</td>
                          <td className="py-2 text-zinc-400">{new Date(tx.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-between items-center text-xs text-zinc-400">
                  <span>Page {walletData.page + 1} / {Math.max(1, walletData.totalPages)}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={walletPage === 0} onClick={() => setWalletPage((p) => p - 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Prev</button>
                    <button type="button" disabled={walletData.last} onClick={() => setWalletPage((p) => p + 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Next</button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tab D: Limits & Account Status */}
      {tab === 'limits' && (
        <div className="max-w-2xl rounded-2xl border border-zinc-800 bg-obsidian-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-gold-300">Account Status &amp; Responsible-Play Limits</h2>
              <p className="text-xs text-zinc-400">Controls never alter dice randomness or individual round odds.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={limitsForm.active}
                onChange={(e) => setLimitsForm((f) => ({ ...f, active: e.target.checked }))}
              />
              {limitsForm.active ? 'Active' : 'Blocked'}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs space-y-1">
              <span className="text-zinc-400">Max Stake Limit</span>
              <input
                type="number"
                min={1}
                placeholder="Optional"
                value={limitsForm.maxStakeLimit}
                onChange={(e) => setLimitsForm((f) => ({ ...f, maxStakeLimit: e.target.value }))}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-white"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-zinc-400">Daily Wager Limit</span>
              <input
                type="number"
                min={1}
                placeholder="Optional"
                value={limitsForm.dailyWagerLimit}
                onChange={(e) => setLimitsForm((f) => ({ ...f, dailyWagerLimit: e.target.value }))}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-white"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-zinc-400">Cooldown (seconds)</span>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={limitsForm.cooldownSeconds}
                onChange={(e) => setLimitsForm((f) => ({ ...f, cooldownSeconds: e.target.value }))}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-white"
              />
            </label>
          </div>

          <label className="block text-xs space-y-1">
            <span className="text-zinc-400">Responsible-Play Reminder Message</span>
            <input
              type="text"
              value={limitsForm.responsiblePlayMessage}
              onChange={(e) => setLimitsForm((f) => ({ ...f, responsiblePlayMessage: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-white"
            />
          </label>

          <label className="block text-xs space-y-1">
            <span className="text-zinc-400">Admin Note (visible only to admins)</span>
            <textarea
              rows={3}
              value={limitsForm.adminNote}
              onChange={(e) => setLimitsForm((f) => ({ ...f, adminNote: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-white"
            />
          </label>

          <button
            type="button"
            disabled={limitsMutation.isPending}
            onClick={() => limitsMutation.mutate()}
            className="rounded-xl bg-gold-500 px-5 py-2.5 text-xs font-black text-crimson-950 hover:bg-gold-400 disabled:opacity-50"
          >
            {limitsMutation.isPending ? 'Saving...' : 'Save Limits & Notes'}
          </button>
        </div>
      )}

      <ConfirmModal
        open={confirmAdjOpen}
        title="Confirm Wallet Adjustment"
        description={`${adjType} ${adjAmount.toLocaleString()} coins for ${s.username}. Reason: "${adjReason}"`}
        confirmLabel="Confirm Adjustment"
        loading={adjustMutation.isPending}
        onCancel={() => setConfirmAdjOpen(false)}
        onConfirm={() => adjustMutation.mutate()}
      />
    </div>
  );
}
