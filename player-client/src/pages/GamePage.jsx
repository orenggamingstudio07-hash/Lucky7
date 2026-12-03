import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { playerApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import { OptionCards } from '../components/OptionCards';
import { StakeControls } from '../components/StakeControls';
import { Dice3D } from '../components/Dice3D';
import { ResultModal } from '../components/ResultModal';
import { soundFx } from '../utils/sound';
import { exitGame, getStoredLaunchMeta } from '../utils/launchSession';
const CONFIG_CACHE_KEY = 'lucky7_cached_config';
function loadCachedConfig() {
    try {
        const raw = localStorage.getItem(CONFIG_CACHE_KEY);
        return raw ? JSON.parse(raw) : undefined;
    }
    catch {
        return undefined;
    }
}
function createIdempotencyKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `roll-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
export function GamePage() {
    const { user, soundEnabled, setCoinBalance } = usePlayerStore();
    const queryClient = useQueryClient();
    const [selectedOption, setSelectedOption] = useState(null);
    const [stake, setStake] = useState(100);
    const [isRolling, setIsRolling] = useState(false);
    const [diceValues, setDiceValues] = useState([3, 4]);
    const [pendingDiceValues, setPendingDiceValues] = useState(null);
    const [modalResult, setModalResult] = useState(null);
    const [isAwaitingModal, setIsAwaitingModal] = useState(false);
    const [sessionExpired, setSessionExpired] = useState(false);
    const [autoCountOption, setAutoCountOption] = useState(10);
    const [isAutoRolling, setIsAutoRolling] = useState(false);
    const [autoRemaining, setAutoRemaining] = useState(0);
    const [errorMsg, setErrorMsg] = useState(null);
    const launchMeta = getStoredLaunchMeta();
    const rollTimerRef = useRef(undefined);
    const modalTimerRef = useRef(undefined);
    const autoNextTimerRef = useRef(undefined);
    useEffect(() => {
        return () => {
            if (rollTimerRef.current !== undefined) {
                window.clearTimeout(rollTimerRef.current);
            }
            if (modalTimerRef.current !== undefined) {
                window.clearTimeout(modalTimerRef.current);
            }
            if (autoNextTimerRef.current !== undefined) {
                window.clearTimeout(autoNextTimerRef.current);
            }
        };
    }, []);
    const { data: config, isLoading: configLoading } = useQuery({
        queryKey: ['gameConfig'],
        queryFn: async () => {
            const fresh = await playerApi.getConfig();
            try {
                localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(fresh));
            }
            catch {
                // Ignore storage quota errors
            }
            return fresh;
        },
        placeholderData: loadCachedConfig,
        staleTime: 3_000,
        refetchInterval: 5_000,
        refetchOnWindowFocus: true,
    });
    useEffect(() => {
        if (config && stake < config.minStake) {
            setStake(config.minStake);
        }
    }, [config, stake]);
    const balance = user?.coinBalance ?? 0;
    const isStakeValid = !!config &&
        stake >= config.minStake &&
        stake <= config.maxStake &&
        stake <= balance &&
        (config.stakeStep <= 1 || stake % config.stakeStep === 0);
    const canRoll = !!config &&
        config.gameEnabled &&
        !sessionExpired &&
        selectedOption !== null &&
        isStakeValid &&
        !isRolling &&
        !isAwaitingModal &&
        modalResult === null;
    const handleRoll = async () => {
        if (!canRoll || !selectedOption)
            return;
        setErrorMsg(null);
        setPendingDiceValues(null);
        setIsAwaitingModal(false);
        setIsRolling(true);
        soundFx.playRoll(soundEnabled);
        const animStart = Date.now();
        try {
            const idempotencyKey = createIdempotencyKey();
            const response = await playerApi.rollDice({ selectedOption, stake }, idempotencyKey);
            setPendingDiceValues([response.diceOne, response.diceTwo]);
            const elapsed = Date.now() - animStart;
            // Ensure enough time for the 3D cube to finish its landing rotation even on slow internet
            const remainingWait = Math.max(950, 1650 - elapsed);
            if (rollTimerRef.current !== undefined) {
                window.clearTimeout(rollTimerRef.current);
            }
            if (modalTimerRef.current !== undefined) {
                window.clearTimeout(modalTimerRef.current);
            }
            rollTimerRef.current = window.setTimeout(() => {
                setDiceValues([response.diceOne, response.diceTwo]);
                setPendingDiceValues(null);
                setCoinBalance(response.balanceAfter);
                setIsRolling(false);
                setIsAwaitingModal(true);
                if (response.result === 'WIN') {
                    soundFx.playWin(soundEnabled);
                }
                else {
                    soundFx.playLoss(soundEnabled);
                }
                queryClient.invalidateQueries({ queryKey: ['recentRounds'] });
                modalTimerRef.current = window.setTimeout(() => {
                    setIsAwaitingModal(false);
                    setModalResult(response);
                }, 700);
            }, remainingWait);
        }
        catch (err) {
            setPendingDiceValues(null);
            setIsAwaitingModal(false);
            setIsRolling(false);
            setIsAutoRolling(false);
            setAutoRemaining(0);
            const msg = extractApiError(err, 'Could not complete roll. Please try again.');
            if (/session expired|err-0011|err-0012|err-0013/i.test(msg)) {
                setSessionExpired(true);
            }
            setErrorMsg(msg);
        }
    };

    const stopAutoRoll = () => {
        setIsAutoRolling(false);
        setAutoRemaining(0);
        if (autoNextTimerRef.current !== undefined) {
            window.clearTimeout(autoNextTimerRef.current);
            autoNextTimerRef.current = undefined;
        }
    };

    const startAutoRoll = () => {
        if (!canRoll) return;
        setIsAutoRolling(true);
        setAutoRemaining(autoCountOption);
        handleRoll();
    };

    // Auto-close result popup and trigger next roll when Auto Roll is active
    useEffect(() => {
        if (!isAutoRolling || !modalResult) return;

        autoNextTimerRef.current = window.setTimeout(() => {
            setModalResult(null);
            const nextLeft = autoRemaining - 1;
            const hasEnoughBalance = !!config && stake <= balance && config.gameEnabled && !sessionExpired;
            if (nextLeft <= 0 || !hasEnoughBalance) {
                setIsAutoRolling(false);
                setAutoRemaining(0);
                return;
            }
            setAutoRemaining(nextLeft);
        }, 1100);

        return () => {
            if (autoNextTimerRef.current !== undefined) {
                window.clearTimeout(autoNextTimerRef.current);
            }
        };
    }, [isAutoRolling, modalResult, autoRemaining, config, stake, balance, sessionExpired]);

    // Trigger next auto roll once modal closes and dice are idle
    useEffect(() => {
        if (!isAutoRolling || isRolling || isAwaitingModal || modalResult !== null) return;
        if (autoRemaining <= 0) return;
        if (!canRoll) {
            setIsAutoRolling(false);
            setAutoRemaining(0);
            return;
        }
        const t = window.setTimeout(() => {
            handleRoll();
        }, 250);
        return () => window.clearTimeout(t);
    }, [isAutoRolling, isRolling, isAwaitingModal, modalResult, autoRemaining, canRoll]);
    if (configLoading || !config) {
        return (<div className="px-4 py-12 text-center text-sm text-amber-200">
        Loading game table...
      </div>);
    }
    return (<main className="flex-1 min-h-0 flex flex-col justify-evenly px-3 pt-0 pb-1.5 gap-0.5 overflow-hidden">
      {!config.gameEnabled && (<div role="alert" className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/80 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400"/>
          <span>Game is currently paused by the administrator.</span>
        </div>)}

      {errorMsg && (<div role="alert" className="rounded-xl border border-red-400/50 bg-red-950/80 px-3 py-2 text-xs text-red-200 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          {sessionExpired && launchMeta?.closeUrl && (<button type="button" onClick={() => exitGame(launchMeta.closeUrl)} className="shrink-0 rounded-lg bg-gold-400 px-2.5 py-1 text-[11px] font-black text-crimson-950 hover:brightness-105">
              Return to Lobby
            </button>)}
        </div>)}

      {/* Select Option Heading */}
      <div className="text-center">
        <h1 className="text-lg font-black italic tracking-wide text-white drop-shadow">
          Select Option
        </h1>
      </div>

      {/* 3 Golden Option Cards */}
      <OptionCards selectedOption={selectedOption} onSelect={setSelectedOption} stake={stake} config={config} disabled={isRolling || isAutoRolling || !config.gameEnabled}/>

      {/* Oval Red-Felt Dice Tray & Roll Dice Button (rolls inline right here) */}
      <div className="relative shrink-0 flex flex-col items-center justify-center">
        <div onClick={() => {
            if (canRoll)
                handleRoll();
        }} className={`relative flex items-center justify-center w-full max-w-[366px] h-[min(178px,24dvh)] ${canRoll ? 'cursor-pointer' : ''}`}>
          {/* 3D Mahogany & Red-Felt Oval Tray SVG */}
          <svg viewBox="0 0 360 210" preserveAspectRatio="none" className="absolute inset-0 h-full w-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.85)]" aria-hidden="true">
            <defs>
              <linearGradient id="woodRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7a3418"/>
                <stop offset="50%" stopColor="#521d0b"/>
                <stop offset="100%" stopColor="#331005"/>
              </linearGradient>
              <radialGradient id="redFelt" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#e01626"/>
                <stop offset="70%" stopColor="#990612"/>
                <stop offset="100%" stopColor="#520208"/>
              </radialGradient>
            </defs>
            <ellipse cx="180" cy="108" rx="174" ry="96" fill="url(#woodRim)" stroke="#2b0c03" strokeWidth="3"/>
            <ellipse cx="180" cy="103" rx="150" ry="78" fill="url(#redFelt)" stroke="#f5b82e" strokeWidth="2" strokeDasharray="3 5"/>
          </svg>

          {/* Left 3D Die */}
          <div className="absolute left-[72px] top-1/2 -translate-y-1/2 pointer-events-none">
            <Dice3D value={diceValues[0]} targetValue={pendingDiceValues?.[0] ?? null} rolling={isRolling} size="lg" variant={0} label="First die"/>
          </div>

          {/* Right 3D Die */}
          <div className="absolute right-[72px] top-1/2 -translate-y-1/2 pointer-events-none">
            <Dice3D value={diceValues[1]} targetValue={pendingDiceValues?.[1] ?? null} rolling={isRolling} size="lg" variant={1} label="Second die"/>
          </div>

          <button type="button" disabled={!canRoll} onClick={(e) => {
            e.stopPropagation();
            handleRoll();
        }} aria-label="ROLL DICE" className={`relative z-10 flex flex-col items-center justify-center px-6 py-2 text-center hover:scale-105 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition ${isRolling ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <span className="text-2xl font-black italic leading-none text-gold-300 drop-shadow-[0_3px_4px_rgba(0,0,0,0.95)]">
              Roll
            </span>
            <span className="text-2xl font-black italic leading-tight text-gold-300 drop-shadow-[0_3px_4px_rgba(0,0,0,0.95)]">
              Dice
            </span>
          </button>
        </div>
      </div>

      {stake > balance && (<p className="text-center text-xs font-semibold text-red-300">
          Stake exceeds your available balance ({balance.toLocaleString()} coins).
        </p>)}

      {/* BET Controls + Auto Roll (bottom) */}
      <StakeControls stake={stake} onChangeStake={setStake} config={config} balance={balance} disabled={isRolling || isAutoRolling || !config.gameEnabled} autoCountOption={autoCountOption} onChangeAutoCount={setAutoCountOption} isAutoRolling={isAutoRolling} autoRemaining={autoRemaining} onStartAutoRoll={startAutoRoll} onStopAutoRoll={stopAutoRoll} canAutoRoll={canRoll} isRolling={isRolling}/>

      <ResultModal result={modalResult} onClose={() => {
            stopAutoRoll();
            setModalResult(null);
        }}/>
    </main>);
}
