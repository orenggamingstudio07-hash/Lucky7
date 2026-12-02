import { Minus, Plus } from 'lucide-react';

export function StakeControls({
  stake,
  onChangeStake,
  config,
  balance,
  disabled,
  autoCountOption = 10,
  onChangeAutoCount,
  isAutoRolling = false,
  autoRemaining = 0,
  onStartAutoRoll,
  onStopAutoRoll,
  canAutoRoll = false,
  isRolling = false,
}) {
  const maxAllowed = Math.min(config.maxStake, balance);
  const step = Math.max(1, config.stakeStep);

  const clampStake = (next) => {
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

  const quickAmounts = [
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
    <div className="px-1 py-0.5 space-y-1.5 font-['Outfit',sans-serif]">
      {/* Header + Stake Stepper Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-['Cinzel',serif] text-xs font-black uppercase tracking-[0.18em] text-gold-300 pl-0.5">
          COINS
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Decrease stake"
            disabled={disabled || stake <= config.minStake}
            onClick={handleDecrement}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black/55 border border-gold-400/70 text-gold-300 hover:bg-crimson-800 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Minus className="h-4 w-4 stroke-[2.8]" />
          </button>

          <div className="flex h-8 w-32 items-center gap-1.5 rounded-xl bg-black/65 border border-gold-500/45 px-2.5 shadow-inner">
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
              className="w-full bg-transparent text-center text-sm font-extrabold text-amber-50 tabular-nums focus:outline-none"
            />
          </div>

          <button
            type="button"
            aria-label="Increase stake"
            disabled={disabled || stake + step > maxAllowed}
            onClick={handleIncrement}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black/55 border border-gold-400/70 text-gold-300 hover:bg-crimson-800 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Plus className="h-4 w-4 stroke-[2.8]" />
          </button>
        </div>
      </div>

      {/* Quick Stake Chips */}
      <div className="grid grid-cols-6 gap-1">
        <button
          type="button"
          disabled={disabled || stake >= maxAllowed}
          onClick={handleDouble}
          className="rounded-xl bg-black/50 border border-gold-400/60 py-1 text-[11px] font-black text-gold-300 hover:bg-crimson-800 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed transition"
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
              className={`rounded-xl py-1 text-[11px] font-bold transition border ${
                isActive
                  ? 'bg-gold-400 text-crimson-950 border-gold-200 shadow-sm font-black'
                  : 'bg-black/40 text-amber-100/90 border-gold-500/30 hover:border-gold-400/70 hover:text-gold-300'
              } disabled:opacity-35 disabled:cursor-not-allowed`}
            >
              {q.label}
            </button>
          );
        })}
      </div>

      {/* Auto Roll Row */}
      {onStartAutoRoll && onStopAutoRoll && (
        <div className="pt-1.5 border-t border-gold-500/20 flex items-center justify-between gap-1.5">
          {isAutoRolling ? (
            <>
              <span className="text-[11px] font-black tracking-wide text-gold-300 tabular-nums">
                AUTO ROLL • {autoRemaining} left
              </span>
              <button
                type="button"
                onClick={onStopAutoRoll}
                className="rounded-xl bg-red-600 px-4 py-1 text-[11px] font-black uppercase tracking-wide text-white shadow hover:bg-red-500 active:scale-95 transition"
              >
                Stop
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1">
                {[5, 10, 25, 50, 100].map((count) => {
                  const isSelectedCount = autoCountOption === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      disabled={isRolling}
                      onClick={() => onChangeAutoCount?.(count)}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-black transition border ${
                        isSelectedCount
                          ? 'bg-gold-400 text-crimson-950 border-gold-200 shadow-sm'
                          : 'bg-black/35 text-amber-200/80 border-gold-500/25 hover:text-gold-300'
                      } disabled:opacity-40`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canAutoRoll}
                onClick={onStartAutoRoll}
                className="shrink-0 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 px-3 py-1 font-['Cinzel',serif] text-[11px] font-black uppercase tracking-wider text-crimson-950 shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition"
              >
                Auto Roll
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
