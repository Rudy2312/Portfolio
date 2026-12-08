import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import './RubberPortrait.css';

export type ExpressionType = 'idle' | 'stretching' | 'angry' | 'crying' | 'funny';

type RubberPortraitProps = {
  src: string;
  alt: string;
  className?: string;
  expression?: ExpressionType;
  onExpressionChange?: (expr: ExpressionType) => void;
};

type Mesh = {
  cells: number;
  side: number;
  restU: Float32Array;
  restV: Float32Array;
  offsetX: Float32Array;
  offsetY: Float32Array;
  velocityX: Float32Array;
  velocityY: Float32Array;
  mask: Float32Array;
  pin: Float32Array;
  vertices: Float32Array;
  indices: Uint16Array;
};

type TexturePoint = {
  u: number;
  v: number;
};

type RubberEngine = {
  isCharacterPoint: (u: number, v: number) => boolean;
  beginDrag: (u: number, v: number) => void;
  moveDrag: (u: number, v: number) => void;
  releaseDrag: () => void;
  clickPulse: (u: number, v: number) => void;
  resume: () => void;
  pause: () => void;
  destroy: () => void;
};

const FIXED_STEP = 1 / 120;
const MAX_FRAME_DELTA = 0.033;
const MAX_SUBSTEPS = 4;
const SPRING = 72;
const DAMPING = 7.8;
const NEIGHBOUR_COUPLING = 14;
const EDGE_PINNING = 0.92;
const DESKTOP_BRUSH_RADIUS = 0.18;
const DESKTOP_MAX_PULL = 0.16;
const DESKTOP_CLICK_IMPULSE = 0.026;
const MOBILE_BRUSH_RADIUS = 0.22;
const MOBILE_MAX_PULL = 0.18;
const MOBILE_CLICK_IMPULSE = 0.02;

export const SPEECH_MESSAGES: Record<ExpressionType, { text: string; badge: string }> = {
  idle: {
    text: "Hello! 👋 I'm Rudraksh! Try dragging or stretching my avatar!",
    badge: "SAYING HELLO",
  },
  stretching: {
    text: "Wooooah!! 😱 You're stretching me like rubber! Don't pull too hard!!",
    badge: "STRETCHING",
  },
  angry: {
    text: "Hey!! That hurt! 😤💢 My face isn't bubblegum! Don't stretch me again!",
    badge: "ANGRY MODE",
  },
  crying: {
    text: "Waaaaah!! 😭💦 Why would you stretch me so hard?! I need a break...",
    badge: "CRYING TEARS",
  },
  funny: {
    text: "Whoaaa, everything is spinning!! 😵‍💫⭐ Look at all the cartoon stars!",
    badge: "DIZZY & FUNNY",
  },
};

function SpeechBubble({
  expression,
  onSelectExpression,
}: {
  expression: ExpressionType;
  onSelectExpression: (expr: ExpressionType) => void;
}) {
  const currentMsg = SPEECH_MESSAGES[expression] || SPEECH_MESSAGES.idle;

  return (
    <div className={`speech-bubble speech-bubble--${expression}`}>
      <div className="speech-bubble__header">
        <span className="speech-bubble__name">RUDRAKSH</span>
        <span className="speech-bubble__badge mono">{currentMsg.badge}</span>
      </div>
      <p className="speech-bubble__text">{currentMsg.text}</p>
      <div className="speech-bubble__actions">
        <button
          type="button"
          className={`speech-bubble__btn${expression === 'idle' ? ' is-active' : ''}`}
          onClick={() => onSelectExpression('idle')}
        >
          👋 Say Hi
        </button>
        <button
          type="button"
          className={`speech-bubble__btn${expression === 'angry' ? ' is-active' : ''}`}
          onClick={() => onSelectExpression('angry')}
        >
          😤 Angry
        </button>
        <button
          type="button"
          className={`speech-bubble__btn${expression === 'crying' ? ' is-active' : ''}`}
          onClick={() => onSelectExpression('crying')}
        >
          😭 Cry
        </button>
        <button
          type="button"
          className={`speech-bubble__btn${expression === 'funny' ? ' is-active' : ''}`}
          onClick={() => onSelectExpression('funny')}
        >
          😵‍💫 Dizzy
        </button>
      </div>
      <div className="speech-bubble__tail" aria-hidden="true" />
    </div>
  );
}

