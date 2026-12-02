import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { BetOption, GameConfig } from '../types/api';

interface OptionCardsProps {
  selectedOption: BetOption | null;
  onSelect: (option: BetOption) => void;
  stake: number;
  config: GameConfig;
  disabled: boolean;
}

export function OptionCards({
  selectedOption,
  onSelect,
  stake,
  config,
  disabled,
}: OptionCardsProps) {
  const options: {
    key: BetOption;
    title: string;
    multiplier: number;
  }[] = [
      { key: 'LOW', title: '2 TO 6', multiplier: config.lowMultiplier },
      { key: 'SEVEN', title: '7', multiplier: config.sevenMultiplier },
      { key: 'HIGH', title: '8 TO 12', multiplier: config.highMultiplier },
    ];

  return (
    <div
      className="grid grid-cols-3 gap-2 pt-0.5"
      role="radiogroup"
      aria-label="Select your dice outcome"
    >
      {options.map((opt) => {
        const isSelected = selectedOption === opt.key;
        const potentialWin = stake * opt.multiplier;
        return (
          <motion.button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            whileHover={disabled ? undefined : { y: -2 }}
            whileTap={disabled ? undefined : { scale: 0.97 }}
            onClick={() => onSelect(opt.key)}
            className={`relative h-[min(210px,30dvh)] aspect-[180/295] max-w-full mx-auto select-none text-center transition-all outline-none focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent] ${isSelected
              ? 'scale-[1.04] drop-shadow-[0_0_16px_rgba(74,222,128,0.95)]'
              : 'drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)] hover:brightness-105'
              } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {/* Transparent-Background Card SVG Artwork */}
            <img
              src="/assets/card-gold.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {/* Multiplier Text in Larger Top Seal */}
            <span className="absolute top-[8.6%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-[15px] font-black leading-none text-[#FFE838] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {opt.multiplier}x
            </span>

            {/* Card Title */}
            <span className="absolute top-[23%] inset-x-1 text-[20px] font-black tracking-tight text-[#4D1C00] leading-none drop-shadow-[0_1px_0_rgba(255,235,120,0.65)]">
              {opt.title}
            </span>

            {/* Center Selection Checkmark Overlay */}
            <div
              className={`absolute top-[54.6%] left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-[45px] w-[45px] items-center justify-center rounded-full transition ${isSelected
                ? 'ring-2 ring-[#4ade80] shadow-[0_0_12px_rgba(74,222,128,0.95)] text-[#22c55e]'
                : 'text-transparent'
                }`}
            >
              <Check className="h-6 w-6 stroke-[4]" />
            </div>

            {/* WIN Label */}
            <span className="absolute top-[70%] inset-x-1 text-[13px] font-black uppercase tracking-wider text-[#4D1C00]">
              WIN
            </span>

            {/* Bottom Coin Payout */}
            <div className="absolute top-[80%] h-[13.5%] inset-x-[6.5%] flex items-center justify-between px-1.5">
              <svg viewBox="0 0 32 28" className="h-6 w-6 -ml-0.5 shrink-0 drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]" aria-hidden="true">
                <ellipse cx="11" cy="22" rx="8" ry="3.2" fill="#9E6000" />
                <ellipse cx="11" cy="19" rx="8" ry="3.2" fill="#E89E12" stroke="#FFF3B0" strokeWidth="1" />
                <ellipse cx="11" cy="16" rx="8" ry="3.2" fill="#F5B82E" stroke="#FFF3B0" strokeWidth="1" />
                <ellipse cx="11" cy="13" rx="8" ry="3.2" fill="#F5B82E" stroke="#FFF3B0" strokeWidth="1" />
                <ellipse cx="11" cy="10" rx="8" ry="3.2" fill="#FFE066" stroke="#FFF8CC" strokeWidth="1.1" />
                <circle cx="22" cy="18" r="6" fill="#FFD54F" stroke="#9E6000" strokeWidth="1.3" />
                <circle cx="22" cy="18" r="3.2" fill="none" stroke="#FFF8CC" strokeWidth="1" />
              </svg>
              <span className="flex-1 text-center text-[12.5px] font-black text-white tabular-nums whitespace-nowrap leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                {potentialWin.toLocaleString()} coins
              </span>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
