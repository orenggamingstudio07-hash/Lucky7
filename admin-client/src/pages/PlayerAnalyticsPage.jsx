import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Search, ArrowUpDown } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { downloadCsvText } from '../utils/csv';
import { useToast } from '../components/ToastContext';

export function PlayerAnalyticsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('totalWagered');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['adminPlayerAnalytics', search, sortBy, sortDir, page],
    queryFn: () => adminApi.getPlayerAnalytics({ search, sortBy, sortDir, page, size: 20 }),
  });

  const handleExport = async () => {
    try {
      const csv = await adminApi.exportPlayersCsv({ search });
      downloadCsvText('player-analytics.csv', csv);
      toast.success('Player analytics CSV exported.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export CSV.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gold-300">Player Analytics</h1>
          <p className="text-xs text-zinc-400">MongoDB aggregation metrics across player wagers, payouts, P&amp;L, and win rates.</p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-crimson-800/70 px-4 py-2 text-xs font-bold text-gold-300"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Filter by username, email or ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(0);
          }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        >
          <option value="totalWagered">Total Wagered</option>
          <option value="totalPayout">Total Payout</option>
          <option value="playerPnl">Player P&amp;L</option>
          <option value="winRate">Win Rate</option>
          <option value="totalBets">Total Bets</option>
          <option value="balance">Current Balance</option>
        </select>
        <button
          type="button"
          onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 p-2 text-gold-300"
        >
          <ArrowUpDown className="h-4 w-4" />
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading player analytics...</p>
        ) : isError ? (
          <p className="text-sm text-red-300">{extractApiError(error, 'Failed to load analytics.')}</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No analytics data available.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Balance</th>
                    <th className="py-2 pr-3">Total Bets</th>
                    <th className="py-2 pr-3">Total Wagered</th>
                    <th className="py-2 pr-3">Total Payout</th>
                    <th className="py-2 pr-3">Player P&amp;L</th>
                    <th className="py-2 pr-3">Platform Net</th>
                    <th className="py-2">Win Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {data.content.map((p) => (
                    <tr key={p.id} className="hover:bg-obsidian-800/40">
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/players/${p.id}`)}
                          className="font-bold text-white hover:text-gold-300 underline"
                        >
                          {p.username}
                        </button>
                      </td>
                      <td className="py-2.5 pr-3 text-gold-300 font-bold tabular-nums">{p.coinBalance.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalBets.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalWagered.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalPayout.toLocaleString()}</td>
                      <td className={`py-2.5 pr-3 font-bold tabular-nums ${p.playerPnl >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {p.playerPnl >= 0 ? '+' : ''}{p.playerPnl.toLocaleString()}
                      </td>
                      <td className={`py-2.5 pr-3 font-bold tabular-nums ${p.platformNet >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {p.platformNet >= 0 ? '+' : ''}{p.platformNet.toLocaleString()}
                      </td>
                      <td className="py-2.5 tabular-nums">{p.winRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex justify-between items-center text-xs text-zinc-400">
              <span>Page {data.page + 1} / {Math.max(1, data.totalPages)}</span>
              <div className="flex gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Previous</button>
                <button type="button" disabled={data.last} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-zinc-700 px-3 py-1 disabled:opacity-40">Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
