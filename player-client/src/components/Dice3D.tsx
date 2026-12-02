import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Dice3DProps {
  value: number;
  rolling: boolean;
  label?: string;
  size?: 'sm' | 'lg';
  variant?: 0 | 1;
}

// Isometric top-face pip coordinates in a 100x100 viewBox
// Top diamond corners: Top(50,10), Right(88,30), Bottom(50,50), Left(12,30)
function projectTop(u: number, v: number): [number, number] {
  // u, v in [0, 1]
  const x = 50 + (u - v) * 34;
  const y = 12 + (u + v) * 18;
  return [x, y];
}

const TOP_PIPS_UV: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.25, 0.25],
    [0.75, 0.75],
  ],
  3: [
    [0.24, 0.24],
    [0.5, 0.5],
    [0.76, 0.76],
  ],
  4: [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ],
  5: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.5, 0.5],
    [0.24, 0.76],
    [0.76, 0.76],
  ],
  6: [
    [0.24, 0.22],
    [0.76, 0.22],
    [0.24, 0.5],
    [0.76, 0.5],
    [0.24, 0.78],
    [0.76, 0.78],
  ],
};

// Side face pips for realistic 3D look
function getSideFaces(topVal: number): { left: number; right: number } {
  const map: Record<number, { left: number; right: number }> = {
    1: { left: 2, right: 3 },
    2: { left: 4, right: 1 },
    3: { left: 5, right: 2 },
    4: { left: 1, right: 6 },
    5: { left: 3, right: 4 },
    6: { left: 4, right: 5 },
  };
  return map[topVal] ?? { left: 2, right: 3 };
}

function projectLeft(u: number, v: number): [number, number] {
  // Left face: TopLeft(12,30), TopRight(50,50), BotRight(50,90), BotLeft(12,70)
  const x = 14 + u * 34;
  const y = 32 + u * 18 + v * 36;
  return [x, y];
}

function projectRight(u: number, v: number): [number, number] {
  // Right face: TopLeft(50,50), TopRight(88,30), BotRight(88,70), BotLeft(50,90)
  const x = 52 + u * 34;
  const y = 50 - u * 18 + v * 36;
  return [x, y];
}

export function Dice3D({ value, rolling, label, size = 'sm', variant = 0 }: Dice3DProps) {
  const reducedMotion = useReducedMotion();
  const [rollingFace, setRollingFace] = useState(value);

  useEffect(() => {
    if (!rolling || reducedMotion) {
      setRollingFace(value);
      return;
    }
    const step = variant === 0 ? 1 : 2;
    const interval = window.setInterval(() => {
      setRollingFace((prev) => ((prev + step - 1) % 6) + 1);
    }, 90);
    return () => window.clearInterval(interval);
  }, [rolling, value, variant, reducedMotion]);

  const activeValue = rolling ? rollingFace : value;
  const safeValue = activeValue >= 1 && activeValue <= 6 ? activeValue : 1;
  const topPips = TOP_PIPS_UV[safeValue].map(([u, v]) => projectTop(u, v));
  const sides = getSideFaces(safeValue);
  const leftPips = TOP_PIPS_UV[sides.left].map(([u, v]) => projectLeft(u, v));
  const rightPips = TOP_PIPS_UV[sides.right].map(([u, v]) => projectRight(u, v));

  const sizeClass = size === 'lg' ? 'h-[68px] w-[68px]' : 'h-[56px] w-[56px]';

  return (
    <motion.div
      aria-label={label ?? `Die showing ${safeValue}`}
      animate={
        rolling && !reducedMotion
          ? {
              // Jump up -> roll in mid-air -> fall back down -> rebound & settle
              y: [0, -44, -36, 0, -14, 0],
              rotate: variant === 0 ? [0, 240, 620, 960, 1080, 1074] : [0, -240, -620, -960, -1080, -1074],
              scale: [1, 1.25, 1.22, 0.92, 1.08, 1],
            }
          : !reducedMotion
            ? {
                // Idle jump every ~3 seconds
                y: [0, -11, 0, -4, 0],
                rotate: variant === 0 ? [-4, -8, -4, -4, -4] : [4, 8, 4, 4, 4],
                scale: [1, 1.06, 0.98, 1.02, 1],
              }
            : { y: 0, rotate: 0, scale: 1 }
      }
      transition={
        rolling && !reducedMotion
          ? {
              duration: 1.5,
              times: [0, 0.25, 0.55, 0.78, 0.9, 1],
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : !reducedMotion
            ? {
                duration: 0.55,
                repeat: Infinity,
                repeatDelay: 2.45,
                delay: variant === 0 ? 0 : 0.12,
                ease: 'easeOut',
              }
            : { duration: 0.2 }
      }
      className={`relative ${sizeClass} drop-shadow-[0_8px_10px_rgba(0,0,0,0.75)] select-none`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`topFace-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EDE6D8" />
          </linearGradient>
          <linearGradient id={`leftFace-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DFD5C3" />
            <stop offset="100%" stopColor="#BDB19B" />
          </linearGradient>
          <linearGradient id={`rightFace-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9BEA8" />
            <stop offset="100%" stopColor="#9E927C" />
          </linearGradient>
        </defs>

        {/* Rounded Isometric Cube Body */}
        <path
          d="M50 8 Q54 8 58 10 L86 25 Q90 28 90 33 L90 67 Q90 72 86 75 L54 92 Q50 94 46 92 L14 75 Q10 72 10 67 L10 33 Q10 28 14 25 L42 10 Q46 8 50 8 Z"
          fill="#CFC4B0"
          stroke="#7A6D57"
          strokeWidth="2"
        />

        {/* Top Face */}
        <path
          d="M50 10 L88 30 L50 50 L12 30 Z"
          fill={`url(#topFace-${variant})`}
          stroke="#FFFFFF"
          strokeWidth="1"
        />
        {/* Left Face */}
        <path
          d="M12 30 L50 50 L50 90 L12 70 Z"
          fill={`url(#leftFace-${variant})`}
        />
        {/* Right Face */}
        <path
          d="M50 50 L88 30 L88 70 L50 90 Z"
          fill={`url(#rightFace-${variant})`}
        />

        {/* Top Face Pips (the rolled number) */}
        {topPips.map(([cx, cy], i) => (
          <ellipse
            key={`t-${i}`}
            cx={cx}
            cy={cy}
            rx="4.2"
            ry="2.6"
            fill={safeValue === 1 ? '#b91c1c' : '#1f1215'}
          />
        ))}

        {/* Left Face Pips */}
        {leftPips.map(([cx, cy], i) => (
          <ellipse
            key={`l-${i}`}
            cx={cx}
            cy={cy}
            rx="3.2"
            ry="3.8"
            fill="#2b1b1e"
            opacity="0.88"
          />
        ))}

        {/* Right Face Pips */}
        {rightPips.map(([cx, cy], i) => (
          <ellipse
            key={`r-${i}`}
            cx={cx}
            cy={cy}
            rx="3.2"
            ry="3.8"
            fill="#2b1b1e"
            opacity="0.82"
          />
        ))}
      </svg>
    </motion.div>
  );
}
