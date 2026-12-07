import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { TOOLKIT_ACCENT } from './skillsData.js';

function WireframeCube({ reducedMotion }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(0.05, delta);
    if (outerRef.current) {
      outerRef.current.rotation.y += dt * 0.14;
      outerRef.current.rotation.x += dt * 0.08;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= dt * 0.1;
      innerRef.current.rotation.z += dt * 0.06;
    }
  });

  return (
    <group>
      <mesh ref={outerRef}>
        <boxGeometry args={[2.1, 2.1, 2.1, 2, 2, 2]} />
        <meshBasicMaterial
          color="#f4f2eb"
          wireframe
          transparent
          opacity={0.14}
        />
      </mesh>
      <mesh ref={innerRef}>
        <boxGeometry args={[1.15, 1.15, 1.15]} />
        <meshBasicMaterial
          color={TOOLKIT_ACCENT}
          wireframe
          transparent
          opacity={0.22}
        />
      </mesh>
    </group>
  );
}

export default function ToolkitWireframe({ reducedMotion }) {
  return (
    <div className="toolkit-wireframe" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 38 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      >
        <WireframeCube reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
