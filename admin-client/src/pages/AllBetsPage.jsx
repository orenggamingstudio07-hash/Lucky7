import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, RefreshCw, X } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { downloadCsvText } from '../utils/csv';
import { useToast } from '../components/ToastContext';

export function AllBetsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [player, setPlayer] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [option, setOption] = useState('');
  const [result, setResult] = useState('');
  const [minStake, setMinStake] = useState('');
  const [maxStake, setMaxStake] = useState('');
  const [diceTotal, setDiceTotal] = useState('');
  const [minPayout, setMinPayout] = useState('');
  const [roundId, setRoundId] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedRoundId, setSelectedRoundId] = useState(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['adminAllBets', player, from, to, option, result, minStake, maxStake, diceTotal, minPayout, roundId, page],
    queryFn: () =>
      adminApi.listBets({
        player,
        from,
        to,
        option,
        result,
        minStake,
        maxStake,
        diceTotal,
        minPayout,
        roundId,
        page,
        size: 20,
      }),
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const { data: todayOverview } = useQuery({
    queryKey: ['adminReportsOverview'],
    queryFn: adminApi.getReportsOverview,
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const { data: roundDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['adminBetDetail', selectedRoundId],
    queryFn: () => adminApi.getBetDetail(selectedRoundId),
    enabled: !!selectedRoundId,
  });

  const handleExport = async () => {
    try {
      const csv = await adminApi.exportBetsCsv({ player, from, to, option, result });
      downloadCsvText('all-bets.csv', csv);
      toast.success('Bets CSV exported.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export bets CSV.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gold-300">All Bets</h1>
          <p className="text-xs text-zinc-400">Inspect every round across all players with real-time P&amp;L and platform net.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {todayOverview && (
            <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-obsidian-900 px-3.5 py-2 text-xs">
              <div>
                <span className="text-zinc-400">Wagered Today (Total Bet): </span>
                <span className="font-black text-gold-300 tabular-nums">
                  {Number(todayOverview.totalWageredToday ?? 0).toLocaleString()}
                </span>
              </div>
              <span className="text-zinc-700">|</span>
              <div>
                <span className="text-zinc-400">Bets Today: </span>
                <span className="font-black text-white tabular-nums">
                  {Number(todayOverview.betsToday ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              autoRefresh
                ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                : 'border-zinc-700 bg-obsidian-900 text-zinc-300'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto Refresh: {autoRefresh ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-crimson-800/70 px-3.5 py-2 text-xs font-bold text-gold-300 hover:bg-crimson-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <input type="text" placeholder="Player name/email/ID..." value={player} onChange={(e) => { setPlayer(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="text" placeholder="Search Round ID..." value={roundId} onChange={(e) => { setRoundId(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <select value={option} onChange={(e) => { setOption(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white">
          <option value="">All Options</option>
          <option value="LOW">LOW</option>
          <option value="SEVEN">SEVEN</option>
          <option value="HIGH">HIGH</option>
        </select>
        <select value={result} onChange={(e) => { setResult(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white">
          <option value="">All Results</option>
          <option value="WIN">WIN</option>
          <option value="LOSS">LOSS</option>
        </select>
        <input type="number" placeholder="Dice total (2-12)" min={2} max={12} value={diceTotal} onChange={(e) => { setDiceTotal(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="number" placeholder="Min Stake" value={minStake} onChange={(e) => { setMinStake(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="number" placeholder="Max Stake" value={maxStake} onChange={(e) => { setMaxStake(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="number" placeholder="Min Payout" value={minPayout} onChange={(e) => { setMinPayout(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="datetime-local" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
        <input type="datetime-local" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading bets...</p>
        ) : isError ? (
          <p className="text-sm text-red-300">{extractApiError(error, 'Failed to load bets.')}</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No bets found.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2 pr-3">Round ID</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">User ID</th>
                    <th className="py-2 pr-3">Option</th>
                    <th className="py-2 pr-3">Stake</th>
                    <th className="py-2 pr-3">Dice</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2 pr-3">Result</th>
                    <th className="py-2 pr-3">Payout</th>
                    <th className="py-2 pr-3">Player P&amp;L</th>
                    <th className="py-2 pr-3">Platform Net</th>
                    <th className="py-2">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {data.content.map((b) => (
                    <tr key={b.roundId} className="hover:bg-obsidian-800/40">
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRoundId(b.roundId)}
                          className="font-mono text-[11px] text-gold-300 underline hover:text-gold-200"
                        >
                          {b.betId || `${b.roundId.slice(0, 8)}...`}
                        </button>
                      </td>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/players/${b.playerId}`)}
                          className="font-bold text-white hover:text-gold-300 underline"
                        >
                          {b.playerName}
                        </button>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[10px] text-zinc-400">{b.playerId.slice(0, 8)}...</td>
                      <td className="py-2 pr-3 font-bold text-gold-300">{b.selectedOption}</td>
                      <td className="py-2 pr-3 tabular-nums">{b.stake.toLocaleString()}</td>
                      <td className="py-2 pr-3 tabular-nums">{b.diceOne} + {b.diceTwo}</td>
                      <td className="py-2 pr-3 font-bold tabular-nums">{b.total}</td>
                      <td className={`py-2 pr-3 font-bold ${b.result === 'WIN' ? 'text-emerald-300' : 'text-red-300'}`}>{b.result}</td>
                      <td className="py-2 pr-3 tabular-nums">{b.payout.toLocaleString()}</td>
                      <td className={`py-2 pr-3 font-bold tabular-nums ${b.playerPnl >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {b.playerPnl >= 0 ? '+' : ''}{b.playerPnl.toLocaleString()}
                      </td>
                      <td className={`py-2 pr-3 font-bold tabular-nums ${b.platformNet >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {b.platformNet >= 0 ? '+' : ''}{b.platformNet.toLocaleString()}
                      </td>
                      <td className="py-2 text-zinc-400">{new Date(b.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span>Page {data.page + 1} / {Math.max(1, data.totalPages)} ({data.totalElements} bets)</span>
              <div className="flex gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Previous</button>
                <button type="button" disabled={data.last} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Round Detail Modal */}
      {selectedRoundId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-gold-500/40 bg-obsidian-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-gold-300">Round Detail</h2>
              <button type="button" onClick={() => setSelectedRoundId(null)} className="rounded-lg p-1 text-zinc-400 hover:bg-obsidian-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            {detailLoading || !roundDetail ? (
              <p className="text-xs text-zinc-400">Loading round details...</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-obsidian-950 p-3.5 border border-zinc-800">
                  <div><span className="text-zinc-500">Bet / Round ID:</span> <div className="font-mono text-[11px] break-all">{roundDetail.betId ? `${roundDetail.betId} (${roundDetail.roundId})` : roundDetail.roundId}</div></div>
                  <div><span className="text-zinc-500">Timestamp:</span> <div>{new Date(roundDetail.createdAt).toLocaleString()}</div></div>
                  <div><span className="text-zinc-500">Player:</span> <strong className="text-white">{roundDetail.playerName}</strong></div>
                  <div><span className="text-zinc-500">Email:</span> <div>{roundDetail.playerEmail}</div></div>
                  <div><span className="text-zinc-500">Option:</span> <strong className="text-gold-300">{roundDetail.selectedOption}</strong> ({roundDetail.multiplier}x)</div>
                  <div><span className="text-zinc-500">Dice:</span> <strong>{roundDetail.diceOne} + {roundDetail.diceTwo} = {roundDetail.total}</strong></div>
                  <div><span className="text-zinc-500">Stake:</span> <strong>{roundDetail.stake.toLocaleString()}</strong></div>
                  <div><span className="text-zinc-500">Result / Payout:</span> <strong className={roundDetail.result === 'WIN' ? 'text-emerald-300' : 'text-red-300'}>{roundDetail.result} ({roundDetail.payout.toLocaleString()})</strong></div>
                  <div><span className="text-zinc-500">Balance Before:</span> <strong>{roundDetail.balanceBefore.toLocaleString()}</strong></div>
                  <div><span className="text-zinc-500">Balance After:</span> <strong>{roundDetail.balanceAfter.toLocaleString()}</strong></div>
                </div>
                <div>
                  <div className="text-zinc-400 font-semibold mb-1">Transaction IDs</div>
                  {roundDetail.transactionIds?.length ? (
                    <ul className="space-y-1 font-mono text-[11px] text-zinc-300">
                      {roundDetail.transactionIds.map((txId) => (
                        <li key={txId} className="rounded bg-obsidian-950 px-2.5 py-1 border border-zinc-800">{txId}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-zinc-500">No linked wallet transactions.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
