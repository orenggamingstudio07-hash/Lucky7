import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, History } from 'lucide-react';
import { playerApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import { OptionCards } from '../components/OptionCards';
import { StakeControls } from '../components/StakeControls';
import { Dice3D } from '../components/Dice3D';
import { soundFx } from '../utils/sound';
import type { BetOption, RollResponse } from '../types/api';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `roll-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function GamePage() {
  const { user, soundEnabled, setCoinBalance } = usePlayerStore();
  const queryClient = useQueryClient();

  const [selectedOption, setSelectedOption] = useState<BetOption | null>(null);
  const [stake, setStake] = useState<number>(100);
  const [isRolling, setIsRolling] = useState(false);
  const [diceValues, setDiceValues] = useState<[number, number]>([3, 4]);
  const [modalResult, setModalResult] = useState<RollResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: config, isLoading: configLoading } = useQuery({
    queryKey: ['gameConfig'],
    queryFn: playerApi.getConfig,
  });

  const { data: historyData } = useQuery({
    queryKey: ['recentRounds'],
    queryFn: () => playerApi.getHistory(0, 7),
  });

  useEffect(() => {
    if (config && stake < config.minStake) {
      setStake(config.minStake);
    }
  }, [config, stake]);

  const balance = user?.coinBalance ?? 0;

  const isStakeValid =
    !!config &&
    stake >= config.minStake &&
    stake <= config.maxStake &&
    stake <= balance &&
    (config.stakeStep <= 1 || stake % config.stakeStep === 0);

  const canRoll =
    !!config &&
    config.gameEnabled &&
    selectedOption !== null &&
    isStakeValid &&
    !isRolling;

  const handleRoll = async () => {
    if (!canRoll || !selectedOption) return;
    setErrorMsg(null);
    setIsRolling(true);
    soundFx.playRoll(soundEnabled);

    const animStart = Date.now();

    try {
      const idempotencyKey = createIdempotencyKey();
      const response = await playerApi.rollDice(
        { selectedOption, stake },
        idempotencyKey
      );

      const elapsed = Date.now() - animStart;
      const remainingWait = Math.max(0, 1600 - elapsed);

      window.setTimeout(() => {
        setDiceValues([response.diceOne, response.diceTwo]);
        setCoinBalance(response.balanceAfter);
        setIsRolling(false);
        setModalResult(response);
        if (response.result === 'WIN') {
          soundFx.playWin(soundEnabled);
        } else {
          soundFx.playLoss(soundEnabled);
        }
        queryClient.invalidateQueries({ queryKey: ['recentRounds'] });
      }, remainingWait);
    } catch (err) {
      setIsRolling(false);
      setErrorMsg(extractApiError(err, 'Could not complete roll. Please try again.'));
    }
  };

  if (configLoading || !config) {
    return (
      <div className="px-4 py-12 text-center text-sm text-amber-200">
        Loading game table...
      </div>
    );
  }

  return (
    <main className="flex-1 min-h-0 flex flex-col justify-evenly px-3.5 pt-0.5 pb-2 gap-0.5 overflow-hidden">
      {!config.gameEnabled && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/80 px-3 py-2 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Game is currently paused by the administrator.</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/50 bg-red-950/80 px-3 py-2 text-xs text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Select Option Heading */}
      <div className="text-center">
        <h1 className="text-lg font-black italic tracking-wide text-white drop-shadow">
          Select Option
        </h1>
      </div>

      {/* 3 Golden Option Cards */}
      <OptionCards
        selectedOption={selectedOption}
        onSelect={setSelectedOption}
        stake={stake}
        config={config}
        disabled={isRolling || !config.gameEnabled}
      />

      {/* BET Controls */}
      <StakeControls
        stake={stake}
        onChangeStake={setStake}
        config={config}
        balance={balance}
        disabled={isRolling || !config.gameEnabled}
      />

      {stake > balance && (
        <p className="text-center text-xs font-semibold text-red-300">
          Stake exceeds your available balance ({balance.toLocaleString()} coins).
        </p>
      )}

      {/* Oval Red-Felt Dice Tray & Roll Dice Button (rolls inline right here) */}
      <div className="relative flex flex-col items-center justify-center pt-1">
        {/* Inline Win/Loss Toast right above the tray */}
        <AnimatePresence>
          {!isRolling && modalResult && (
            <motion.div
              key={modalResult.roundId}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className={`mb-1.5 inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-black tracking-wide shadow-lg border ${
                modalResult.result === 'WIN'
                  ? 'bg-emerald-950/90 border-emerald-400 text-gold-300 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                  : 'bg-black/80 border-red-400/60 text-amber-200'
              }`}
            >
              <span>{modalResult.result === 'WIN' ? 'YOU WIN!' : 'YOU LOST!'}</span>
              <span className="text-white/80">• Total {modalResult.total}</span>
              <span className={modalResult.result === 'WIN' ? 'text-emerald-300' : 'text-red-300'}>
                {modalResult.result === 'WIN'
                  ? `+${modalResult.payout.toLocaleString()}`
                  : `-${modalResult.stake.toLocaleString()}`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          onClick={() => {
            if (canRoll) handleRoll();
          }}
          className={`relative flex items-center justify-center h-[min(126px,18dvh)] aspect-[300/170] ${
            canRoll ? 'cursor-pointer' : ''
          }`}
        >
          {/* 3D Mahogany & Red-Felt Oval Tray SVG */}
          <svg
            viewBox="0 0 300 170"
            className="absolute inset-0 h-full w-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.85)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="woodRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7a3418" />
                <stop offset="50%" stopColor="#521d0b" />
                <stop offset="100%" stopColor="#331005" />
              </linearGradient>
              <radialGradient id="redFelt" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#e01626" />
                <stop offset="70%" stopColor="#990612" />
                <stop offset="100%" stopColor="#520208" />
              </radialGradient>
            </defs>
            <ellipse cx="150" cy="88" rx="145" ry="78" fill="url(#woodRim)" stroke="#2b0c03" strokeWidth="3" />
            <ellipse cx="150" cy="83" rx="124" ry="62" fill="url(#redFelt)" stroke="#f5b82e" strokeWidth="2" strokeDasharray="3 5" />
          </svg>

          {/* Left 3D Die */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-300 ${
              isRolling ? 'left-14' : 'left-6'
            }`}
          >
            <Dice3D value={diceValues[0]} rolling={isRolling} variant={0} label="First die" />
          </div>

          {/* Right 3D Die */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-300 ${
              isRolling ? 'right-14' : 'right-6'
            }`}
          >
            <Dice3D value={diceValues[1]} rolling={isRolling} variant={1} label="Second die" />
          </div>

          <button
            type="button"
            disabled={!canRoll}
            onClick={(e) => {
              e.stopPropagation();
              handleRoll();
            }}
            aria-label="ROLL DICE"
            className={`relative z-10 flex flex-col items-center justify-center px-6 py-2 text-center hover:scale-105 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition ${
              isRolling ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <span className="text-2xl font-black italic leading-none text-gold-300 drop-shadow-[0_3px_4px_rgba(0,0,0,0.95)]">
              Roll
            </span>
            <span className="text-2xl font-black italic leading-tight text-gold-300 drop-shadow-[0_3px_4px_rgba(0,0,0,0.95)]">
              Dice
            </span>
          </button>
        </div>
      </div>

      {/* Bottom 7-Cell Recent Totals Strip & History Button */}
      <div className="relative flex items-center justify-center pt-0.5">
        <a
          href="/history"
          aria-label="History"
          title="History"
          className="absolute left-0 inline-flex items-center gap-1 rounded-full border-2 border-gold-400 bg-gradient-to-b from-amber-700 to-amber-950 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-gold-300 shadow-md hover:brightness-110 transition"
        >
          <History className="h-3.5 w-3.5 shrink-0" />
          <span>History</span>
        </a>

        <div className="grid grid-cols-7 rounded border-2 border-gold-400/80 bg-black/55 divide-x divide-gold-400/50 shadow-inner">
          {Array.from({ length: 7 }, (_, idx) => {
            const round = historyData?.content[idx];
            return (
              <span
                key={round ? round.id : `empty-${idx}`}
                title={round ? `Total ${round.total} (${round.result})` : undefined}
                className="flex h-6 w-6 items-center justify-center text-xs font-black text-white tabular-nums"
              >
                {round ? round.total : ''}
              </span>
            );
          })}
        </div>
      </div>

    </main>
  );
}
