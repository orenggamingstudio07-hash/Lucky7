import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, Eye, ArrowUpDown, Wallet } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { downloadCsvText } from '../utils/csv';
import { useToast } from '../components/ToastContext';

export function PlayersPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [highWager, setHighWager] = useState(false);
  const [highWinRate, setHighWinRate] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['adminPlayers', search, status, highWager, highWinRate, from, to, sortBy, sortDir, page],
    queryFn: () =>
      adminApi.listPlayers({
        search,
        status,
        highWager: highWager || undefined,
        highWinRate: highWinRate || undefined,
        from,
        to,
        sortBy,
        sortDir,
        page,
        size: 15,
      }),
  });

  const handleExport = async () => {
    try {
      const csv = await adminApi.exportPlayersCsv({
        search,
        status,
        highWager: highWager || undefined,
        highWinRate: highWinRate || undefined,
      });
      downloadCsvText('players-analytics.csv', csv);
      toast.success('Players CSV exported.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export players CSV.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gold-300">Players</h1>
          <p className="text-xs text-zinc-400">
            Search, filter, sort, and inspect player balances, wagered totals, P&amp;L, and win rates.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-crimson-800/70 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-crimson-700 transition"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filters & Sort Bar */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search name, email or user ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active Only</option>
          <option value="BLOCKED">Blocked Only</option>
        </select>

        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(0);
            }}
            className="flex-1 rounded-xl border border-zinc-700 bg-obsidian-950 px-2.5 py-2 text-xs text-white"
          >
            <option value="createdAt">Joined Date</option>
            <option value="balance">Balance</option>
            <option value="totalBets">Total Bets</option>
            <option value="totalWagered">Total Wagered</option>
            <option value="totalPayout">Total Payout</option>
            <option value="playerPnl">Player P&amp;L</option>
            <option value="winRate">Win Rate</option>
          </select>
          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            title={`Sort ${sortDir === 'desc' ? 'descending' : 'ascending'}`}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 p-2 text-gold-300 hover:border-gold-400"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>

        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(0);
          }}
          aria-label="Joined from date"
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />

        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(0);
          }}
          aria-label="Joined to date"
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={highWager}
              onChange={(e) => {
                setHighWager(e.target.checked);
                setPage(0);
              }}
              className="rounded border-zinc-600 text-gold-400 focus:ring-gold-400"
            />
            High Wager (&ge; 5,000)
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={highWinRate}
              onChange={(e) => {
                setHighWinRate(e.target.checked);
                setPage(0);
              }}
              className="rounded border-zinc-600 text-gold-400 focus:ring-gold-400"
            />
            High Win Rate (&ge; 50%)
          </label>
        </div>
      </div>

      {/* Players Table */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading players...</p>
        ) : isError ? (
          <p className="text-sm text-red-300">{extractApiError(error, 'Failed to load players.')}</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No players match your filters.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Player</th>
                    <th className="py-2.5 pr-3">Email / ID</th>
                    <th className="py-2.5 pr-3">Balance</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Bets</th>
                    <th className="py-2.5 pr-3">Wagered</th>
                    <th className="py-2.5 pr-3">Payout</th>
                    <th className="py-2.5 pr-3">Player P&amp;L</th>
                    <th className="py-2.5 pr-3">Win Rate</th>
                    <th className="py-2.5 pr-3">Last Bet</th>
                    <th className="py-2.5 pr-3">Joined</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {data.content.map((p) => (
                    <tr key={p.id} className="hover:bg-obsidian-800/50 transition">
                      <td className="py-2.5 pr-3 font-bold text-white">{p.username}</td>
                      <td className="py-2.5 pr-3 text-zinc-300">
                        <div>{p.email}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">{p.id.slice(0, 8)}...</div>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-gold-300 tabular-nums">
                        {p.coinBalance.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-red-500/20 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {p.active ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalBets.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalWagered.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalPayout.toLocaleString()}</td>
                      <td
                        className={`py-2.5 pr-3 font-bold tabular-nums ${
                          p.playerPnl >= 0 ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {p.playerPnl >= 0 ? '+' : ''}
                        {p.playerPnl.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.winRate}%</td>
                      <td className="py-2.5 pr-3 text-zinc-400">
                        {p.lastBetAt ? new Date(p.lastBetAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-zinc-400">
                        {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/players/${p.id}?tab=wallet`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/60"
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Wallet
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/players/${p.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-crimson-800/50 px-2.5 py-1 text-xs font-semibold text-gold-300 hover:bg-crimson-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span>
                Page {data.page + 1} of {Math.max(1, data.totalPages)} ({data.totalElements} players)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
