'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './AboutAvatar3D.css';

/**
 * 3D chibi developer avatar with live cursor-tracking eyes and subtle head tilt.
 */
export default function AboutAvatar3D() {
  const stageRef = useRef(null);
  const rigRef = useRef(null);
  const leftIrisRef = useRef(null);
  const rightIrisRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const rig = rigRef.current;
    const leftIris = leftIrisRef.current;
    const rightIris = rightIrisRef.current;
    if (!stage || !rig || !leftIris || !rightIris) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const lxTo = gsap.quickTo(leftIris, 'x', { duration: 0.22, ease: 'power3.out' });
    const lyTo = gsap.quickTo(leftIris, 'y', { duration: 0.22, ease: 'power3.out' });
    const rxTo = gsap.quickTo(rightIris, 'x', { duration: 0.22, ease: 'power3.out' });
    const ryTo = gsap.quickTo(rightIris, 'y', { duration: 0.22, ease: 'power3.out' });

    const rotYTo = gsap.quickTo(rig, 'rotateY', { duration: 0.55, ease: 'power3.out' });
    const rotXTo = gsap.quickTo(rig, 'rotateX', { duration: 0.55, ease: 'power3.out' });

    const updateGaze = (clientX, clientY) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      // Eye bridge center is ~50% X, ~41% Y of the 1:1 stage
      const originX = rect.left + rect.width * 0.5;
      const originY = rect.top + rect.height * 0.41;

      const dx = clientX - originX;
      const dy = clientY - originY;
      const dist = Math.hypot(dx, dy);
      const maxRange = Math.max(220, rect.width * 0.75);
      const norm = Math.min(1, dist / maxRange);
      const angle = Math.atan2(dy, dx);

      const maxEyeX = rect.width * 0.022;
      const maxEyeY = rect.height * 0.015;
      const eyeX = Math.cos(angle) * norm * maxEyeX;
      const eyeY = Math.sin(angle) * norm * maxEyeY;

      lxTo(eyeX);
      lyTo(eyeY);
      rxTo(eyeX);
      ryTo(eyeY);

      const tiltX = Math.max(-1, Math.min(1, dx / (window.innerWidth * 0.5)));
      const tiltY = Math.max(-1, Math.min(1, dy / (window.innerHeight * 0.5)));
      rotYTo(tiltX * 7);
      rotXTo(tiltY * -4);
    };

    const onPointerMove = (event) => updateGaze(event.clientX, event.clientY);
    const onPointerLeave = () => {
      lxTo(0);
      lyTo(0);
      rxTo(0);
      ryTo(0);
      rotYTo(0);
      rotXTo(0);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    // Subtle periodic natural blink
    let blinkTimer = 0;
    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2600;
      blinkTimer = window.setTimeout(() => {
        gsap.to([leftIris, rightIris], {
          scaleY: 0.12,
          duration: 0.08,
          yoyo: true,
          repeat: 1,
          ease: 'power2.inOut',
          onComplete: scheduleBlink,
        });
      }, delay);
    };
    scheduleBlink();

    return () => {
      window.clearTimeout(blinkTimer);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      gsap.killTweensOf([leftIris, rightIris, rig]);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="chibi-stage"
      role="img"
      aria-label="3D chibi developer avatar whose eyes follow the cursor"
    >
      <div ref={rigRef} className="chibi-rig">
        <img
          className="chibi-img"
          src="/images/rudy-chibi-avatar.jpg"
          alt="Rudraksh 3D chibi avatar"
        />

        <div className="chibi-eye chibi-eye--left" aria-hidden="true">
          <div ref={leftIrisRef} className="chibi-iris">
            <span className="chibi-pupil" />
            <span className="chibi-glint chibi-glint--main" />
            <span className="chibi-glint chibi-glint--sub" />
          </div>
        </div>

        <div className="chibi-eye chibi-eye--right" aria-hidden="true">
          <div ref={rightIrisRef} className="chibi-iris">
            <span className="chibi-pupil" />
            <span className="chibi-glint chibi-glint--main" />
            <span className="chibi-glint chibi-glint--sub" />
          </div>
        </div>
      </div>
    </div>
  );
}
