import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';

export function GameConfigPage() {
  const queryClient = useQueryClient();
  const { data: config, isLoading } = useQuery({
    queryKey: ['adminGameConfig'],
    queryFn: adminApi.getGameConfig,
  });

  const [form, setForm] = useState({
    minStake: 50,
    maxStake: 10000,
    stakeStep: 50,
    lowMultiplier: 2,
    sevenMultiplier: 3,
    highMultiplier: 2,
    gameEnabled: true,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (config) {
      setForm({
        minStake: config.minStake,
        maxStake: config.maxStake,
        stakeStep: config.stakeStep,
        lowMultiplier: config.lowMultiplier,
        sevenMultiplier: config.sevenMultiplier,
        highMultiplier: config.highMultiplier,
        gameEnabled: config.gameEnabled,
      });
    }
  }, [config]);

  const mutation = useMutation({
    mutationFn: adminApi.updateGameConfig,
    onSuccess: () => {
      setConfirmOpen(false);
      setError(null);
      setSuccessMsg('Game configuration saved and recorded in audit logs.');
      queryClient.invalidateQueries({ queryKey: ['adminGameConfig'] });
    },
    onError: (err) => {
      setConfirmOpen(false);
      setError(extractApiError(err));
    },
  });

  if (isLoading || !config) {
    return <div className="text-sm text-zinc-400">Loading game configuration...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gold-300">Game Configuration</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Changes affect future rounds only. Every update creates an immutable audit log entry.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4 text-xs text-zinc-300 flex flex-wrap gap-4 justify-between">
        <span>
          Last updated: <strong>{new Date(config.updatedAt).toLocaleString()}</strong>
        </span>
        <span>
          Updated by: <strong className="text-gold-300">{config.updatedBy}</strong>
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/60 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-4 py-3 text-xs text-emerald-200">
          {successMsg}
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <div className="text-sm font-bold text-zinc-100">Game Enabled</div>
            <div className="text-xs text-zinc-400">Pause or resume new dice rolls for all players</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={form.gameEnabled}
            onClick={() => setForm((f) => ({ ...f, gameEnabled: !f.gameEnabled }))}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              form.gameEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                : 'bg-red-500/20 text-red-300 border border-red-400/50'
            }`}
          >
            {form.gameEnabled ? 'ENABLED' : 'PAUSED'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Minimum Stake</label>
            <input
              type="number"
              min={1}
              value={form.minStake}
              onChange={(e) => setForm((f) => ({ ...f, minStake: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Maximum Stake</label>
            <input
              type="number"
              min={1}
              value={form.maxStake}
              onChange={(e) => setForm((f) => ({ ...f, maxStake: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Stake Increment</label>
            <input
              type="number"
              min={1}
              value={form.stakeStep}
              onChange={(e) => setForm((f) => ({ ...f, stakeStep: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">LOW (2-6) Multiplier</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.lowMultiplier}
              onChange={(e) => setForm((f) => ({ ...f, lowMultiplier: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">SEVEN (7) Multiplier</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.sevenMultiplier}
              onChange={(e) => setForm((f) => ({ ...f, sevenMultiplier: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">HIGH (8-12) Multiplier</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.highMultiplier}
              onChange={(e) => setForm((f) => ({ ...f, highMultiplier: Number(e.target.value) }))}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="rounded-xl bg-crimson-700 hover:bg-crimson-600 border border-gold-500/40 px-6 py-2.5 text-sm font-bold text-gold-300 transition"
        >
          Save Configuration
        </button>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-obsidian-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gold-300">Confirm Configuration Change</h2>
            <p className="text-xs text-zinc-300">
              These updated limits and multipliers will apply to <strong>future rounds only</strong>.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate(form)}
                className="rounded-xl bg-crimson-700 px-4 py-2 text-xs font-bold text-gold-300"
              >
                {mutation.isPending ? 'Saving...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
