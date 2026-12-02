import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Dice3D } from './Dice3D';
import type { RollResponse } from '../types/api';

interface RollBowlOverlayProps {
  open: boolean;
  isRolling: boolean;
  diceValues: [number, number];
  result: RollResponse | null;
  onClose: () => void;
}

const FALLING_COINS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 7) % 88)}%`,
  delay: (i % 5) * 0.14,
  duration: 1.4 + (i % 4) * 0.25,
  size: 18 + (i % 3) * 6,
  rotate: i % 2 === 0 ? 360 : -360,
}));

export function RollBowlOverlay({
  open,
  isRolling,
  diceValues,
  result,
  onClose,
}: RollBowlOverlayProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open || isRolling) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isRolling, onClose]);

  if (!open) return null;

  const isWin = result?.result === 'WIN';

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={isRolling ? 'Rolling dice' : isWin ? 'You win' : 'You lost'}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!isRolling) onClose();
        }}
        className="fixed inset-y-0 left-1/2 -translate-x-1/2 z-50 w-full max-w-[430px] overflow-hidden bg-royal-crimson flex flex-col items-center justify-between py-12 px-5 select-none"
      >
        {/* Top dark vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/85 via-black/45 to-transparent"
        />

        {/* Falling Gold Coins on Win */}
        {!isRolling && isWin && !reducedMotion && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-20" aria-hidden="true">
            {FALLING_COINS.map((c) => (
              <motion.div
                key={c.id}
                initial={{ y: -40, opacity: 0, rotate: 0 }}
                animate={{ y: 720, opacity: [0, 1, 1, 0], rotate: c.rotate }}
                transition={{
                  duration: c.duration,
                  delay: c.delay,
                  repeat: Infinity,
                  ease: 'easeIn',
                }}
                style={{ left: c.left, width: c.size, height: c.size }}
                className="absolute top-0"
              >
                <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.6)]">
                  <circle cx="12" cy="12" r="10" fill="#F5B82E" stroke="#FFF3B0" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6.5" fill="#FFD54F" stroke="#D99414" strokeWidth="1" />
                </svg>
              </motion.div>
            ))}
          </div>
        )}

        {/* Top Status / Result Title */}
        <div className="relative z-10 mt-6 text-center min-h-[96px] flex flex-col items-center justify-center">
          {isRolling ? (
            <motion.h2
              animate={reducedMotion ? undefined : { opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              className="text-3xl font-black italic tracking-wider text-gold-400 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]"
            >
              ROLLING...
            </motion.h2>
          ) : result ? (
            <>
              <motion.h2
                initial={reducedMotion ? undefined : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                className="text-4xl font-black italic tracking-wide text-gold-400 drop-shadow-[0_4px_8px_rgba(0,0,0,0.95)]"
              >
                {isWin ? 'YOU WIN!' : 'YOU LOST!'}
              </motion.h2>

              {isWin && (
                <motion.div
                  initial={reducedMotion ? undefined : { y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.12 }}
                  className="mt-2.5 flex items-center gap-2"
                >
                  <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0 drop-shadow" aria-hidden="true">
                    <ellipse cx="12" cy="16" rx="8" ry="3.5" fill="#D99414" />
                    <ellipse cx="12" cy="13" rx="8" ry="3.5" fill="#F5B82E" stroke="#FFF3B0" strokeWidth="1" />
                    <ellipse cx="12" cy="10" rx="8" ry="3.5" fill="#FFD54F" stroke="#FFF3B0" strokeWidth="1" />
                  </svg>
                  <span className="text-2xl font-black text-white tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    {result.payout.toLocaleString()}
                  </span>
                </motion.div>
              )}
            </>
          ) : null}
        </div>

        {/* Center 3D Wooden-Rimmed Red-Felt Dice Bowl */}
        <div className="relative z-10 w-full flex items-center justify-center my-auto">
          <div
            className="relative flex items-center justify-center gap-7 w-[330px] h-[250px] rounded-[50%] bg-[radial-gradient(ellipse_at_center,#c81422_0%,#8f0813_68%,#590309_100%)] border-[14px] border-[#5c2310] shadow-[0_24px_45px_rgba(0,0,0,0.85),inset_0_12px_28px_rgba(0,0,0,0.75)] outline outline-2 outline-amber-900/80"
          >
            {/* Inner Gold Dotted Rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-[50%] border-2 border-dashed border-gold-400/75"
            />

            <div className="relative z-10 drop-shadow-[0_14px_12px_rgba(0,0,0,0.7)]">
              <Dice3D value={diceValues[0]} rolling={isRolling} size="lg" label="First die" />
            </div>
            <div className="relative z-10 drop-shadow-[0_14px_12px_rgba(0,0,0,0.7)]">
              <Dice3D value={diceValues[1]} rolling={isRolling} size="lg" label="Second die" />
            </div>
          </div>
        </div>

        {/* Bottom Tap Hint */}
        <div className="relative z-10 w-full flex flex-col items-center justify-end min-h-[36px]">
          {!isRolling && result && (
            <span className="text-[11px] font-semibold tracking-wide text-amber-100/60">
              Tap anywhere to continue
            </span>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
