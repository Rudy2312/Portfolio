import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { TOOLKIT_CONFIG } from './skillsData.js';

export default function SkillChip3D({
  skill,
  index,
  total,
  radius,
  isSelected,
  isHovered,
  reducedMotion,
  onHover,
  onSelect,
}) {
  const groupRef = useRef(null);
  const particlesRef = useRef(null);

  // Distribute chips cleanly across 3 tilted orbital rings
  const baseAngle = useMemo(() => (index / total) * Math.PI * 2, [index, total]);
  const ringTilt = useMemo(() => {
    if (skill.ring === 0) return 0.24;
    if (skill.ring === 1) return -0.32;
    return 0.08;
  }, [skill.ring]);
  const ringRadius = useMemo(
    () => radius * (skill.ring === 0 ? 0.92 : skill.ring === 1 ? 1.06 : 1.0),
    [radius, skill.ring],
  );

  // Small lime accent particle ring shown only around active/hovered skill
  const particlePositions = useMemo(() => {
    const count = 14;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * 0.42;
      arr[i * 3 + 1] = Math.sin(a) * 0.24;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const elapsed = reducedMotion ? 0 : state.clock.getElapsedTime();
    const angle = baseAngle + elapsed * TOOLKIT_CONFIG.orbitSpeed;
    const active = isSelected || isHovered;
    const targetZBoost = active ? 0.48 : 0;

    const x = Math.cos(angle) * ringRadius;
    const z = Math.sin(angle) * ringRadius + targetZBoost;
    const y = Math.sin(angle * 1.5 + index) * (ringRadius * ringTilt);

    group.position.x = THREE.MathUtils.lerp(group.position.x, x, Math.min(1, delta * 8));
    group.position.y = THREE.MathUtils.lerp(group.position.y, y, Math.min(1, delta * 8));
    group.position.z = THREE.MathUtils.lerp(group.position.z, z, Math.min(1, delta * 8));

    if (particlesRef.current && active && !reducedMotion) {
      particlesRef.current.rotation.z += delta * 0.9;
    }
  });

  const active = isSelected || isHovered;

  return (
    <group ref={groupRef}>
      {/* Subtle 3D anchor node */}
      <mesh>
        <sphereGeometry args={[active ? 0.065 : 0.04, 12, 12]} />
        <meshBasicMaterial
          color={active ? TOOLKIT_CONFIG.accentColor : '#666660'}
          transparent
          opacity={active ? 0.95 : 0.55}
        />
      </mesh>

      {/* Small lime accent particles only around active/hovered skill */}
      {active && (
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={particlePositions.length / 3}
              array={particlePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color={TOOLKIT_CONFIG.accentColor}
            size={0.045}
            transparent
            opacity={0.85}
            sizeAttenuation
          />
        </points>
      )}

      <Html center distanceFactor={8} zIndexRange={[10, 0]}>
        <button
          type="button"
          className={`toolkit-chip-3d${isSelected ? ' is-selected' : ''}${isHovered ? ' is-hovered' : ''}`}
          onPointerEnter={() => onHover(skill.id)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(skill.id)}
          onBlur={() => onHover(null)}
          onClick={() => onSelect(skill.id, groupRef.current?.position)}
          aria-pressed={isSelected}
        >
          <span className="toolkit-chip-3d__dot" aria-hidden="true" />
          <span>{skill.name}</span>
        </button>
      </Html>
    </group>
  );
}
