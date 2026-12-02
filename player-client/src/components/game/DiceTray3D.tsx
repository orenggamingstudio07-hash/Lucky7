import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import type { RoundResult } from '../../types/api';

interface DiceTray3DProps {
  outcome: RoundResult | null;
  showOutcomeGlow: boolean;
}

const STUD_COUNT = 24;

export function DiceTray3D({ outcome, showOutcomeGlow }: DiceTray3DProps) {
  const rimStuds = useMemo(() => {
    return Array.from({ length: STUD_COUNT }, (_, i) => {
      const angle = (i / STUD_COUNT) * Math.PI * 2;
      return {
        key: i,
        position: [Math.cos(angle) * 2.02, 0.04, Math.sin(angle) * 2.02] as [number, number, number],
      };
    });
  }, []);

  const isWinGlow = showOutcomeGlow && outcome === 'WIN';
  const isLossGlow = showOutcomeGlow && outcome === 'LOSS';

  const rimEmissive = isWinGlow
    ? '#10b981'
    : isLossGlow
      ? '#ea580c'
      : '#f59e0b';

  const rimEmissiveIntensity = isWinGlow ? 0.5 : isLossGlow ? 0.35 : 0.18;

  return (
    <group>
      {/* Deep Dark Red Velvet Center */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.28, 2.28, 0.06, 48]} />
        <meshStandardMaterial
          color="#73040c"
          roughness={0.96}
          metalness={0.02}
        />
      </mesh>

      {/* Golden Rim Studs */}
      {rimStuds.map((s) => (
        <mesh key={s.key} position={s.position}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial
            color="#ffd54f"
            metalness={0.8}
            roughness={0.25}
            emissive={rimEmissive}
            emissiveIntensity={rimEmissiveIntensity}
          />
        </mesh>
      ))}

      {/* "Roll Dice" painted directly on the velvet floor */}
      <Text
        position={[0, 0.011, 0.15]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.48}
        lineHeight={0.92}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#ffe875"
        outlineWidth={0.028}
        outlineColor="#2e0306"
      >
        {'Roll\nDice'}
      </Text>

      {/* Warm Mahogany Wood Rim */}
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[2.32, 0.19, 20, 48]} />
        <meshStandardMaterial
          color="#5c2310"
          metalness={0.18}
          roughness={0.52}
        />
      </mesh>

      {/* Outer Gold Accent Ring */}
      <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[2.5, 0.06, 12, 48]} />
        <meshStandardMaterial
          color="#d99414"
          roughness={0.35}
          metalness={0.75}
        />
      </mesh>

      {/* Subtle Ambient Red Glow */}
      <pointLight
        position={[0, 1.4, 0]}
        intensity={isWinGlow ? 1.8 : isLossGlow ? 1.2 : 0.6}
        distance={6}
        color={isWinGlow ? '#34d399' : isLossGlow ? '#fb923c' : '#ef4444'}
      />
    </group>
  );
}
