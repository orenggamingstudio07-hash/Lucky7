import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Dice3DProps {
  value: number;
  rolling: boolean;
  targetValue?: number | null;
  label?: string;
  size?: 'sm' | 'lg';
  variant?: 0 | 1;
}

const PIPS_BY_FACE: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

// Target inner-cube (rotateX, rotateY) angles so that face N points UP to TOP (-Y),
// which faces the viewer cleanly when the tray tilts the cube at restTiltX = -56deg.
const FACE_ANGLES: Record<number, { x: number; y: number }> = {
  1: { x: 90, y: 0 },
  2: { x: 0, y: 0 },
  3: { x: 90, y: -90 },
  4: { x: 90, y: 90 },
  5: { x: 180, y: 0 },
  6: { x: -90, y: 0 },
};

function DieFace({
  face,
  transform,
  shade,
}: {
  face: number;
  transform: string;
  shade: string;
}) {
  const pips = PIPS_BY_FACE[face];
  return (
    <div
      style={{
        transform,
        backfaceVisibility: 'hidden',
        background: shade,
      }}
      className="absolute inset-0 rounded-[10px] border border-[#b59f79] shadow-[inset_0_0_6px_rgba(0,0,0,0.14)] flex items-center justify-center"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={face === 1 ? 11.5 : 8}
            fill={face === 1 ? '#b91c1c' : '#1f1215'}
          />
        ))}
      </svg>
    </div>
  );
}

