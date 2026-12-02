import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { playerApi } from '../api/endpoints';

export function HistoryPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['gameHistory', page],
    queryFn: () => playerApi.getHistory(page, 6),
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
          <h1 className="text-base font-black text-gold-300">Game History</h1>
          <Link
            to="/transactions"
            className="text-[11px] font-bold text-amber-200/80 hover:text-gold-300 underline"
          >
            Wallet
          </Link>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            Loading rounds...
          </div>
        ) : !data || data.content.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            You have not played any rounds yet.
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 flex flex-col justify-start gap-2 overflow-y-auto pr-0.5">
              {data.content.map((r) => {
                const isWin = r.result === 'WIN';
                return (
                  <div
                    key={r.id}
                    className="rounded-xl bg-black/40 border border-gold-500/25 px-3 py-2 flex items-center justify-between gap-2 shrink-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-gold-300">{r.selectedOption}</span>
                        <span className="text-[11px] text-amber-100/80">
                          • Dice {r.diceOne}+{r.diceTwo} = <strong className="text-white">{r.total}</strong>
                        </span>
                      </div>
                      <div className="text-[10px] text-amber-100/60 mt-0.5 truncate">
                        Stake {r.stake.toLocaleString()} • {new Date(r.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${
                          isWin
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-red-500/20 text-red-300 border border-red-400/40'
                        }`}
                      >
                        {r.result}
                      </span>
                      <div
                        className={`text-xs font-black tabular-nums mt-0.5 ${
                          isWin ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {isWin ? `+${r.payout.toLocaleString()}` : `-${r.stake.toLocaleString()}`}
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
