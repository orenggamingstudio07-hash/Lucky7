import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { playerApi } from '../api/endpoints';

export function TransactionsPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['walletTransactions', page],
    queryFn: () => playerApi.getTransactions(page, 6),
  });

  return (
    <main className="flex-1 min-h-0 flex flex-col px-3.5 pt-1 pb-3 overflow-hidden">
      <div className="gold-panel flex-1 min-h-0 flex flex-col rounded-2xl p-3.5 overflow-hidden">
        <div className="flex items-center justify-between mb-2.5 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-black/40 px-2.5 py-1 text-xs font-bold text-gold-300 hover:bg-crimson-800 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <h1 className="text-base font-black text-gold-300">Wallet</h1>
          <Link
            to="/history"
            className="text-[11px] font-bold text-amber-200/80 hover:text-gold-300 underline"
          >
            History
          </Link>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            Loading transactions...
          </div>
        ) : !data || data.content.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            No wallet transactions found.
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 flex flex-col justify-start gap-2 overflow-y-auto pr-0.5">
              {data.content.map((tx) => {
                const isCredit = tx.balanceAfter >= tx.balanceBefore;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl bg-black/40 border border-gold-500/25 px-3 py-2 flex items-center justify-between gap-2 shrink-0"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gold-300 truncate">{tx.type}</div>
                      <div className="text-[10px] text-amber-100/75 truncate">{tx.description}</div>
                      <div className="text-[10px] text-amber-100/50 mt-0.5">
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-black tabular-nums ${
                          isCredit ? 'text-emerald-300' : 'text-orange-300'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {tx.amount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-amber-100/65 tabular-nums">
                        Bal: {tx.balanceAfter.toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 pt-2 border-t border-gold-500/20 flex items-center justify-between text-xs text-amber-100/80 shrink-0">
              <span>
                Page {data.page + 1} / {Math.max(1, data.totalPages)}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-gold-500/40 px-3 py-1 text-xs font-semibold disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-gold-500/40 px-3 py-1 text-xs font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