export function Dice3D({
  value,
  rolling,
  targetValue = null,
  label,
  size = 'sm',
  variant = 0,
}: Dice3DProps) {
  const reducedMotion = useReducedMotion();
  const safeVal = value >= 1 && value <= 6 ? value : 1;
  const initialAngle = FACE_ANGLES[safeVal];

  const [cubeRot, setCubeRot] = useState<{ x: number; y: number }>({
    x: initialAngle.x,
    y: initialAngle.y,
  });
  const turnsRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevRollingRef = useRef(false);

  useEffect(() => {
    const startedRolling = rolling && !prevRollingRef.current;
    prevRollingRef.current = rolling;

    if (reducedMotion) {
      const face = targetValue ?? safeVal;
      const a = FACE_ANGLES[face] ?? FACE_ANGLES[1];
      setCubeRot({ x: turnsRef.current.x * 360 + a.x, y: turnsRef.current.y * 360 + a.y });
      return;
    }

    if (startedRolling) {
      // Initial tumble kick while waiting for backend response
      turnsRef.current.x += variant === 0 ? 1 : -1;
      turnsRef.current.y += variant === 0 ? 1 : 2;
      const kickFace = ((safeVal + variant) % 6) + 1;
      const a = FACE_ANGLES[kickFace];
      setCubeRot({
        x: turnsRef.current.x * 360 + a.x,
        y: turnsRef.current.y * 360 + a.y,
      });
    }
  }, [rolling, variant, reducedMotion, safeVal, targetValue]);

  // When backend result arrives during the roll, smoothly roll onto exact targetValue
  useEffect(() => {
    if (!rolling || targetValue === null || reducedMotion) return;
    const face = targetValue >= 1 && targetValue <= 6 ? targetValue : 1;
    const a = FACE_ANGLES[face];
    turnsRef.current.x += variant === 0 ? 2 : -2;
    turnsRef.current.y += variant === 0 ? 2 : 1;
    setCubeRot({
      x: turnsRef.current.x * 360 + a.x,
      y: turnsRef.current.y * 360 + a.y,
    });
  }, [rolling, targetValue, variant, reducedMotion]);

  // Keep synced when not rolling
  useEffect(() => {
    if (rolling) return;
    const a = FACE_ANGLES[safeVal];
    setCubeRot({
      x: turnsRef.current.x * 360 + a.x,
      y: turnsRef.current.y * 360 + a.y,
    });
  }, [rolling, safeVal]);

  const pxSize = size === 'lg' ? 54 : 46;
  const half = pxSize / 2;
  const dir = variant === 0 ? 1 : -1;
  const restTiltX = -56;
  const restTiltY = variant === 0 ? 16 : -16;
  const restTiltZ = variant === 0 ? -8 : 8;

  return (
    <div
      style={{ width: pxSize, height: pxSize, perspective: 460 }}
      className="relative select-none"
      aria-label={label ?? `Die showing ${safeVal}`}
    >
      {/* Grounded Felt Contact Shadow */}
      <motion.div
        aria-hidden="true"
        animate={
          rolling && !reducedMotion
            ? {
                x: [0, 14 * dir, 20 * dir, 8 * dir, 0],
                y: [8, 18, 7, 11, 8],
                scale: [0.95, 0.72, 1.0, 0.86, 0.95],
                opacity: [0.6, 0.28, 0.65, 0.42, 0.6],
              }
            : { x: 0, y: 8, scale: 0.95, opacity: 0.6 }
        }
        transition={
          rolling && !reducedMotion
            ? {
                duration: variant === 0 ? 1.52 : 1.6,
                delay: variant === 0 ? 0 : 0.08,
                times: [0, 0.25, 0.54, 0.8, 1],
                ease: 'easeOut',
              }
            : { duration: 0.2 }
        }
        className="pointer-events-none absolute inset-x-1 bottom-0 h-3.5 rounded-full bg-black/80 blur-[4px]"
      />

      {/* 3D Trajectory Wrapper (arc + bounce across tray + subtle 3D viewing tilt) */}
      <motion.div
        style={{ transformStyle: 'preserve-3d' }}
        animate={
          rolling && !reducedMotion
            ? {
                x: [0, 14 * dir, 20 * dir, 8 * dir, 0],
                y: [0, -18, 2, -7, 0],
                rotateX: restTiltX,
                rotateY: restTiltY,
                rotateZ: [restTiltZ, restTiltZ + 12 * dir, restTiltZ - 6 * dir, restTiltZ + 3 * dir, restTiltZ],
                scale: [1, 1.12, 0.96, 1.04, 1],
              }
            : {
                x: 0,
                y: 0,
                rotateX: restTiltX,
                rotateY: restTiltY,
                rotateZ: restTiltZ,
                scale: 1,
              }
        }
        transition={
          rolling && !reducedMotion
            ? {
                duration: variant === 0 ? 1.52 : 1.6,
                delay: variant === 0 ? 0 : 0.08,
                times: [0, 0.25, 0.54, 0.8, 1],
                ease: 'easeOut',
              }
            : { duration: 0.25, ease: 'easeOut' }
        }
        className="relative h-full w-full"
      >
        {/* True 6-Face 3D Cube */}
        <motion.div
          style={{ transformStyle: 'preserve-3d' }}
          animate={{
            rotateX: cubeRot.x,
            rotateY: cubeRot.y,
          }}
          transition={
            reducedMotion
              ? { duration: 0.1 }
              : {
                  duration: rolling ? (variant === 0 ? 1.42 : 1.5) : 0.25,
                  ease: [0.16, 1, 0.3, 1],
                }
          }
          className="relative h-full w-full"
        >
          {/* Solid ivory inner core planes so rounded corners never show gaps */}
          <div aria-hidden="true" className="absolute inset-[2px] rounded-[9px] bg-[#dfd2ba]" />
          <div aria-hidden="true" style={{ transform: 'rotateY(90deg)' }} className="absolute inset-[2px] rounded-[9px] bg-[#dfd2ba]" />
          <div aria-hidden="true" style={{ transform: 'rotateX(90deg)' }} className="absolute inset-[2px] rounded-[9px] bg-[#dfd2ba]" />

          <DieFace
            face={1}
            transform={`rotateY(0deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #fffdf8 0%, #efe6d3 100%)"
          />
          <DieFace
            face={6}
            transform={`rotateY(180deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #f5eedf 0%, #dfd2ba 100%)"
          />
          <DieFace
            face={3}
            transform={`rotateY(90deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #f2ead8 0%, #d8cab0 100%)"
          />
          <DieFace
            face={4}
            transform={`rotateY(-90deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #f7f1e3 0%, #e1d4bc 100%)"
          />
          <DieFace
            face={2}
            transform={`rotateX(90deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #ffffff 0%, #f4ecdc 100%)"
          />
          <DieFace
            face={5}
            transform={`rotateX(-90deg) translateZ(${half}px)`}
            shade="linear-gradient(145deg, #ebe1cc 0%, #cfc0a4 100%)"
          />
        </motion.div>
      </motion.div>
    </div>
  );
}
