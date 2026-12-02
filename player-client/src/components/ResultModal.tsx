import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, RotateCcw } from 'lucide-react';
import type { RollResponse } from '../types/api';

interface ResultModalProps {
  result: RollResponse | null;
  onClose: () => void;
}

const CONFETTI_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: (i - 9) * 22,
  y: -120 - (i % 4) * 35,
  rotate: (i % 2 === 0 ? 1 : -1) * (120 + i * 25),
  color: ['#FFD54F', '#34D399', '#FBBF24', '#F87171', '#A7F3D0'][i % 5],
}));

export function ResultModal({ result, onClose }: ResultModalProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result, onClose]);

  if (!result) return null;

  const isWin = result.result === 'WIN';
  const netProfit = result.payout - result.stake;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.85, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className={`relative w-full max-w-md overflow-hidden rounded-3xl p-6 sm:p-8 text-center shadow-2xl border-2 ${
            isWin
              ? 'bg-gradient-to-b from-emerald-900 via-crimson-900 to-crimson-950 border-gold-400 shadow-gold'
              : 'bg-gradient-to-b from-crimson-800 to-crimson-950 border-orange-500/60'
          }`}
        >
          {isWin && !reducedMotion && (
            <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center" aria-hidden="true">
              {CONFETTI_PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{ x: p.x, y: p.y, opacity: 0, rotate: p.rotate, scale: 0.6 }}
                  transition={{ duration: 1.25, ease: 'easeOut' }}
                  style={{ backgroundColor: p.color }}
                  className="absolute h-2.5 w-2.5 rounded-sm"
                />
              ))}
            </div>
          )}

          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-black/30 border border-gold-400/50">
            {isWin ? (
              <Sparkles className="h-7 w-7 text-gold-300" />
            ) : (
              <RotateCcw className="h-7 w-7 text-orange-400" />
            )}
          </div>

          <h2
            id="result-modal-title"
            className={`text-3xl font-black tracking-wide ${
              isWin ? 'text-gold-300' : 'text-orange-300'
            }`}
          >
            {isWin ? 'YOU WIN!' : 'TRY AGAIN'}
          </h2>

          <p className="mt-1 text-sm text-amber-100/80">
            Dice rolled {result.diceOne} + {result.diceTwo} ={' '}
            <span className="font-bold text-white">{result.total}</span>
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-black/35 p-4 border border-white/10">
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-200/70">
                {isWin ? 'Gross Payout' : 'Stake Lost'}
              </div>
              <div
                className={`mt-1 text-xl font-extrabold tabular-nums ${
                  isWin ? 'text-emerald-300' : 'text-orange-300'
                }`}
              >
                {isWin ? `+${result.payout.toLocaleString()}` : `-${result.stake.toLocaleString()}`} coins
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-200/70">
                {isWin ? 'Net Profit' : 'New Balance'}
              </div>
              <div className="mt-1 text-xl font-extrabold text-gold-300 tabular-nums">
                {isWin ? `+${netProfit.toLocaleString()}` : result.balanceAfter.toLocaleString()} coins
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-2xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 py-3.5 text-base font-black text-crimson-950 shadow-gold hover:brightness-105 active:scale-[0.99] transition"
          >
            Play Again
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
