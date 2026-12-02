import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';

export function PlayersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [adjType, setAdjType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjAmount, setAdjAmount] = useState<number>(500);
  const [adjReason, setAdjReason] = useState('');
  const [confirmAdjOpen, setConfirmAdjOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['adminPlayers', search, page],
    queryFn: () => adminApi.listPlayers(search, page, 20),
  });

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['adminPlayerDetail', selectedId],
    queryFn: () => adminApi.getPlayerDetail(selectedId!),
    enabled: !!selectedId,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminApi.updatePlayerStatus(id, active),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['adminPlayers'] });
      queryClient.invalidateQueries({ queryKey: ['adminPlayerDetail', selectedId] });
    },
    onError: (err) => setActionError(extractApiError(err)),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminApi.adjustPlayerBalance(selectedId!, {
        type: adjType,
        amount: adjAmount,
        reason: adjReason,
      }),
    onSuccess: () => {
      setConfirmAdjOpen(false);
      setAdjReason('');
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['adminPlayers'] });
      queryClient.invalidateQueries({ queryKey: ['adminPlayerDetail', selectedId] });
    },
    onError: (err) => {
      setConfirmAdjOpen(false);
      setActionError(extractApiError(err));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black text-gold-300">Players</h1>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search username or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-900 pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading players...</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No players match your search.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Username</th>
                    <th className="py-2.5 pr-3">Email</th>
                    <th className="py-2.5 pr-3">Balance</th>
                    <th className="py-2.5 pr-3">Rounds</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Joined</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.content.map((p) => (
                    <tr key={p.id} className="hover:bg-obsidian-800/50">
                      <td className="py-2.5 pr-3 font-bold text-gold-300">{p.username}</td>
                      <td className="py-2.5 pr-3 text-zinc-300">{p.email}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-semibold">
                        {p.coinBalance.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{p.totalRounds}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            p.active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {p.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-zinc-400">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setSelectedId(p.id);
                          }}
                          className="rounded-lg border border-gold-500/40 px-3 py-1 text-xs font-semibold text-gold-300 hover:bg-crimson-700/40"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span>
                Page {data.page + 1} of {Math.max(1, data.totalPages)}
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

      {/* Player Detail Drawer */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70" onClick={() => setSelectedId(null)}>
          <div
            className="h-full w-full max-w-2xl overflow-y-auto bg-obsidian-900 border-l border-zinc-800 p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="text-lg font-black text-gold-300">Player Details</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedId(null)}
                className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {actionError && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/60 px-4 py-2.5 text-xs text-red-200">
                {actionError}
              </div>
            )}

            {detailLoading || !detail ? (
              <p className="text-sm text-zinc-400">Loading player details...</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 rounded-xl border border-zinc-800 bg-obsidian-950 p-4 text-xs">
                  <div>
                    <div className="text-zinc-400">Username</div>
                    <div className="font-bold text-gold-300 text-sm">{detail.username}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Email</div>
                    <div className="font-semibold text-zinc-200">{detail.email}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Virtual Coin Balance</div>
                    <div className="font-extrabold text-emerald-300 text-base tabular-nums">
                      {detail.coinBalance.toLocaleString()} coins
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-zinc-400">Account Status</div>
                      <div className="font-bold">{detail.active ? 'Active' : 'Inactive'}</div>
                    </div>
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: detail.id, active: !detail.active })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        detail.active
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {detail.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>

                {/* Manual Balance Adjustment */}
                <div className="rounded-xl border border-zinc-800 bg-obsidian-950 p-4 space-y-3">
                  <h3 className="text-sm font-bold text-gold-300">Manual Virtual Coin Adjustment</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={adjType}
                      onChange={(e) => setAdjType(e.target.value as 'CREDIT' | 'DEBIT')}
                      className="rounded-lg border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs text-white"
                    >
                      <option value="CREDIT">Credit (+)</option>
                      <option value="DEBIT">Debit (-)</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={adjAmount}
                      onChange={(e) => setAdjAmount(Number(e.target.value))}
                      placeholder="Amount"
                      className="rounded-lg border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={adjAmount <= 0 || adjReason.trim().length < 3}
                      onClick={() => setConfirmAdjOpen(true)}
                      className="rounded-lg bg-crimson-700 px-3 py-2 text-xs font-bold text-gold-300 disabled:opacity-40"
                    >
                      Apply Adjustment
                    </button>
                  </div>
                  <input
                    type="text"
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder="Mandatory reason (e.g. Promotional bonus or support correction)"
                    className="w-full rounded-lg border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs text-white"
                  />
                </div>

                {/* Recent Rounds */}
                <div>
                  <h3 className="text-sm font-bold text-zinc-200 mb-2">Recent Game Rounds</h3>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-obsidian-950 text-zinc-400">
                        <tr>
                          <th className="p-2">Option</th>
                          <th className="p-2">Dice</th>
                          <th className="p-2">Stake</th>
                          <th className="p-2">Payout</th>
                          <th className="p-2">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {detail.recentRounds.content.map((r) => (
                          <tr key={r.id}>
                            <td className="p-2 font-semibold">{r.selectedOption}</td>
                            <td className="p-2">{r.diceOne}+{r.diceTwo}={r.total}</td>
                            <td className="p-2">{r.stake}</td>
                            <td className="p-2">{r.payout}</td>
                            <td className="p-2">{r.result}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Transactions */}
                <div>
                  <h3 className="text-sm font-bold text-zinc-200 mb-2">Recent Wallet Transactions</h3>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-obsidian-950 text-zinc-400">
                        <tr>
                          <th className="p-2">Type</th>
                          <th className="p-2">Amount</th>
                          <th className="p-2">After</th>
                          <th className="p-2">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {detail.recentTransactions.content.map((t) => (
                          <tr key={t.id}>
                            <td className="p-2 font-semibold">{t.type}</td>
                            <td className="p-2">{t.amount}</td>
                            <td className="p-2">{t.balanceAfter}</td>
                            <td className="p-2 text-zinc-400">{t.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {confirmAdjOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-obsidian-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gold-300">Confirm Balance Adjustment</h2>
            <p className="text-xs text-zinc-300">
              {adjType} <strong>{adjAmount.toLocaleString()}</strong> virtual coins? Reason:{' '}
              <em>{adjReason}</em>
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAdjOpen(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={adjustMutation.isPending}
                onClick={() => adjustMutation.mutate()}
                className="rounded-xl bg-crimson-700 px-4 py-2 text-xs font-bold text-gold-300"
              >
                {adjustMutation.isPending ? 'Applying...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
