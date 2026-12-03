import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { useToast } from '../components/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';

export function GameConfigPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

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
    defaultStartingCoins: 5000,
    gameEnabled: true,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (config) {
      setForm({
        minStake: config.minStake,
        maxStake: config.maxStake,
        stakeStep: config.stakeStep,
        lowMultiplier: config.lowMultiplier,
        sevenMultiplier: config.sevenMultiplier,
        highMultiplier: config.highMultiplier,
        defaultStartingCoins: config.defaultStartingCoins ?? 5000,
        gameEnabled: config.gameEnabled,
      });
    }
  }, [config]);

  const mutation = useMutation({
    mutationFn: adminApi.updateGameConfig,
    onSuccess: () => {
      setConfirmOpen(false);
      toast.success('Game configuration saved and recorded in audit logs.');
      queryClient.invalidateQueries({ queryKey: ['adminGameConfig'] });
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast.error(extractApiError(err, 'Failed to save game configuration.'));
    },
  });

  if (isLoading || !config) {
    return <div className="text-sm text-zinc-400">Loading game configuration...</div>;
  }

  const diffRows = [
    { label: 'Game Status', oldVal: config.gameEnabled ? 'Enabled' : 'Disabled', newVal: form.gameEnabled ? 'Enabled' : 'Disabled' },
    { label: 'Min Stake', oldVal: config.minStake, newVal: form.minStake },
    { label: 'Max Stake', oldVal: config.maxStake, newVal: form.maxStake },
    { label: 'Stake Step', oldVal: config.stakeStep, newVal: form.stakeStep },
    { label: 'LOW Multiplier', oldVal: `${config.lowMultiplier}x`, newVal: `${form.lowMultiplier}x` },
    { label: 'SEVEN Multiplier', oldVal: `${config.sevenMultiplier}x`, newVal: `${form.sevenMultiplier}x` },
    { label: 'HIGH Multiplier', oldVal: `${config.highMultiplier}x`, newVal: `${form.highMultiplier}x` },
    { label: 'Starting Coins', oldVal: config.defaultStartingCoins ?? 5000, newVal: form.defaultStartingCoins },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gold-300">Game Configuration</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Changes affect future rounds only. Every update increments version and writes an AdminAuditLog entry.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4 text-xs text-zinc-300 flex flex-wrap gap-4 justify-between">
        <span>
          Version: <strong className="text-gold-300">v{config.configVersion ?? 1}</strong>
        </span>
        <span>
          Updated by: <strong className="text-gold-300">{config.updatedBy}</strong>
        </span>
        <span>
          Last updated: <strong>{new Date(config.updatedAt).toLocaleString()}</strong>
        </span>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <div className="text-sm font-bold text-white">Game Enabled</div>
            <div className="text-xs text-zinc-400">Pause or resume new dice rounds for all players.</div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.gameEnabled}
              onChange={(e) => setForm((f) => ({ ...f, gameEnabled: e.target.checked }))}
              className="h-4 w-4 accent-gold-400"
            />
            <span className="text-xs font-bold text-gold-300">{form.gameEnabled ? 'Enabled' : 'Paused'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {[
            { key: 'minStake', label: 'Minimum Stake', min: 1, step: 1 },
            { key: 'maxStake', label: 'Maximum Stake', min: 1, step: 1 },
            { key: 'stakeStep', label: 'Stake Increment', min: 1, step: 1 },
            { key: 'defaultStartingCoins', label: 'Default Starting Coins', min: 0, step: 1 },
            { key: 'lowMultiplier', label: 'LOW (2–6) Multiplier', min: 0.01, step: 0.01 },
            { key: 'sevenMultiplier', label: 'SEVEN (7) Multiplier', min: 0.01, step: 0.01 },
            { key: 'highMultiplier', label: 'HIGH (8–12) Multiplier', min: 0.01, step: 0.01 },
          ].map((field) => (
            <label key={field.key} className="space-y-1.5">
              <span className="text-zinc-400 font-semibold block">{field.label}</span>
              <input
                type="number"
                min={field.min}
                step={field.step}
                value={form[field.key]}
                onChange={(e) => setForm((f) => ({ ...f, [field.key]: Number(e.target.value) }))}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
              />
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (form.minStake < 1 || form.maxStake < 1 || form.stakeStep < 1) {
              toast.error('Stake values must be at least 1.');
              return;
            }
            if (form.minStake > form.maxStake) {
              toast.error('Minimum stake cannot exceed maximum stake.');
              return;
            }
            if (form.stakeStep > form.maxStake) {
              toast.error('Stake increment cannot exceed maximum stake.');
              return;
            }
            setConfirmOpen(true);
          }}
          className="rounded-xl bg-gold-500 px-6 py-2.5 text-xs font-black uppercase tracking-wide text-crimson-950 hover:bg-gold-400 transition"
        >
          Review &amp; Save Config
        </button>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm Configuration Changes"
        description="Compare old vs new values before applying to future rounds:"
        confirmLabel="Confirm Save"
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => mutation.mutate(form)}
      >
        <div className="max-h-56 overflow-y-auto rounded-xl border border-zinc-800 bg-obsidian-950 p-3">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-1.5">Setting</th>
                <th className="py-1.5">Old</th>
                <th className="py-1.5">New</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {diffRows.map((r) => {
                const changed = String(r.oldVal) !== String(r.newVal);
                return (
                  <tr key={r.label}>
                    <td className="py-1.5 text-zinc-300">{r.label}</td>
                    <td className="py-1.5 text-zinc-400">{String(r.oldVal)}</td>
                    <td className={`py-1.5 font-bold ${changed ? 'text-gold-300' : 'text-zinc-300'}`}>
                      {String(r.newVal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ConfirmModal>
    </div>
  );
}