function FaceExpressionOverlay({ expression }: { expression: ExpressionType }) {
  if (expression === 'idle') return null;

  return (
    <div className={`expression-overlay expression-overlay--${expression}`} aria-hidden="true">
      <svg className="expression-overlay__svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <filter id="glow-red" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glow-blue" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glow-gold" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* ---------- ANGRY EXPRESSION ---------- */}
        {expression === 'angry' && (
          <g className="angry-group">
            {/* Angry Eyebrows over glasses */}
            <path d="M 32 31 L 48 35 L 47 32 L 32 29 Z" fill="#181818" stroke="#EF4444" strokeWidth="0.8" />
            <path d="M 68 31 L 52 35 L 53 32 L 68 29 Z" fill="#181818" stroke="#EF4444" strokeWidth="0.8" />

            {/* Steam puffs from ears */}
            <g className="steam-puff steam-puff--left">
              <circle cx="15" cy="33" r="3.5" fill="rgba(255,255,255,0.75)" />
              <circle cx="11" cy="30" r="2.5" fill="rgba(255,255,255,0.55)" />
              <circle cx="8" cy="27" r="1.8" fill="rgba(255,255,255,0.35)" />
            </g>
            <g className="steam-puff steam-puff--right">
              <circle cx="85" cy="33" r="3.5" fill="rgba(255,255,255,0.75)" />
              <circle cx="89" cy="30" r="2.5" fill="rgba(255,255,255,0.55)" />
              <circle cx="92" cy="27" r="1.8" fill="rgba(255,255,255,0.35)" />
            </g>

            {/* Anger Mark (💢) near top-right forehead */}
            <g className="anger-mark" transform="translate(68, 17)">
              <path
                d="M -5 -1.5 Q -1.5 -1.5 -1.5 -5 Q -1.5 -1.5 2 -1.5 Q 2 -5 2 -1.5 Q 5.5 -1.5 2 -1.5 Q 2 -1.5 2 2 Q 5.5 2 2 2 Q 2 2 2 5.5 Q 2 2 -1.5 2 Q -1.5 5.5 -1.5 2 Q -5.5 2 -1.5 2 Q -1.5 2 -1.5 -1.5 Z"
                fill="#EF4444"
                stroke="#7F1D1D"
                strokeWidth="0.8"
                filter="url(#glow-red)"
              />
              <path
                d="M -3 -1 Q -1 -1 -1 -3 Q -1 -1 1 -1 Q 1 -3 1 -1 Q 3 -1 1 -1 Q 1 -1 1 1 Q 3 1 1 1 Q 1 1 1 3 Q 1 1 -1 1 Q -1 3 -1 1 Q -3 1 -1 1 Q -1 1 -1 -1 Z"
                fill="#FCA5A5"
              />
            </g>
          </g>
        )}

        {/* ---------- CRYING EXPRESSION ---------- */}
        {expression === 'crying' && (
          <g className="crying-group">
            {/* Teary eyes highlight */}
            <ellipse cx="41" cy="37" rx="4.5" ry="3" fill="#38BDF8" opacity="0.6" filter="url(#glow-blue)" />
            <ellipse cx="59" cy="37" rx="4.5" ry="3" fill="#38BDF8" opacity="0.6" filter="url(#glow-blue)" />

            {/* Tear Streams */}
            <path
              className="tear-stream tear-stream--left"
              d="M 41 39 C 40 46, 39 56, 40 68"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2"
              strokeDasharray="3 2"
              strokeLinecap="round"
            />
            <path
              className="tear-stream tear-stream--right"
              d="M 59 39 C 60 46, 61 56, 60 68"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2"
              strokeDasharray="3 2"
              strokeLinecap="round"
            />

            {/* Dropping teardrops */}
            <circle className="teardrop teardrop--left" cx="40" cy="50" r="2.5" fill="#38BDF8" filter="url(#glow-blue)" />
            <circle className="teardrop teardrop--right" cx="60" cy="55" r="2.5" fill="#38BDF8" filter="url(#glow-blue)" />

            {/* Tear splash ripple at chin */}
            <ellipse className="tear-splash" cx="40" cy="69" rx="3" ry="1" fill="none" stroke="#7DD3FC" strokeWidth="0.8" />
            <ellipse className="tear-splash" cx="60" cy="69" rx="3" ry="1" fill="none" stroke="#7DD3FC" strokeWidth="0.8" />
          </g>
        )}

        {/* ---------- FUNNY / DIZZY EXPRESSION ---------- */}
        {expression === 'funny' && (
          <g className="funny-group">
            {/* Orbiting Stars */}
            <g className="orbit-container">
              <ellipse cx="50" cy="14" rx="22" ry="6" fill="none" stroke="rgba(250,204,21,0.35)" strokeDasharray="2 2" />
              <g className="star-orbit star-orbit--1">
                <polygon
                  points="50,9 51.5,12 55,12 52,14 53,17.5 50,15.5 47,17.5 48,14 45,12 48.5,12"
                  fill="#FACC15"
                  filter="url(#glow-gold)"
                />
              </g>
              <g className="star-orbit star-orbit--2">
                <polygon
                  points="50,9 51.5,12 55,12 52,14 53,17.5 50,15.5 47,17.5 48,14 45,12 48.5,12"
                  fill="#F59E0B"
                  filter="url(#glow-gold)"
                  transform="scale(0.85)"
                />
              </g>
              <g className="star-orbit star-orbit--3">
                <polygon
                  points="50,9 51.5,12 55,12 52,14 53,17.5 50,15.5 47,17.5 48,14 45,12 48.5,12"
                  fill="#A3E635"
                  filter="url(#glow-gold)"
                  transform="scale(0.7)"
                />
              </g>
            </g>

            {/* Spiral Dizzy Eyes */}
            <g className="spiral-eye spiral-eye--left" transform="translate(41, 37)">
              <path
                d="M 0 0 m -3.5 0 a 3.5 3.5 0 1 0 7 0 a 2.5 2.5 0 1 0 -5 0 a 1.5 1.5 0 1 0 3 0"
                fill="none"
                stroke="#FACC15"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>
            <g className="spiral-eye spiral-eye--right" transform="translate(59, 37)">
              <path
                d="M 0 0 m -3.5 0 a 3.5 3.5 0 1 0 7 0 a 2.5 2.5 0 1 0 -5 0 a 1.5 1.5 0 1 0 3 0"
                fill="none"
                stroke="#FACC15"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Tongue out */}
            <path d="M 48 50 Q 50 55 52 50 Q 52 54 50 56 Q 48 54 48 50 Z" fill="#F43F5E" stroke="#881337" strokeWidth="0.5" />
          </g>
        )}

        {/* ---------- STRETCHING EXPRESSION ---------- */}
        {expression === 'stretching' && (
          <g className="stretching-group">
            {/* Shocked wide eye highlights */}
            <circle cx="41" cy="37" r="4.5" fill="none" stroke="#FBBF24" strokeWidth="1.2" filter="url(#glow-gold)" />
            <circle cx="59" cy="37" r="4.5" fill="none" stroke="#FBBF24" strokeWidth="1.2" filter="url(#glow-gold)" />

            {/* Strain sweat drop */}
            <g className="sweat-drop" transform="translate(73, 25)">
              <path d="M 0 -3 C 2 -1, 3 1, 0 3 C -3 1, -2 -1, 0 -3 Z" fill="#60A5FA" opacity="0.9" filter="url(#glow-blue)" />
            </g>

            {/* Tension strain marks */}
            <path d="M 25 25 L 30 28 M 23 30 L 28 32 M 75 25 L 70 28 M 77 30 L 72 32" stroke="#F59E0B" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const amount = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return amount * amount * (3 - 2 * amount);
};

function portraitMask(u: number, v: number) {
  const headDistance = Math.hypot((u - 0.5) / 0.31, (v - 0.37) / 0.31);
  const torsoDistance = Math.hypot((u - 0.5) / 0.3, (v - 0.77) / 0.28);
  const head = 1 - smoothstep(0.84, 1.16, headDistance);
  const torso = 1 - smoothstep(0.84, 1.16, torsoDistance);
  const combined = head + torso - head * torso;
  const lowerEdge = 1 - smoothstep(0.985, 1.03, v);

  return combined * lowerEdge;
}

function createMesh(cells: number): Mesh {
  const side = cells + 1;
  const count = side * side;
  const restU = new Float32Array(count);
  const restV = new Float32Array(count);
  const offsetX = new Float32Array(count);
  const offsetY = new Float32Array(count);
  const velocityX = new Float32Array(count);
  const velocityY = new Float32Array(count);
  const mask = new Float32Array(count);
  const pin = new Float32Array(count);
  const vertices = new Float32Array(count * 4);
  const indices = new Uint16Array(cells * cells * 6);

  for (let row = 0; row <= cells; row += 1) {
    const v = row / cells;
    for (let column = 0; column <= cells; column += 1) {
      const index = row * side + column;
      const u = column / cells;
      const edgeDistance = Math.min(row, column, cells - row, cells - column);

      restU[index] = u;
      restV[index] = v;
      mask[index] = portraitMask(u, v);
      pin[index] = edgeDistance === 0 ? 0 : edgeDistance === 1 ? 1 - EDGE_PINNING : 1;
      vertices[index * 4 + 2] = u;
      vertices[index * 4 + 3] = 1 - v;
    }
  }

  let indexOffset = 0;
  for (let row = 0; row < cells; row += 1) {
    for (let column = 0; column < cells; column += 1) {
      const topLeft = row * side + column;
      const topRight = topLeft + 1;
      const bottomLeft = topLeft + side;
      const bottomRight = bottomLeft + 1;

      indices[indexOffset] = topLeft;
      indices[indexOffset + 1] = bottomLeft;
      indices[indexOffset + 2] = topRight;
      indices[indexOffset + 3] = topRight;
      indices[indexOffset + 4] = bottomLeft;
      indices[indexOffset + 5] = bottomRight;
      indexOffset += 6;
    }
  }

  return {
    cells,
    side,
    restU,
    restV,
    offsetX,
    offsetY,
    velocityX,
    velocityY,
    mask,
    pin,
    vertices,
    indices,
  };
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL could not create a shader');

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw new Error('WebGL portrait shader compilation failed');
  }

  return shader;
}

function getTexturePoint(
  clientX: number,
  clientY: number,
  root: HTMLDivElement,
  image: HTMLImageElement,
): TexturePoint | null {
  const rect = root.getBoundingClientRect();
  if (!rect.width || !rect.height || !image.naturalWidth || !image.naturalHeight) return null;

  const aspect = image.naturalWidth / image.naturalHeight;
  let width = rect.width;
  let height = rect.height;
  if (width / height > aspect) width = height * aspect;
  else height = width / aspect;

  const left = rect.left + (rect.width - width) * 0.5;
  const top = rect.top + (rect.height - height) * 0.5;

  return {
    u: (clientX - left) / width,
    v: (clientY - top) / height,
  };
}

function createRubberEngine(
  root: HTMLDivElement,
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  onFailure: (error: unknown) => void,
): RubberEngine {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL is unavailable');

  let program: WebGLProgram | null = null;
  let vertexBuffer: WebGLBuffer | null = null;
  let indexBuffer: WebGLBuffer | null = null;
  let texture: WebGLTexture | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let animationFrame = 0;
  let failed = false;
  let destroyed = false;
  let canRender = true;
  let dragging = false;
  let lastFrameTime = 0;
  let accumulator = 0;
  let targetOffsetX = 0;
  let targetOffsetY = 0;
  let easedOffsetX = 0;
  let easedOffsetY = 0;
  let motionActive = false;
  let grabU = 0;
  let grabV = 0;
  let imageLeft = -1;
  let imageTop = 1;
  let imageWidth = 2;
  let imageHeight = 2;
  const mobileQuery = window.matchMedia('(max-width: 640px)');
  let mobile = mobileQuery.matches;
  let mesh = createMesh(mobile ? 36 : 48);

  const vertexSource = `
    attribute vec2 aPosition;
    attribute vec2 aUv;
    varying vec2 vUv;

    void main() {
      vUv = aUv;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform sampler2D uTexture;
    varying vec2 vUv;

    void main() {
      vec4 color = texture2D(uTexture, vUv);
      vec2 edgePosition = (vUv - vec2(0.5, 0.52)) / vec2(0.46, 0.52);
      float edgeFade = 1.0 - smoothstep(0.55, 0.96, length(edgePosition));
      float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      float bgFade = smoothstep(0.035, 0.095, luma);
      float alpha = edgeFade * bgFade;
      gl_FragColor = color * alpha;
    }
  `;

  const cleanupResources = () => {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    mobileQuery.removeEventListener('change', resize);
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    if (texture) gl.deleteTexture(texture);
    if (indexBuffer) gl.deleteBuffer(indexBuffer);
    if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
    if (program) gl.deleteProgram(program);
    texture = null;
    indexBuffer = null;
    vertexBuffer = null;
    program = null;
  };

  const stopAnimation = () => {
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    lastFrameTime = 0;
    accumulator = 0;
  };

  const fail = (error: unknown) => {
    if (failed || destroyed) return;
    failed = true;
    canRender = false;
    stopAnimation();
    cleanupResources();
    onFailure(error);
  };

  const maxPull = () => (mobile ? MOBILE_MAX_PULL : DESKTOP_MAX_PULL);
  const brushRadius = () => (mobile ? MOBILE_BRUSH_RADIUS : DESKTOP_BRUSH_RADIUS);

  const clampVertex = (index: number) => {
    const maxDistance = maxPull() * mesh.mask[index] * mesh.pin[index];
    let x = mesh.offsetX[index];
    let y = mesh.offsetY[index];
    const distance = Math.hypot(x, y);

    if (distance > maxDistance && distance > 0) {
      const ratio = maxDistance / distance;
      x *= ratio;
      y *= ratio;
      mesh.offsetX[index] = x;
      mesh.offsetY[index] = y;
    }

    const maxSpeed = maxPull() * 12 * mesh.mask[index] * mesh.pin[index];
    const speed = Math.hypot(mesh.velocityX[index], mesh.velocityY[index]);
    if (speed > maxSpeed && speed > 0) {
      const ratio = maxSpeed / speed;
      mesh.velocityX[index] *= ratio;
      mesh.velocityY[index] *= ratio;
    }
  };

  const projectGap = (first: number, second: number, vertical: boolean, minGap: number) => {
    const positions = vertical ? mesh.restV : mesh.restU;
    const offsets = vertical ? mesh.offsetY : mesh.offsetX;
    const gap = positions[second] + offsets[second] - positions[first] - offsets[first];
    if (gap >= minGap) return;

    const correction = minGap - gap;
    const firstWeight = mesh.mask[first] * mesh.pin[first] + 0.002;
    const secondWeight = mesh.mask[second] * mesh.pin[second] + 0.002;
    const totalWeight = firstWeight + secondWeight;
    const firstMove = correction * firstWeight / totalWeight;
    const secondMove = correction * secondWeight / totalWeight;

    offsets[first] -= firstMove;
    offsets[second] += secondMove;
    clampVertex(first);
    clampVertex(second);
  };

  const untangleMesh = () => {
    const cells = mesh.cells;
    const side = mesh.side;
    const minGap = 0.34 / cells;

    for (let pass = 0; pass < 2; pass += 1) {
      for (let row = 0; row <= cells; row += 1) {
        const rowStart = row * side;
        for (let column = 1; column <= cells; column += 1) {
          projectGap(rowStart + column - 1, rowStart + column, false, minGap);
        }
      }

      for (let column = 0; column <= cells; column += 1) {
        for (let row = 1; row <= cells; row += 1) {
          projectGap((row - 1) * side + column, row * side + column, true, minGap);
        }
      }
    }

    for (let column = 0; column <= cells; column += 1) {
      for (let row = 0; row <= cells; row += 1) {
        const index = row * side + column;
        if (mesh.pin[index] === 0) {
          mesh.offsetX[index] = 0;
          mesh.offsetY[index] = 0;
          mesh.velocityX[index] = 0;
          mesh.velocityY[index] = 0;
        } else {
          clampVertex(index);
        }
      }
    }
  };

  const updateVertices = () => {
    const width = imageWidth;
    const height = imageHeight;

    for (let index = 0; index < mesh.restU.length; index += 1) {
      const u = mesh.restU[index] + mesh.offsetX[index];
      const v = mesh.restV[index] + mesh.offsetY[index];
      const offset = index * 4;
      mesh.vertices[offset] = imageLeft + u * width;
      mesh.vertices[offset + 1] = imageTop - v * height;
    }
  };

  const drawFrame = (checkError = false) => {
    if (failed || destroyed || !program || !vertexBuffer || !indexBuffer || !texture) return;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);

    if (checkError) {
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error(`WebGL portrait render failed (${error})`);
    }
  };

  const stepPhysics = (delta: number) => {
    if (dragging) {
      const follow = 1 - Math.exp(-19 * delta);
      easedOffsetX += (targetOffsetX - easedOffsetX) * follow;
      easedOffsetY += (targetOffsetY - easedOffsetY) * follow;
    }

    let moving = dragging || motionActive;
    const side = mesh.side;
    const lastRow = mesh.cells;
    const radius = brushRadius();
    const inverseRadiusSquared = 1 / (radius * radius);

    for (let row = 0; row <= lastRow; row += 1) {
      for (let column = 0; column <= lastRow; column += 1) {
        const index = row * side + column;
        const activeMask = mesh.mask[index] * mesh.pin[index];
        if (activeMask < 0.001) {
          mesh.offsetX[index] = 0;
          mesh.offsetY[index] = 0;
          mesh.velocityX[index] = 0;
          mesh.velocityY[index] = 0;
          continue;
        }

        let desiredX = 0;
        let desiredY = 0;
        if (dragging) {
          const dx = mesh.restU[index] - grabU;
          const dy = mesh.restV[index] - grabV;
          const weight = Math.exp(-(dx * dx + dy * dy) * inverseRadiusSquared);
          desiredX = easedOffsetX * weight;
          desiredY = easedOffsetY * weight;
        }

        let neighbourX = 0;
        let neighbourY = 0;
        let neighbourCount = 0;
        if (column > 0) {
          neighbourX += mesh.offsetX[index - 1];
          neighbourY += mesh.offsetY[index - 1];
          neighbourCount += 1;
        }
        if (column < lastRow) {
          neighbourX += mesh.offsetX[index + 1];
          neighbourY += mesh.offsetY[index + 1];
          neighbourCount += 1;
        }
        if (row > 0) {
          neighbourX += mesh.offsetX[index - side];
          neighbourY += mesh.offsetY[index - side];
          neighbourCount += 1;
        }
        if (row < lastRow) {
          neighbourX += mesh.offsetX[index + side];
          neighbourY += mesh.offsetY[index + side];
          neighbourCount += 1;
        }

        const currentX = mesh.offsetX[index];
        const currentY = mesh.offsetY[index];
        const couplingX = neighbourX / neighbourCount - currentX;
        const couplingY = neighbourY / neighbourCount - currentY;
        const accelerationX =
          (desiredX - currentX) * SPRING * activeMask
          + couplingX * NEIGHBOUR_COUPLING * activeMask
          - mesh.velocityX[index] * DAMPING;
        const accelerationY =
          (desiredY - currentY) * SPRING * activeMask
          + couplingY * NEIGHBOUR_COUPLING * activeMask
          - mesh.velocityY[index] * DAMPING;

        mesh.velocityX[index] += accelerationX * delta;
        mesh.velocityY[index] += accelerationY * delta;
        mesh.offsetX[index] += mesh.velocityX[index] * delta;
        mesh.offsetY[index] += mesh.velocityY[index] * delta;
        clampVertex(index);
      }
    }

    untangleMesh();

    for (let index = 0; index < mesh.restU.length; index += 1) {
      if (
        Math.abs(mesh.offsetX[index]) > 0.00018
        || Math.abs(mesh.offsetY[index]) > 0.00018
        || Math.abs(mesh.velocityX[index]) > 0.001
        || Math.abs(mesh.velocityY[index]) > 0.001
      ) {
        moving = true;
        break;
      }
    }

    if (!moving && !dragging) {
      mesh.offsetX.fill(0);
      mesh.offsetY.fill(0);
      mesh.velocityX.fill(0);
      mesh.velocityY.fill(0);
    }

    return moving;
  };

  const scheduleFrame = () => {
    if (!canRender || failed || destroyed || animationFrame) return;
    animationFrame = window.requestAnimationFrame(renderFrame);
  };

  const renderFrame = (timestamp: number) => {
    animationFrame = 0;
    if (!canRender || failed || destroyed) return;

    try {
      const delta = lastFrameTime
        ? Math.min(MAX_FRAME_DELTA, (timestamp - lastFrameTime) / 1000)
        : 0;
      lastFrameTime = timestamp;
      accumulator += delta;

      let substeps = 0;
      let moving = dragging;
      while (accumulator >= FIXED_STEP && substeps < MAX_SUBSTEPS) {
        moving = stepPhysics(FIXED_STEP);
        accumulator -= FIXED_STEP;
        substeps += 1;
      }

      updateVertices();
      drawFrame();
      motionActive = moving;
      if (moving || dragging) scheduleFrame();
      else {
        lastFrameTime = 0;
        accumulator = 0;
      }
    } catch (error) {
      fail(error);
    }
  };

  const resize = () => {
    if (failed || destroyed) return;

    try {
      const rootRect = root.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      if (!rootRect.width || !rootRect.height || !canvasRect.width || !canvasRect.height) return;

      const nextMobile = mobileQuery.matches;
      if (nextMobile !== mobile) {
        mobile = nextMobile;
        mesh = createMesh(mobile ? 36 : 48);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      }

      const imageAspect = image.naturalWidth / image.naturalHeight;
      let fittedWidth = rootRect.width;
      let fittedHeight = rootRect.height;
      if (fittedWidth / fittedHeight > imageAspect) fittedWidth = fittedHeight * imageAspect;
      else fittedHeight = fittedWidth / imageAspect;

      const fittedLeft = rootRect.left + (rootRect.width - fittedWidth) * 0.5;
      const fittedTop = rootRect.top + (rootRect.height - fittedHeight) * 0.5;
      imageLeft = ((fittedLeft - canvasRect.left) / canvasRect.width) * 2 - 1;
      imageTop = 1 - ((fittedTop - canvasRect.top) / canvasRect.height) * 2;
      imageWidth = (fittedWidth / canvasRect.width) * 2;
      imageHeight = (fittedHeight / canvasRect.height) * 2;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      const bufferWidth = Math.max(1, Math.round(canvasRect.width * pixelRatio));
      const bufferHeight = Math.max(1, Math.round(canvasRect.height * pixelRatio));
      if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
        canvas.width = bufferWidth;
        canvas.height = bufferHeight;
      }
      gl.viewport(0, 0, bufferWidth, bufferHeight);
      updateVertices();
      if (canRender) drawFrame();
      if (dragging) scheduleFrame();
    } catch (error) {
      fail(error);
    }
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    fail(new Error('WebGL context was lost'));
  };

  const cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    canRender = false;
    stopAnimation();
    cleanupResources();
  };

  try {
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    program = gl.createProgram();
    if (!program) throw new Error('WebGL could not create a program');

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error('WebGL portrait program linking failed');
    }

    const positionLocation = gl.getAttribLocation(program, 'aPosition');
    const uvLocation = gl.getAttribLocation(program, 'aUv');
    const textureLocation = gl.getUniformLocation(program, 'uTexture');
    if (positionLocation < 0 || uvLocation < 0 || textureLocation === null) {
      throw new Error('WebGL portrait shader bindings are unavailable');
    }

    vertexBuffer = gl.createBuffer();
    indexBuffer = gl.createBuffer();
    texture = gl.createTexture();
    if (!vertexBuffer || !indexBuffer || !texture) {
      throw new Error('WebGL could not allocate portrait resources');
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 16, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(textureLocation, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    mobileQuery.addEventListener('change', resize);
    resize();
    updateVertices();
    drawFrame(true);
  } catch (error) {
    cleanup();
    throw error;
  }

  const hasMotion = () => {
    if (dragging) return true;
    for (let index = 0; index < mesh.restU.length; index += 1) {
      if (
        Math.abs(mesh.offsetX[index]) > 0.00018
        || Math.abs(mesh.offsetY[index]) > 0.00018
        || Math.abs(mesh.velocityX[index]) > 0.001
        || Math.abs(mesh.velocityY[index]) > 0.001
      ) return true;
    }
    return false;
  };

  motionActive = hasMotion();

  return {
    isCharacterPoint: (u, v) => portraitMask(u, v) > 0.16,
    beginDrag: (u, v) => {
      if (failed || destroyed) return;
      dragging = true;
      grabU = u;
      grabV = v;
      targetOffsetX = 0;
      targetOffsetY = 0;
      easedOffsetX = 0;
      easedOffsetY = 0;
      motionActive = true;
      scheduleFrame();
    },
    moveDrag: (u, v) => {
      if (!dragging || failed || destroyed) return;
      let x = u - grabU;
      let y = v - grabV;
      const distance = Math.hypot(x, y);
      const limit = maxPull();
      if (distance > limit && distance > 0) {
        const ratio = limit / distance;
        x *= ratio;
        y *= ratio;
      }
      targetOffsetX = x;
      targetOffsetY = y;
      scheduleFrame();
    },
    releaseDrag: () => {
      if (!dragging || failed || destroyed) return;
      dragging = false;
      targetOffsetX = 0;
      targetOffsetY = 0;
      motionActive = hasMotion();
      if (motionActive) scheduleFrame();
    },
    clickPulse: (u, v) => {
      if (failed || destroyed) return;
      const radius = brushRadius();
      const impulse = mobile ? MOBILE_CLICK_IMPULSE : DESKTOP_CLICK_IMPULSE;
      const inverseRadiusSquared = 1 / (radius * radius);

      for (let index = 0; index < mesh.restU.length; index += 1) {
        const activeMask = mesh.mask[index] * mesh.pin[index];
        if (activeMask < 0.02) continue;

        const dx = mesh.restU[index] - u;
        const dy = mesh.restV[index] - v;
        const distance = Math.hypot(dx, dy);
        if (distance < 0.0001) continue;

        const weight = Math.exp(-(dx * dx + dy * dy) * inverseRadiusSquared);
        const amount = impulse * weight * activeMask / distance;
        mesh.velocityX[index] += dx * amount;
        mesh.velocityY[index] += dy * amount;
        clampVertex(index);
      }

      motionActive = true;
      scheduleFrame();
    },
    resume: () => {
      if (failed || destroyed) return;
      canRender = true;
      updateVertices();
      drawFrame();
      if (motionActive || dragging) scheduleFrame();
    },
    pause: () => {
      canRender = false;
      stopAnimation();
    },
    destroy: cleanup,
  };
}

