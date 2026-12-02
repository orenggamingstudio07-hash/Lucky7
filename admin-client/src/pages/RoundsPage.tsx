import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { downloadCsv } from '../utils/csv';
import type { BetOption, RoundResult } from '../types/admin';

export function RoundsPage() {
  const [username, setUsername] = useState('');
  const [option, setOption] = useState<BetOption | ''>('');
  const [result, setResult] = useState<RoundResult | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['adminRounds', username, option, result, from, to, page],
    queryFn: () => adminApi.listRounds({ username, option, result, from, to, page, size: 20 }),
  });

  const handleExport = async () => {
    const exportData = await adminApi.listRounds({ username, option, result, from, to, page: 0, size: 500 });
    downloadCsv(
      'game-rounds.csv',
      ['ID', 'Username', 'Option', 'Stake', 'Dice 1', 'Dice 2', 'Total', 'Payout', 'Result', 'Created At'],
      exportData.content.map((r) => [
        r.id,
        r.username,
        r.selectedOption,
        r.stake,
        r.diceOne,
        r.diceTwo,
        r.total,
        r.payout,
        r.result,
        r.createdAt,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black text-gold-300">Game Rounds</h1>
        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-2 rounded-xl border border-gold-500/40 bg-crimson-700 px-4 py-2 text-xs font-bold text-gold-300"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
        <input
          type="text"
          placeholder="Username..."
          value={username}
          onChange={(e) => { setUsername(e.target.value); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />
        <select
          value={option}
          onChange={(e) => { setOption(e.target.value as BetOption | ''); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        >
          <option value="">All Options</option>
          <option value="LOW">LOW (2-6)</option>
          <option value="SEVEN">SEVEN (7)</option>
          <option value="HIGH">HIGH (8-12)</option>
        </select>
        <select
          value={result}
          onChange={(e) => { setResult(e.target.value as RoundResult | ''); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        >
          <option value="">All Results</option>
          <option value="WIN">WIN</option>
          <option value="LOSS">LOSS</option>
        </select>
        <input
          type="datetime-local"
          value={from}
          onChange={(e) => { setFrom(e.target.value); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />
        <input
          type="datetime-local"
          value={to}
          onChange={(e) => { setTo(e.target.value); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading rounds...</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No rounds found for the selected filters.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Time</th>
                    <th className="py-2.5 pr-3">Player</th>
                    <th className="py-2.5 pr-3">Option</th>
                    <th className="py-2.5 pr-3">Dice</th>
                    <th className="py-2.5 pr-3">Total</th>
                    <th className="py-2.5 pr-3">Stake</th>
                    <th className="py-2.5 pr-3">Payout</th>
                    <th className="py-2.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 text-zinc-400 whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-gold-300">{r.username}</td>
                      <td className="py-2.5 pr-3">{r.selectedOption}</td>
                      <td className="py-2.5 pr-3">{r.diceOne} &amp; {r.diceTwo}</td>
                      <td className="py-2.5 pr-3 font-bold">{r.total}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{r.stake.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{r.payout.toLocaleString()}</td>
                      <td className="py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            r.result === 'WIN'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {r.result}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span>Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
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
