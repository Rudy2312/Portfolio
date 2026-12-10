import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import './RubberPortrait.css';

type RubberPortraitProps = {
  src?: string;
  alt: string;
  className?: string;
  /** Called with the current punch line whenever it changes (never on drag movement). */
  onLineChange?: (line: string) => void;
};

type FaceName = 'neutral' | 'crying' | 'angry';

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
  setFace: (name: FaceName, image: HTMLImageElement) => void;
  hasFace: (name: FaceName) => boolean;
  showFace: (name: FaceName, durationMs: number) => boolean;
  afterSettle: (callback: () => void) => void;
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

/* Every expression is one complete, pixel-aligned portrait (same 1024 x 1024 framing). */
const EXPRESSIONS: Record<FaceName, string> = {
  neutral: '/images/rudy-chibi-avatar.jpg',
  crying: '/images/rudy-chibi-crying.webp',
  angry: '/images/rudy-chibi-angry.webp',
};

const REACTION_CONFIG = {
  minimumStretch: 0.08,
  hideHelloAfter: 3,
  cryAt: 4,
  angryAt: 6,
  cryDuration: 2200,
  angryDuration: 3000,
  crossfadeDuration: 70,
  // not part of the brief's object, kept here so all behaviour lives in one place
  angryRepeatDuration: 900,
  reducedCrossfadeDuration: 100,
  hurtScale: 0.985,
  hurtDuration: 120,
  maxRecoilWait: 700,
};

const HELLO_EXIT_MS = 250;

export const PORTRAIT_LINES = {
  neutral: 'I build interfaces that don’t just work. They react.',
  stretch1: 'Yep, the portfolio fights back.',
  stretch2: 'Careful. He can feel that.',
  stretch3: 'One more pull. See what happens.',
  crying: 'Okay. That one hurt.',
  afterCrying: 'All good. Probably.',
  stretch5: 'You’re really testing the physics.',
  angry: 'Congratulations. You made the developer angry.',
  afterAngry: 'Pull again. I dare you.',
};

