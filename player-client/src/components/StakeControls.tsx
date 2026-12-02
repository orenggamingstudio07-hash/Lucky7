import { Minus, Plus } from 'lucide-react';
import type { GameConfig } from '../types/api';

interface StakeControlsProps {
  stake: number;
  onChangeStake: (value: number) => void;
  config: GameConfig;
  balance: number;
  disabled: boolean;
}

export function StakeControls({
  stake,
  onChangeStake,
  config,
  balance,
  disabled,
}: StakeControlsProps) {
  const maxAllowed = Math.min(config.maxStake, balance);
  const step = Math.max(1, config.stakeStep);

  const clampStake = (next: number) => {
    if (Number.isNaN(next)) return config.minStake;
    return Math.max(0, Math.min(next, maxAllowed));
  };

  const handleDecrement = () => {
    onChangeStake(Math.max(config.minStake, stake - step));
  };

  const handleIncrement = () => {
    onChangeStake(Math.min(maxAllowed, stake + step));
  };

  const handleDouble = () => {
    const doubled = Math.min(maxAllowed, stake * 2);
    onChangeStake(Math.max(config.minStake, doubled));
  };

  const quickAmounts: { label: string; value: number }[] = [
    { label: 'MIN', value: config.minStake },
    { label: '100', value: 100 },
    { label: '500', value: 500 },
    { label: '1000', value: 1000 },
    {
      label: 'MAX',
      value: Math.floor(maxAllowed / step) * step,
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="text-center text-[11px] font-black uppercase tracking-widest text-gold-300 drop-shadow">
        COINS
      </div>

      <div className="flex items-center justify-center gap-2.5">
        <button
          type="button"
          aria-label="Decrease stake"
          disabled={disabled || stake <= config.minStake}
          onClick={handleDecrement}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#240508] border-2 border-gold-400 text-gold-300 hover:bg-crimson-800 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-md"
        >
          <Minus className="h-4 w-4 stroke-[3]" />
        </button>

        <div className="flex h-9 w-40 items-center gap-2 rounded-lg bg-black/60 border border-gold-500/40 px-3 shadow-inner">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#F5B82E" stroke="#FFE082" strokeWidth="2" />
            <text x="12" y="16" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#3D080E">
              C
            </text>
          </svg>
          <input
            type="number"
            aria-label="Stake amount"
            disabled={disabled}
            min={config.minStake}
            max={maxAllowed}
            step={step}
            value={stake}
            onChange={(e) => onChangeStake(clampStake(Number(e.target.value)))}
            className="w-full bg-transparent text-center text-base font-extrabold text-amber-50 tabular-nums focus:outline-none"
          />
        </div>

        <button
          type="button"
          aria-label="Increase stake"
          disabled={disabled || stake + step > maxAllowed}
          onClick={handleIncrement}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#240508] border-2 border-gold-400 text-gold-300 hover:bg-crimson-800 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-md"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={disabled || stake >= maxAllowed}
          onClick={handleDouble}
          className="rounded-md bg-[#240508] border-2 border-gold-400 px-3 py-1 text-xs font-black text-gold-300 hover:bg-crimson-800 disabled:opacity-35 disabled:cursor-not-allowed transition shadow"
        >
          2x
        </button>

        {quickAmounts.map((q) => {
          const isAffordable = q.value >= config.minStake && q.value <= maxAllowed;
          const isActive = stake === q.value;
          return (
            <button
              key={q.label}
              type="button"
              disabled={disabled || !isAffordable}
              onClick={() => onChangeStake(q.value)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition border ${
                isActive
                  ? 'bg-gold-500 text-crimson-950 border-gold-300 shadow'
                  : 'bg-crimson-900/80 text-gold-300 border-gold-500/35 hover:border-gold-400'
              } disabled:opacity-35 disabled:cursor-not-allowed`}
            >
              {q.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
