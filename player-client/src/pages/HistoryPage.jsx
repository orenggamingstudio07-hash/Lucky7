import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { playerApi } from '../api/endpoints';
export function HistoryPage() {
    const [page, setPage] = useState(0);
    const [copiedId, setCopiedId] = useState(null);
    const { data, isLoading } = useQuery({
        queryKey: ['gameHistory', page],
        queryFn: () => playerApi.getHistory(page, 6),
    });

    const handleCopyBetId = async (rowId, betIdText) => {
        if (!betIdText) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(betIdText);
            } else {
                const ta = document.createElement('textarea');
                ta.value = betIdText;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setCopiedId(rowId);
            window.setTimeout(() => setCopiedId((prev) => (prev === rowId ? null : prev)), 1500);
        } catch {
            // Ignore clipboard errors
        }
    };
    return (<main className="flex-1 min-h-0 flex flex-col px-3.5 pt-1 pb-3 overflow-hidden">
      <div className="gold-panel flex-1 min-h-0 flex flex-col rounded-2xl p-3.5 overflow-hidden">
        <div className="flex items-center justify-between mb-2.5 shrink-0">
          <Link to="/" aria-label="Back to game" className="inline-flex items-center gap-1.5 rounded-xl border-2 border-gold-400 bg-gradient-to-b from-amber-800/90 to-crimson-950 px-3 py-1.5 text-xs font-black text-gold-300 shadow-md hover:brightness-110 active:scale-95 transition">
            <ArrowLeft className="h-4 w-4"/>
            Back
          </Link>
          <h1 className="text-base font-black text-gold-300">Game History</h1>
          <Link to="/transactions" className="text-[11px] font-bold text-amber-200/80 hover:text-gold-300 underline">
            Wallet
          </Link>
        </div>

        {isLoading ? (<div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            Loading rounds...
          </div>) : !data || data.content.length === 0 ? (<div className="flex-1 flex items-center justify-center text-xs text-amber-100/70">
            You have not played any rounds yet.
          </div>) : (<>
            <div className="flex-1 min-h-0 flex flex-col justify-start gap-2 overflow-y-auto pr-0.5">
              {data.content.map((r) => {
                const isWin = r.result === 'WIN';
                return (<div key={r.id} className="rounded-xl bg-black/40 border border-gold-500/25 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-gold-300">{r.selectedOption}</span>
                        <span className="text-[11px] text-amber-100/80">
                          • Dice {r.diceOne}+{r.diceTwo} = <strong className="text-white">{r.total}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-mono text-gold-300/80 truncate">
                          {r.betId || r.id?.slice(0, 8)}
                        </span>
                        <button type="button" onClick={() => handleCopyBetId(r.id, r.betId || r.id)} aria-label="Copy Bet ID" title="Copy Bet ID" className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold text-gold-300/85 hover:bg-gold-500/15 hover:text-gold-200 active:scale-95 transition shrink-0">
                          {copiedId === r.id ? (<>
                              <Check className="h-3 w-3 text-emerald-300"/>
                              <span className="text-emerald-300">Copied</span>
                            </>) : (<Copy className="h-3 w-3"/>)}
                        </button>
                      </div>
                      <div className="text-[10px] text-amber-100/60 truncate">
                        Stake {r.stake.toLocaleString()} • {new Date(r.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${isWin
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-red-500/20 text-red-300 border border-red-400/40'}`}>
                        {r.result}
                      </span>
                      <div className={`text-xs font-black tabular-nums mt-0.5 ${isWin ? 'text-emerald-300' : 'text-red-300'}`}>
                        {isWin ? `+${r.payout.toLocaleString()}` : `-${r.stake.toLocaleString()}`}
                      </div>
                    </div>
                  </div>);
            })}
            </div>

            <div className="mt-2.5 pt-2 border-t border-gold-500/20 flex items-center justify-between text-xs text-amber-100/80 shrink-0">
              <span>
                Page {data.page + 1} / {Math.max(1, data.totalPages)}
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-gold-500/40 px-3 py-1 text-xs font-semibold disabled:opacity-40">
                  Prev
                </button>
                <button type="button" disabled={data.last} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gold-500/40 px-3 py-1 text-xs font-semibold disabled:opacity-40">
                  Next
                </button>
              </div>
            </div>
          </>)}

        <Link to="/" className="mt-2.5 shrink-0 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 py-2 text-xs font-black uppercase tracking-wide text-crimson-950 shadow-gold hover:brightness-105 active:scale-[0.99] transition">
          <ArrowLeft className="h-4 w-4"/>
          Back to Game
        </Link>
      </div>
    </main>);
}
