import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import SkillChip3D from './SkillChip3D.jsx';
import { TOOLKIT_CONFIG } from './skillsData.js';

function OrbitScene({
  skills,
  selectedId,
  hoveredId,
  orbitRadius,
  reducedMotion,
  onHover,
  onSelect,
}) {
  const rigRef = useRef(null);
  const outerCoreRef = useRef(null);
  const innerCoreRef = useRef(null);
  const [focusOffset, setFocusOffset] = useState([0, 0]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);

    if (outerCoreRef.current && innerCoreRef.current) {
      if (!reducedMotion) {
        outerCoreRef.current.rotation.y += dt * TOOLKIT_CONFIG.coreRotationSpeed;
        outerCoreRef.current.rotation.x += dt * (TOOLKIT_CONFIG.coreRotationSpeed * 0.45);
        innerCoreRef.current.rotation.y -= dt * (TOOLKIT_CONFIG.coreRotationSpeed * 1.4);
      }

      const targetScale = hoveredId ? 1.09 : 1.0;
      const nextScale = THREE.MathUtils.lerp(outerCoreRef.current.scale.x, targetScale, dt * 6);
      outerCoreRef.current.scale.setScalar(nextScale);
    }

    if (rigRef.current && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.16;
      const targetRotX = -state.pointer.y * 0.1;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetRotY, dt * 3.5);
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetRotX, dt * 3.5);
    }

    // Gentle camera focus toward the selected chip
    const cam = state.camera;
    const targetCamX = focusOffset[0] * 0.28;
    const targetCamY = 0.3 + focusOffset[1] * 0.22;
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, targetCamX, dt * 3);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetCamY, dt * 3);
    cam.lookAt(0, 0, 0);
  });

  const handleSelect = (id, worldPos) => {
    onSelect(id);
    if (worldPos) {
      setFocusOffset([worldPos.x, worldPos.y]);
    }
  };

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 4, 4]} intensity={1.4} color="#ffffff" />
      <pointLight position={[-4, -2, -3]} intensity={1.1} color={TOOLKIT_CONFIG.accentColor} />

      <group ref={rigRef}>
        {/* Central glowing wireframe command core */}
        <mesh ref={outerCoreRef}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshBasicMaterial
            color={TOOLKIT_CONFIG.accentColor}
            wireframe
            transparent
            opacity={hoveredId ? 0.55 : 0.34}
          />
        </mesh>

        <mesh ref={innerCoreRef}>
          <octahedronGeometry args={[0.56, 0]} />
          <meshBasicMaterial
            color="#ffffff"
            wireframe
            transparent
            opacity={0.25}
          />
        </mesh>

        {/* Subtle orbital guide ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[orbitRadius - 0.015, orbitRadius + 0.015, 72]} />
          <meshBasicMaterial
            color={TOOLKIT_CONFIG.accentColor}
            side={THREE.DoubleSide}
            transparent
            opacity={0.14}
          />
        </mesh>

        {skills.map((skill, index) => (
          <SkillChip3D
            key={skill.id}
            skill={skill}
            index={index}
            total={skills.length}
            radius={orbitRadius}
            isSelected={selectedId === skill.id}
            isHovered={hoveredId === skill.id}
            reducedMotion={reducedMotion}
            onHover={onHover}
            onSelect={handleSelect}
          />
        ))}
      </group>
    </>
  );
}

export default function SkillOrbit({
  skills,
  selectedId,
  hoveredId,
  orbitRadius,
  reducedMotion,
  onHover,
  onSelect,
}) {
  return (
    <div className="toolkit-orbit" aria-hidden="false">
      <Canvas
        camera={{ position: [0, 0.3, 8.2], fov: 42 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <OrbitScene
          skills={skills}
          selectedId={selectedId}
          hoveredId={hoveredId}
          orbitRadius={orbitRadius}
          reducedMotion={reducedMotion}
          onHover={onHover}
          onSelect={onSelect}
        />
      </Canvas>
    </div>
  );
}