export default function RubberPortrait({
  src,
  alt,
  className = '',
  expression: propExpression,
  onExpressionChange,
}: RubberPortraitProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<RubberEngine | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startedAt: number;
    moved: boolean;
  } | null>(null);
  const warningRef = useRef(false);
  const [webglReady, setWebglReady] = useState(false);

  const [internalExpression, setInternalExpression] = useState<ExpressionType>('idle');
  const activeExpression = propExpression ?? internalExpression;

  const timerRef = useRef<number | null>(null);
  const releaseIndexRef = useRef(0);

  const handleExpressionChange = (next: ExpressionType) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setInternalExpression(next);
    onExpressionChange?.(next);

    if (next !== 'idle' && next !== 'stretching') {
      timerRef.current = window.setTimeout(() => {
        setInternalExpression('idle');
        onExpressionChange?.('idle');
        timerRef.current = null;
      }, 4500);
    }
  };

  const warnFallback = (reason: unknown) => {
    if (!import.meta.env.DEV || warningRef.current) return;
    warningRef.current = true;
    const detail = reason instanceof Error ? reason.message : 'WebGL unavailable';
    console.warn(`[RubberPortrait] ${detail}; showing the static image.`);
  };

  useEffect(() => {
    const root = rootRef.current;
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!root || !image || !canvas) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine: RubberEngine | null = null;
    let visible = false;
    let initializing = false;
    let failed = false;
    let disposed = false;

    const clearPointerState = () => {
      dragRef.current = null;
      delete root.dataset.dragging;
      root.dataset.canGrab = 'false';
    };

    const releaseEngine = () => {
      engine?.destroy();
      engine = null;
      engineRef.current = null;
      setWebglReady(false);
      clearPointerState();
    };

    const boot = async () => {
      if (disposed || failed || initializing || engine || !visible || document.hidden || reducedMotion.matches) return;
      initializing = true;

      try {
        if (!image.complete) {
          await new Promise<void>((resolve, reject) => {
            image.addEventListener('load', () => resolve(), { once: true });
            image.addEventListener('error', () => reject(new Error('Portrait image failed to load')), { once: true });
          });
        }
        if (!image.naturalWidth || !image.naturalHeight) {
          throw new Error('Portrait image failed to load');
        }
        if (typeof image.decode === 'function') await image.decode();
        if (disposed || !visible || document.hidden || reducedMotion.matches) return;

        engine = createRubberEngine(root, canvas, image, (error) => {
          failed = true;
          warnFallback(error);
          releaseEngine();
        });
        engineRef.current = engine;
        setWebglReady(true);
      } catch (error) {
        failed = true;
        warnFallback(error);
        releaseEngine();
      } finally {
        initializing = false;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) engine?.pause();
      else if (visible) engine?.resume();
    };

    const onMotionChange = () => {
      if (reducedMotion.matches) releaseEngine();
      else if (visible) void boot();
    };

    if (!('IntersectionObserver' in window)) {
      failed = true;
      warnFallback(new Error('IntersectionObserver is unavailable'));
    } else {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) engine?.pause();
        else {
          void boot().then(() => {
            if (visible && !document.hidden) engine?.resume();
          });
        }
      });
      observer.observe(root);
      document.addEventListener('visibilitychange', onVisibilityChange);
      reducedMotion.addEventListener('change', onMotionChange);

      return () => {
        disposed = true;
        observer.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedMotion.removeEventListener('change', onMotionChange);
        releaseEngine();
      };
    }

    return () => {
      disposed = true;
    };
  }, []);

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = event.currentTarget;
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      const dist = Math.hypot(dx, dy);
      if (!drag.moved && dist > 5) drag.moved = true;

      const image = imageRef.current;
      const engine = engineRef.current;
      const point = image ? getTexturePoint(event.clientX, event.clientY, root, image) : null;
      if (point && engine) engine.moveDrag(point.u, point.v);

      if (dist > 10 && activeExpression !== 'stretching') {
        handleExpressionChange('stretching');
      }
      return;
    }

    const image = imageRef.current;
    const engine = engineRef.current;
    const point = image ? getTexturePoint(event.clientX, event.clientY, root, image) : null;
    const canGrab = Boolean(
      webglReady
      && point
      && engine?.isCharacterPoint(point.u, point.v),
    );
    root.dataset.canGrab = String(canGrab);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const image = imageRef.current;
    const engine = engineRef.current;
    const point = image ? getTexturePoint(event.clientX, event.clientY, event.currentTarget, image) : null;
    if (!webglReady || !point || !engine?.isCharacterPoint(point.u, point.v)) return;

    event.preventDefault();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: performance.now(),
      moved: false,
    };
    engine.beginDrag(point.u, point.v);
    event.currentTarget.dataset.dragging = 'true';
    event.currentTarget.dataset.canGrab = 'true';

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Continue using window pointer listeners if capture is unsupported
    }
  };

  const finishPointer = (
    event: ReactPointerEvent<HTMLDivElement>,
    allowClickPulse: boolean,
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const engine = engineRef.current;
    const duration = performance.now() - drag.startedAt;
    if (allowClickPulse && !drag.moved && duration < 280) {
      const image = imageRef.current;
      const point = image ? getTexturePoint(event.clientX, event.clientY, event.currentTarget, image) : null;
      if (point) engine?.clickPulse(point.u, point.v);
      else engine?.releaseDrag();

      handleExpressionChange('idle');
    } else {
      engine?.releaseDrag();

      const releases: ExpressionType[] = ['angry', 'crying', 'funny'];
      const nextExpr = releases[releaseIndexRef.current % releases.length];
      releaseIndexRef.current += 1;
      handleExpressionChange(nextExpr);
    }

    dragRef.current = null;
    delete event.currentTarget.dataset.dragging;
    event.currentTarget.dataset.canGrab = 'false';
  };

  const onPointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) event.currentTarget.dataset.canGrab = 'false';
  };

  const rootClassName = ['rubber-portrait', 'about-rubber-portrait', className]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <SpeechBubble
        expression={activeExpression}
        onSelectExpression={handleExpressionChange}
      />
      <div
        ref={rootRef}
        className={`${rootClassName}${webglReady ? ' is-webgl-ready' : ''}`}
        data-can-grab="false"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishPointer(event, true)}
        onPointerCancel={(event) => finishPointer(event, false)}
        onPointerLeave={onPointerLeave}
      >
        <img
          ref={imageRef}
          className="rubber-portrait__image"
          src={src}
          alt={alt}
          draggable={false}
          decoding="async"
          onError={() => warnFallback(new Error('Portrait image failed to load'))}
        />
        <canvas
          ref={canvasRef}
          className="rubber-portrait__canvas"
          aria-hidden="true"
        />
        <FaceExpressionOverlay expression={activeExpression} />
      </div>
    </>
  );
}
