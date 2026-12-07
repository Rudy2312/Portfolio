'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './AboutAvatar3D.css';

/**
 * Stylized 3D developer bust stage for the About section.
 * Uses a lightweight CSS/SVG 3D-shaded fallback (since R3F/Three.js is not installed)
 * and is structured to accept a `modelUrl` prop for a future GLB upgrade.
 */
export default function AboutAvatar3D({ modelUrl = null }) {
  const stageRef = useRef(null);
  const rigRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const rig = rigRef.current;
    if (!stage || !rig) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (reduceMotion || coarsePointer) return undefined;

    // Max ~0.18 rad (~10.3 deg) Y rotation, ~0.08 rad (~4.6 deg) X rotation
    const rotYTo = gsap.quickTo(rig, 'rotateY', { duration: 0.55, ease: 'power3.out' });
    const rotXTo = gsap.quickTo(rig, 'rotateX', { duration: 0.55, ease: 'power3.out' });
    const scaleTo = gsap.quickTo(rig, 'scale', { duration: 0.4, ease: 'power2.out' });

    const onPointerMove = (event) => {
      const rect = stage.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

      rotYTo(Math.max(-1, Math.min(1, nx)) * 10.3);
      rotXTo(Math.max(-1, Math.min(1, ny)) * -4.6);
    };

    const onPointerEnter = () => scaleTo(1.03);

    const onPointerLeave = () => {
      rotYTo(0);
      rotXTo(0);
      scaleTo(1);
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerenter', onPointerEnter, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerenter', onPointerEnter);
      stage.removeEventListener('pointerleave', onPointerLeave);
      gsap.killTweensOf(rig);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="avatar-stage"
      data-model-url={modelUrl || undefined}
      role="img"
      aria-label="Stylized 3D developer avatar with black hair, glasses, and white collared shirt"
    >
      <div className="avatar-stage__ring" aria-hidden="true" />

      <div className="avatar-stage__meta" aria-hidden="true">
        <span>AVATAR / 01</span>
        <span className="avatar-stage__dot">INTERACTIVE</span>
      </div>

      <div ref={rigRef} className="avatar-stage__rig">
        <div className="avatar-stage__float">
          <svg
            className="avatar-stage__svg"
            viewBox="0 0 320 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="skinShade" cx="42%" cy="38%" r="62%">
                <stop offset="0%" stopColor="#F1B88E" />
                <stop offset="55%" stopColor="#DE9B6F" />
                <stop offset="100%" stopColor="#B8734A" />
              </radialGradient>
              <radialGradient id="earShade" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#E4A378" />
                <stop offset="100%" stopColor="#AF6A42" />
              </radialGradient>
              <linearGradient id="shirtShade" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="55%" stopColor="#ECEBE7" />
                <stop offset="100%" stopColor="#C9C8C2" />
              </linearGradient>
              <linearGradient id="collarShade" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#DCDAD3" />
              </linearGradient>
              <linearGradient id="hairShade" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#35312F" />
                <stop offset="48%" stopColor="#1E1B1A" />
                <stop offset="100%" stopColor="#100E0E" />
              </linearGradient>
              <linearGradient id="lensGlint" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9CFF18" stopOpacity="0.22" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#9CFF18" stopOpacity="0.02" />
              </linearGradient>
              <radialGradient id="cheekGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#E27D60" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#E27D60" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Shoulders & White Collared Shirt */}
            <path
              d="M54 344 C56 278 96 244 160 244 C224 244 264 278 266 344 Z"
              fill="url(#shirtShade)"
            />
            {/* Subtle lime rim light on right shoulder */}
            <path
              d="M236 272 C254 288 262 312 264 342"
              stroke="#9CFF18"
              strokeOpacity="0.35"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Shirt placket & buttons */}
            <path d="M160 264 L160 344" stroke="#CBCAC4" strokeWidth="2" />
            <circle cx="160" cy="288" r="3" fill="#B9B8B2" />
            <circle cx="160" cy="316" r="3" fill="#B9B8B2" />
            {/* Chest pocket */}
            <path
              d="M196 296 H228 V324 C228 330 220 335 212 335 C204 335 196 330 196 324 Z"
              fill="#E5E4DF"
              stroke="#D0CFC9"
              strokeWidth="1.5"
            />

            {/* Neck */}
            <path d="M138 214 H182 V256 C182 266 138 266 138 256 Z" fill="#C48056" />
            <ellipse cx="160" cy="222" rx="22" ry="10" fill="#9E5E38" opacity="0.45" />

            {/* Shirt Collar */}
            <path d="M136 238 L112 254 L144 276 L158 256 Z" fill="url(#collarShade)" stroke="#D4D3CD" strokeWidth="1" />
            <path d="M184 238 L208 254 L176 276 L162 256 Z" fill="url(#collarShade)" stroke="#D4D3CD" strokeWidth="1" />

            {/* Ears */}
            <ellipse cx="86" cy="166" rx="14" ry="20" fill="url(#earShade)" />
            <ellipse cx="234" cy="166" rx="14" ry="20" fill="url(#earShade)" />
            <path d="M84 158 C80 164 81 172 86 176" stroke="#9C5B38" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M236 158 C240 164 239 172 234 176" stroke="#9C5B38" strokeWidth="2.5" strokeLinecap="round" />

            {/* Head */}
            <rect x="88" y="84" width="144" height="148" rx="68" fill="url(#skinShade)" />
            {/* Subtle lime rim highlight on right cheek */}
            <path
              d="M228 148 C230 176 218 202 198 218"
              stroke="#9CFF18"
              strokeOpacity="0.28"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Cheeks */}
            <ellipse cx="114" cy="182" rx="16" ry="10" fill="url(#cheekGlow)" />
            <ellipse cx="206" cy="182" rx="16" ry="10" fill="url(#cheekGlow)" />

            {/* Eyebrows */}
            <path d="M110 132 Q128 125 144 131" stroke="#221E1D" strokeWidth="6" strokeLinecap="round" />
            <path d="M176 131 Q192 125 210 132" stroke="#221E1D" strokeWidth="6" strokeLinecap="round" />

            {/* Eyes */}
            <ellipse cx="128" cy="158" rx="14" ry="16" fill="#FFFFFF" />
            <ellipse cx="192" cy="158" rx="14" ry="16" fill="#FFFFFF" />
            <circle cx="130" cy="159" r="10.5" fill="#171515" />
            <circle cx="190" cy="159" r="10.5" fill="#171515" />
            <circle cx="134" cy="154" r="3.5" fill="#FFFFFF" />
            <circle cx="194" cy="154" r="3.5" fill="#FFFFFF" />
            <circle cx="126" cy="163" r="1.5" fill="#9CFF18" opacity="0.6" />
            <circle cx="186" cy="163" r="1.5" fill="#9CFF18" opacity="0.6" />

            {/* Nose & Friendly Smile */}
            <ellipse cx="160" cy="176" rx="9" ry="7" fill="#CE855A" />
            <ellipse cx="158" cy="174" rx="4" ry="2.5" fill="#F3BEA0" opacity="0.55" />
            <path
              d="M142 197 Q160 208 178 197"
              stroke="#7A3F26"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Glasses */}
            <rect
              x="98"
              y="138"
              width="54"
              height="40"
              rx="12"
              fill="url(#lensGlint)"
              stroke="#2C2725"
              strokeWidth="5.5"
            />
            <rect
              x="168"
              y="138"
              width="54"
              height="40"
              rx="12"
              fill="url(#lensGlint)"
              stroke="#2C2725"
              strokeWidth="5.5"
            />
            <path d="M152 154 Q160 150 168 154" stroke="#2C2725" strokeWidth="5" strokeLinecap="round" />
            <path d="M88 154 L98 154" stroke="#2C2725" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M222 154 L232 154" stroke="#2C2725" strokeWidth="4.5" strokeLinecap="round" />
            {/* Subtle lime glint on glasses frame */}
            <path d="M104 142 L116 142" stroke="#9CFF18" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M174 142 L186 142" stroke="#9CFF18" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />

            {/* Fluffy Layered Black Hair */}
            <path
              d="M78 148
                 C72 104 94 56 154 50
                 C148 38 164 30 184 36
                 C214 44 246 78 242 146
                 C236 126 226 112 212 104
                 C204 114 190 120 176 118
                 C164 126 146 126 134 118
                 C118 122 102 122 92 114
                 C86 124 82 136 78 148 Z"
              fill="url(#hairShade)"
            />
            {/* Top hair tufts & specular strokes */}
            <path
              d="M110 74 C132 54 170 50 202 68"
              stroke="#45403D"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M134 94 C154 82 182 82 204 94"
              stroke="#3B3633"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.6"
            />
            <path
              d="M210 58 C228 74 238 98 238 124"
              stroke="#9CFF18"
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="avatar-stage__shadow" aria-hidden="true" />
      </div>
    </div>
  );
}
