'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './AboutAvatar3D.css';

/**
 * Three.js GLB stage for the About section.
 * Loads `/models/rudraksh-avatar.glb`, inspects its scene hierarchy,
 * computes its bounding box, and frames it from the chest upward.
 */
export default function AboutAvatar3D({ modelUrl = '/models/rudraksh-avatar.glb' }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'fallback'

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setStatus('fallback');
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();

    // Orthographic camera sized dynamically from the model's chest-up bounding box
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.set(0, 0.4, 6);

    // Studio lighting: ambient + front-left key + subtle fill + lime back-right rim
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.1);
    keyLight.position.set(-2.6, 3.2, 4.2);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.75);
    fillLight.position.set(2.2, 1.0, 3.0);

    const rimLight = new THREE.DirectionalLight(0x9cff18, 1.75);
    rimLight.position.set(3.0, 2.2, -3.2);

    scene.add(ambient, keyLight, fillLight, rimLight);

    const avatarPivot = new THREE.Group();
    scene.add(avatarPivot);

    let loadedModel = null;
    let baseY = 0;
    let frustumHeight = 1.6;
    const targetRot = { x: 0, y: 0 };

    const updateSize = () => {
      if (disposed) return;
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      const aspect = width / height;

      renderer.setSize(width, height, false);
      camera.left = (-frustumHeight * aspect) / 2;
      camera.right = (frustumHeight * aspect) / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(stage);

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        const hierarchy = { meshes: [], bones: [] };

        root.traverse((node) => {
          if (node.isMesh) {
            hierarchy.meshes.push(node.name || 'mesh');
            node.frustumCulled = false;
          }
          if (node.isBone) {
            hierarchy.bones.push(node.name);
          }
        });

        // Compute world bounding box, center X/Z, and frame from the chest upward
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        root.position.x -= center.x;
        root.position.z -= center.z;

        const isFullBody = size.y / Math.max(size.x, size.z, 0.001) > 1.75;
        const chestY = isFullBody ? box.min.y + size.y * 0.58 : box.min.y + size.y * 0.12;
        const headTopY = box.max.y;
        const framedHeight = Math.max(0.2, headTopY - chestY);
        const focusY = (chestY + headTopY) * 0.5;

        root.position.y -= focusY;
        baseY = 0;
        frustumHeight = framedHeight / 0.76;

        avatarPivot.userData.hierarchy = hierarchy;
        avatarPivot.add(root);
        loadedModel = root;

        setStatus('ready');
        updateSize();
      },
      undefined,
      () => {
        if (!disposed) {
          setStatus('fallback');
        }
      },
    );

    const onPointerMove = (event) => {
      if (reduceMotion || coarsePointer) return;
      const rect = stage.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRot.y = Math.max(-1, Math.min(1, nx)) * 0.18;
      targetRot.x = Math.max(-1, Math.min(1, ny)) * 0.08;
    };

    const onPointerLeave = () => {
      targetRot.x = 0;
      targetRot.y = 0;
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      if (loadedModel && !reduceMotion) {
        const t = clock.getElapsedTime();
        avatarPivot.position.y = baseY + Math.sin(t * 1.4) * 0.04;
        avatarPivot.rotation.y += (targetRot.y - avatarPivot.rotation.y) * 0.08;
        avatarPivot.rotation.x += (targetRot.x - avatarPivot.rotation.x) * 0.08;
      }

      renderer.render(scene, camera);
    };

    if (!reduceMotion) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);

      if (loadedModel) {
        loadedModel.traverse((node) => {
          if (node.isMesh) {
            node.geometry?.dispose();
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((mat) => {
              if (!mat) return;
              Object.values(mat).forEach((val) => {
                if (val && typeof val.dispose === 'function') val.dispose();
              });
              mat.dispose?.();
            });
          }
        });
      }
      renderer.dispose();
    };
  }, [modelUrl]);

  return (
    <div
      ref={stageRef}
      className="avatar-stage"
      aria-label="Stylized 3D developer avatar"
    >
      <canvas
        ref={canvasRef}
        className="avatar-stage__canvas"
        style={{ display: status === 'fallback' ? 'none' : 'block' }}
      />

      {status === 'fallback' && (
        <div className="avatar-stage__fallback">
          <img
            className="avatar-stage__poster"
            src="/images/face-poster.webp"
            alt="Rudraksh portrait"
          />
        </div>
      )}
    </div>
  );
}
