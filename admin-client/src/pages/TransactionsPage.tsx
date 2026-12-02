import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { downloadCsv } from '../utils/csv';
import type { TransactionType } from '../types/admin';

export function TransactionsPage() {
  const [username, setUsername] = useState('');
  const [type, setType] = useState<TransactionType | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['adminTransactions', username, type, from, to, page],
    queryFn: () => adminApi.listTransactions({ username, type, from, to, page, size: 20 }),
  });

  const handleExport = async () => {
    const exportData = await adminApi.listTransactions({ username, type, from, to, page: 0, size: 500 });
    downloadCsv(
      'wallet-transactions.csv',
      ['ID', 'Username', 'Type', 'Amount', 'Before', 'After', 'Description', 'Created At'],
      exportData.content.map((t) => [
        t.id,
        t.username,
        t.type,
        t.amount,
        t.balanceBefore,
        t.balanceAfter,
        t.description,
        t.createdAt,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black text-gold-300">Wallet Transactions</h1>
        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-2 rounded-xl border border-gold-500/40 bg-crimson-700 px-4 py-2 text-xs font-bold text-gold-300"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
        <input
          type="text"
          placeholder="Username..."
          value={username}
          onChange={(e) => { setUsername(e.target.value); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        />
        <select
          value={type}
          onChange={(e) => { setType(e.target.value as TransactionType | ''); setPage(0); }}
          className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
        >
          <option value="">All Types</option>
          <option value="BET_DEBIT">BET_DEBIT</option>
          <option value="WIN_CREDIT">WIN_CREDIT</option>
          <option value="ADMIN_ADJUSTMENT">ADMIN_ADJUSTMENT</option>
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
          <p className="text-sm text-zinc-400">Loading transactions...</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No transactions found.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Time</th>
                    <th className="py-2.5 pr-3">Player</th>
                    <th className="py-2.5 pr-3">Type</th>
                    <th className="py-2.5 pr-3">Amount</th>
                    <th className="py-2.5 pr-3">Before</th>
                    <th className="py-2.5 pr-3">After</th>
                    <th className="py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.content.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3 text-zinc-400 whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-gold-300">{t.username}</td>
                      <td className="py-2.5 pr-3">{t.type}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-bold">{t.amount.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{t.balanceBefore.toLocaleString()}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{t.balanceAfter.toLocaleString()}</td>
                      <td className="py-2.5 text-zinc-300">{t.description}</td>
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