function SpeechBubble({ leaving, reduced }: { leaving: boolean; reduced: boolean }) {
  return (
    <div
      className={`speech-bubble-slot${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`}
      aria-hidden={leaving || undefined}
    >
      <div className="speech-bubble" role={leaving ? undefined : 'note'}>
        <span className="speech-bubble__text">Hello!</span>
        <span className="speech-bubble__wave" aria-hidden="true">👋</span>
        <span className="speech-bubble__tail" aria-hidden="true" />
      </div>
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
  isReduced: () => boolean,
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
  const faces: Partial<Record<FaceName, WebGLTexture>> = {};
  let faceA: FaceName = 'neutral';
  let faceB: FaceName = 'neutral';
  let mixAmount = 0;
  let fadeStart = 0;
  let fadeDuration = 0;
  let fading = false;
  let mixLocation: WebGLUniformLocation | null = null;
  const settleCallbacks: Array<() => void> = [];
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
    uniform sampler2D uTextureB;
    uniform float uMix;
    varying vec2 vUv;

    void main() {
      vec4 color = mix(texture2D(uTexture, vUv), texture2D(uTextureB, vUv), uMix);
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
    if (texture && !faces.neutral) gl.deleteTexture(texture);
    (Object.keys(faces) as FaceName[]).forEach((name) => {
      const faceTexture = faces[name];
      if (faceTexture) gl.deleteTexture(faceTexture);
      delete faces[name];
    });
    texture = null;
    settleCallbacks.length = 0;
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

  const maxPull = () => (isReduced() ? 0 : mobile ? MOBILE_MAX_PULL : DESKTOP_MAX_PULL);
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
    if (mixLocation) gl.uniform1f(mixLocation, mixAmount);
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

  const bindFaces = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, faces[faceA] ?? faces.neutral ?? null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, faces[faceB] ?? faces.neutral ?? null);
    gl.activeTexture(gl.TEXTURE0);
  };

  // "recoil finished" for the reactions: visually at rest, a little earlier than the strict physics threshold
  const nearRest = () => {
    for (let index = 0; index < mesh.restU.length; index += 1) {
      if (
        Math.abs(mesh.offsetX[index]) > 0.004
        || Math.abs(mesh.offsetY[index]) > 0.004
        || Math.abs(mesh.velocityX[index]) > 0.08
        || Math.abs(mesh.velocityY[index]) > 0.08
      ) return false;
    }
    return true;
  };

  const flushSettled = () => {
    if (!settleCallbacks.length) return;
    settleCallbacks.splice(0).forEach((callback) => callback());
  };

  const uploadFace = (name: FaceName, source: HTMLImageElement) => {
    const faceTexture = faces[name] ?? gl.createTexture();
    if (!faceTexture) throw new Error('WebGL could not allocate an expression texture');
    // upload on a scratch unit so the textures bound for drawing are never disturbed
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, faceTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.activeTexture(gl.TEXTURE0);
    faces[name] = faceTexture;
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

      if (fading) {
        const progress = fadeDuration > 0 ? Math.min(1, Math.max(0, (timestamp - fadeStart) / fadeDuration)) : 1;
        mixAmount = progress;
        if (progress >= 1) {
          fading = false;
          faceA = faceB;
          mixAmount = 0;
          bindFaces();
        }
      }

      updateVertices();
      drawFrame();
      motionActive = moving;
      if (settleCallbacks.length && !dragging && nearRest()) flushSettled();
      if (moving || dragging || fading) scheduleFrame();
      else {
        lastFrameTime = 0;
        accumulator = 0;
        flushSettled();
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
    const textureBLocation = gl.getUniformLocation(program, 'uTextureB');
    mixLocation = gl.getUniformLocation(program, 'uMix');
    if (positionLocation < 0 || uvLocation < 0 || textureLocation === null || textureBLocation === null || mixLocation === null) {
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
    faces.neutral = texture;
    gl.uniform1i(textureLocation, 0);
    gl.uniform1i(textureBLocation, 1);
    gl.uniform1f(mixLocation, 0);
    bindFaces();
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
    setFace: (name, source) => {
      if (failed || destroyed || name === 'neutral') return;
      try {
        uploadFace(name, source);
        bindFaces();
      } catch (error) {
        // a broken expression asset must never take the portrait down
        delete faces[name];
        if (import.meta.env.DEV) console.warn(`[RubberPortrait] ${name} texture upload failed`, error);
      }
    },
    hasFace: (name) => Boolean(faces[name]),
    showFace: (name, durationMs) => {
      if (failed || destroyed || !faces[name]) return false;
      if (name === (fading ? faceB : faceA)) return true;
      // a crossfade already in flight is committed to its nearer face before the next one starts
      if (fading) faceA = mixAmount >= 0.5 ? faceB : faceA;
      faceB = name;
      mixAmount = 0;
      fadeDuration = Math.max(0, durationMs);
      fadeStart = performance.now();
      fading = true;
      bindFaces();
      scheduleFrame();
      return true;
    },
    afterSettle: (callback) => {
      if (failed || destroyed || (!dragging && nearRest())) {
        callback();
        return;
      }
      settleCallbacks.push(callback);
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

function loadFaceImage(name: FaceName, src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const settle = () => resolve(img);
      if (typeof img.decode === 'function') img.decode().then(settle, settle);
      else settle();
    };
    img.onerror = () => reject(new Error(`${name} expression failed to load (${src})`));
    img.src = src;
  });
}

export default function RubberPortrait({
  src = EXPRESSIONS.neutral,
  alt,
  className = '',
  onLineChange,
}: RubberPortraitProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RubberEngine | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startedAt: number;
    moved: boolean;
    maxDistance: number;
    counted: boolean;
  } | null>(null);
  const warningRef = useRef(false);
  const [webglReady, setWebglReady] = useState(false);

  // Stretch count: React state for rendering, mirrored in a ref so pointer handlers never read a stale value.
  const [stretchCount, setStretchCount] = useState(0);
  const countRef = useRef(0);
  const [helloState, setHelloState] = useState<'visible' | 'leaving' | 'gone'>('visible');

  const reducedRef = useRef(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const loadedFacesRef = useRef<Partial<Record<FaceName, HTMLImageElement>>>({});
  const facePromisesRef = useRef<Partial<Record<FaceName, Promise<HTMLImageElement | null>>>>({});
  const timersRef = useRef<number[]>([]);
  const animationsRef = useRef<Animation[]>([]);
  const tokenRef = useRef(0);
  const reactionRef = useRef<'idle' | 'crying' | 'angry'>('idle');
  const onLineChangeRef = useRef(onLineChange);
  onLineChangeRef.current = onLineChange;

  const warnFallback = (reason: unknown) => {
    if (!import.meta.env.DEV || warningRef.current) return;
    warningRef.current = true;
    const detail = reason instanceof Error ? reason.message : 'WebGL unavailable';
    console.warn(`[RubberPortrait] ${detail}; showing the static image.`);
  };

  /* ---------- reaction plumbing ---------- */

  const clearReactionTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const cancelBodyMotion = () => {
    animationsRef.current.forEach((animation) => animation.cancel());
    animationsRef.current = [];
    const body = bodyRef.current;
    if (body) {
      body.style.transition = '';
      body.style.scale = '';
    }
  };

  /** Runs `callback` after `delay` ms unless a newer reaction has started in the meantime. */
  const later = (token: number, delay: number, callback: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((timer) => timer !== id);
      if (token === tokenRef.current) callback();
    }, delay);
    timersRef.current.push(id);
  };

  const setLine = (line: string) => onLineChangeRef.current?.(line);

  const fadeDuration = () => (reducedRef.current ? REACTION_CONFIG.reducedCrossfadeDuration : REACTION_CONFIG.crossfadeDuration);

  const ensureFace = (name: FaceName) => {
    if (name === 'neutral') return Promise.resolve(imageRef.current);
    const existing = facePromisesRef.current[name];
    if (existing) return existing;
    const promise = loadFaceImage(name, EXPRESSIONS[name]).then(
      (img) => {
        loadedFacesRef.current[name] = img;
        engineRef.current?.setFace(name, img);
        return img;
      },
      (error: unknown) => {
        // keep the neutral portrait and carry on
        if (import.meta.env.DEV) console.warn(`[RubberPortrait] ${error instanceof Error ? error.message : error}`);
        return null;
      },
    );
    facePromisesRef.current[name] = promise;
    return promise;
  };

  const showFace = (name: FaceName, token: number) => {
    const apply = () => {
      if (token !== tokenRef.current) return;
      engineRef.current?.showFace(name, fadeDuration());
    };
    if (name === 'neutral' || engineRef.current?.hasFace(name)) apply();
    else void ensureFace(name).then(apply);
  };

  const animateBody = (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    const body = bodyRef.current;
    if (!body || reducedRef.current || typeof body.animate !== 'function') return;
    animationsRef.current.push(body.animate(keyframes, options));
  };

  const glowCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || reducedRef.current || typeof canvas.animate !== 'function') return;
    const rest = 'drop-shadow(0 0 0 rgba(183, 250, 101, 0))';
    const lit = 'drop-shadow(0 0 16px rgba(183, 250, 101, 0.5))';
    animationsRef.current.push(
      canvas.animate([{ filter: rest }, { filter: lit, offset: 0.25 }, { filter: lit, offset: 0.55 }, { filter: rest }], {
        duration: 500,
        easing: 'ease-out',
      }),
    );
  };

  /** Waits for the release recoil to settle (or a safety cap), then runs the reaction once. */
  const afterRecoil = (token: number, run: () => void) => {
    let done = false;
    const go = () => {
      if (done || token !== tokenRef.current) return;
      done = true;
      run();
    };
    const engine = engineRef.current;
    if (engine) engine.afterSettle(go);
    later(token, REACTION_CONFIG.maxRecoilWait, go);
    if (!engine) go();
  };

  const returnToNeutral = (token: number) => {
    showFace('neutral', token);
    reactionRef.current = 'idle';
    setLine(countRef.current >= REACTION_CONFIG.angryAt ? PORTRAIT_LINES.afterAngry
      : countRef.current > REACTION_CONFIG.cryAt ? PORTRAIT_LINES.stretch5
        : PORTRAIT_LINES.afterCrying);
  };

  const playCry = () => {
    clearReactionTimers();
    cancelBodyMotion();
    const token = ++tokenRef.current;
    reactionRef.current = 'crying';
    void ensureFace('crying');

    afterRecoil(token, () => {
      const startCry = () => {
        showFace('crying', token);
        setLine(PORTRAIT_LINES.crying);
        animateBody(
          [{ translate: '0 0' }, { translate: '0 -2.5px' }, { translate: '0 2px' }, { translate: '0 0' }],
          { duration: 170, iterations: 2, easing: 'ease-in-out' },
        );
        later(token, REACTION_CONFIG.cryDuration, () => returnToNeutral(token));
      };

      if (reducedRef.current) {
        startCry();
        return;
      }
      // brief hurt / scrunched squash before the face changes
      const body = bodyRef.current;
      if (body) {
        body.style.transition = 'scale 40ms ease-out';
        body.style.scale = String(REACTION_CONFIG.hurtScale);
      }
      later(token, REACTION_CONFIG.hurtDuration, () => {
        if (body) {
          body.style.transition = 'scale 140ms ease-out';
          body.style.scale = '';
        }
        startCry();
      });
    });
  };

  const playAngry = (hold: number, announce: boolean) => {
    clearReactionTimers();
    cancelBodyMotion();
    const token = ++tokenRef.current;
    reactionRef.current = 'angry';
    void ensureFace('angry');

    afterRecoil(token, () => {
      showFace('angry', token);
      if (announce) setLine(PORTRAIT_LINES.angry);
      animateBody(
        [
          { translate: '0 0' },
          { translate: '-3px 0', offset: 0.17 },
          { translate: '3px 0', offset: 0.5 },
          { translate: '-2px 0', offset: 0.78 },
          { translate: '0 0' },
        ],
        { duration: 300, easing: 'linear' },
      );
      glowCanvas();
      later(token, hold, () => returnToNeutral(token));
    });
  };

  /** Called exactly once per valid stretch, on release. */
  const registerStretch = () => {
    const next = countRef.current + 1;
    countRef.current = next;
    setStretchCount(next);

    if (next === REACTION_CONFIG.cryAt) playCry();
    else if (next >= REACTION_CONFIG.angryAt) {
      playAngry(next === REACTION_CONFIG.angryAt ? REACTION_CONFIG.angryDuration : REACTION_CONFIG.angryRepeatDuration, next === REACTION_CONFIG.angryAt);
    } else if (next === REACTION_CONFIG.cryAt + 1) {
      // stretch 5: stay with the crying reaction until it finishes; otherwise it is already neutral
      if (reactionRef.current === 'idle') setLine(PORTRAIT_LINES.stretch5);
    } else if (next === 1) setLine(PORTRAIT_LINES.stretch1);
    else if (next === 2) setLine(PORTRAIT_LINES.stretch2);
    else if (next === 3) setLine(PORTRAIT_LINES.stretch3);
  };

  // cleanup reaction timers and motion on unmount
  useEffect(() => () => {
    tokenRef.current += 1;
    clearReactionTimers();
    animationsRef.current.forEach((animation) => animation.cancel());
    animationsRef.current = [];
  }, []);

  // decorative HELLO bubble leaves after the third valid stretch, then unmounts completely
  useEffect(() => {
    if (stretchCount < REACTION_CONFIG.hideHelloAfter || helloState !== 'visible') return undefined;
    setHelloState('leaving');
    return undefined;
  }, [stretchCount, helloState]);

  useEffect(() => {
    if (helloState !== 'leaving') return undefined;
    const id = window.setTimeout(() => setHelloState('gone'), reducedMotion ? REACTION_CONFIG.reducedCrossfadeDuration : HELLO_EXIT_MS);
    return () => window.clearTimeout(id);
  }, [helloState, reducedMotion]);

  /* ---------- engine lifecycle ---------- */

  useEffect(() => {
    const root = rootRef.current;
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!root || !image || !canvas) return undefined;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncReduced = () => {
      reducedRef.current = reducedQuery.matches;
      setReducedMotion(reducedQuery.matches);
    };
    syncReduced();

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
      if (disposed || failed || initializing || engine || !visible || document.hidden) return;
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
        if (disposed || !visible || document.hidden) return;

        engine = createRubberEngine(root, canvas, image, () => reducedRef.current, (error) => {
          failed = true;
          warnFallback(error);
          releaseEngine();
        });
        engineRef.current = engine;
        // textures are uploaded once; anything already preloaded goes up straight away
        (Object.keys(loadedFacesRef.current) as FaceName[]).forEach((name) => {
          const loaded = loadedFacesRef.current[name];
          if (loaded) engine?.setFace(name, loaded);
        });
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

    // the old behaviour disabled WebGL entirely under reduced motion; the mesh now simply stays still
    const onMotionChange = () => syncReduced();

    // preload every expression as soon as the portrait approaches the viewport
    let preloadObserver: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      preloadObserver = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        preloadObserver?.disconnect();
        void ensureFace('crying');
        void ensureFace('angry');
      }, { rootMargin: '600px 0px' });
      preloadObserver.observe(root);
    }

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
      reducedQuery.addEventListener('change', onMotionChange);

      // touch: only a gesture that starts on the character is captured; scrolling anywhere else is untouched
      const onTouchStart = (event: TouchEvent) => {
        const touch = event.touches[0];
        const portrait = imageRef.current;
        const active = engineRef.current;
        if (!touch || !portrait || !active) return;
        const point = getTexturePoint(touch.clientX, touch.clientY, root, portrait);
        if (point && active.isCharacterPoint(point.u, point.v)) event.preventDefault();
      };
      root.addEventListener('touchstart', onTouchStart, { passive: false });

      return () => {
        disposed = true;
        observer.disconnect();
        preloadObserver?.disconnect();
        root.removeEventListener('touchstart', onTouchStart);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onMotionChange);
        releaseEngine();
      };
    }

    return () => {
      disposed = true;
      preloadObserver?.disconnect();
    };
  }, []);

  /* ---------- pointer handling ---------- */

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = event.currentTarget;
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      const dist = Math.hypot(dx, dy);
      if (!drag.moved && dist > 5) drag.moved = true;
      // live drag distance lives in a ref, never in state
      drag.maxDistance = Math.max(drag.maxDistance, dist);

      const image = imageRef.current;
      const engine = engineRef.current;
      const point = image ? getTexturePoint(event.clientX, event.clientY, root, image) : null;
      if (point && engine) engine.moveDrag(point.u, point.v);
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
    if (dragRef.current) return;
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
      maxDistance: 0,
      counted: false,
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
    released: boolean,
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    // clear first: a second pointerup / lostpointercapture for the same gesture can never count twice
    dragRef.current = null;

    const engine = engineRef.current;
    const duration = performance.now() - drag.startedAt;
    const width = event.currentTarget.getBoundingClientRect().width || 1;
    const stretch = drag.maxDistance / width;

    if (released && !drag.moved && duration < 280) {
      // a tap: soft pulse only, never counted
      const image = imageRef.current;
      const point = image ? getTexturePoint(event.clientX, event.clientY, event.currentTarget, image) : null;
      if (point) engine?.clickPulse(point.u, point.v);
      else engine?.releaseDrag();
    } else {
      engine?.releaseDrag();
      if (released && !drag.counted && stretch > REACTION_CONFIG.minimumStretch) {
        drag.counted = true;
        registerStretch();
      }
    }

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
      {helloState !== 'gone' && <SpeechBubble leaving={helloState === 'leaving'} reduced={reducedMotion} />}
      <div
        ref={rootRef}
        className={`${rootClassName}${webglReady ? ' is-webgl-ready' : ''}`}
        data-can-grab="false"
        data-stretches={stretchCount}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishPointer(event, true)}
        onPointerCancel={(event) => finishPointer(event, false)}
        onPointerLeave={onPointerLeave}
      >
        <div className="rubber-portrait__body" ref={bodyRef}>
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
        </div>
      </div>
    </>
  );
}
