import { useEffect, useMemo, useRef } from 'react';
import { FACE_COLS, FACE_ROWS, FACE_TEXT, FACE_EYES } from './asciiFaceData.js';
import './FaceHero.css';

// ASCII portrait whose eyes follow the cursor (and the finger on touch screens).
// The face itself is static text; only the two irises and the blink are redrawn, and only when the
// quantised gaze actually changes, so the cost is a few hundred characters a handful of times a second.

const IRIS = '(@)';
const MAX_DX = 4;          // how many cells an iris can slide sideways inside the socket
const FULL_TURN_PX = 160;  // pointer distance at which the eyes are fully turned toward it
const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const esc = (s) => s.replace(/[&<>]/g, (ch) => HTML_ESC[ch]);

// Idle glances used until the visitor first moves the pointer (and again after a few quiet seconds).
const IDLE_GAZES = [[0, 0], [-3, 0], [3, 0], [2, -1], [-2, 1], [0, 0], [4, 0], [-4, 0]];

function drawFace(gaze, blinking) {
  const rows = FACE_TEXT.map((line) => line.split(''));

  FACE_EYES.forEach((eye, i) => {
    if (blinking) {
      for (let c = eye.left; c <= eye.right; c += 1) {
        rows[eye.row - 1][c] = ' ';
        rows[eye.row + 1][c] = ' ';
        rows[eye.row][c] = '-';
      }
    }
  });

  // irises are collected per row so each can be wrapped in its own <span> for colouring
  const irises = rows.map(() => []);
  if (!blinking) {
    FACE_EYES.forEach((eye, i) => {
      const [dx, dy] = gaze[i];
      irises[eye.row + dy].push(eye.col + dx - 1);
    });
  }

  return rows
    .map((chars, r) => {
      if (!irises[r].length) return esc(chars.join(''));
      const starts = irises[r].sort((a, b) => a - b);
      let out = '';
      let cursor = 0;
      starts.forEach((s) => {
        out += esc(chars.slice(cursor, s).join(''));
        out += `<span class="face-hero__iris">${IRIS}</span>`;
        cursor = s + IRIS.length;
      });
      return out + esc(chars.slice(cursor).join(''));
    })
    .join('\n');
}

export default function FaceHero({ className = '' }) {
  const rootRef = useRef(null);
  const preRef = useRef(null);
  const initialHtml = useMemo(() => drawFace([[0, 0], [0, 0]], false), []);

  useEffect(() => {
    const root = rootRef.current;
    const pre = preRef.current;
    if (!root || !pre) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotion.matches) return undefined; // static, centred portrait

    const pointer = { x: 0, y: 0, active: false, last: 0 };
    const smooth = FACE_EYES.map(() => ({ x: 0, y: 0 })); // eased gaze, -1..1
    const idle = { until: 0, x: 0, y: 0 };
    let rect = null;
    let visible = false;
    let raf = 0;
    let lastKey = '';
    let blinkUntil = 0;
    let nextBlink = performance.now() + 2200;

    const measure = () => { rect = pre.getBoundingClientRect(); };

    const onPointer = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      pointer.last = performance.now();
    };
    const onClick = () => { blinkUntil = performance.now() + 170; };
    const onScrollOrResize = () => { rect = null; };

    const frame = (now) => {
      raf = 0;
      if (!visible) return;
      if (!rect) measure();

      const cellW = rect.width / FACE_COLS;
      const cellH = rect.height / FACE_ROWS;
      const following = pointer.active && now - pointer.last < 5000;

      if (!following && now > idle.until) {
        const [gx, gy] = IDLE_GAZES[Math.floor(Math.random() * IDLE_GAZES.length)];
        idle.x = gx / MAX_DX;
        idle.y = gy;
        idle.until = now + 1400 + Math.random() * 2000;
      }

      const gaze = FACE_EYES.map((eye, i) => {
        let tx;
        let ty;
        if (following) {
          const cx = rect.left + (eye.col + 0.5) * cellW;
          const cy = rect.top + (eye.row + 0.5) * cellH;
          const vx = pointer.x - cx;
          const vy = pointer.y - cy;
          const dist = Math.hypot(vx, vy) || 1;
          const pull = Math.min(1, dist / FULL_TURN_PX);
          tx = (vx / dist) * pull;
          ty = (vy / dist) * pull * 1.25;
        } else {
          tx = idle.x;
          ty = idle.y * 0.9;
        }
        const s = smooth[i];
        s.x += (tx - s.x) * 0.3;
        s.y += (ty - s.y) * 0.3;
        return [Math.round(s.x * MAX_DX), Math.max(-1, Math.min(1, Math.round(s.y)))];
      });

      if (now > nextBlink) {
        blinkUntil = now + 140;
        nextBlink = now + 2600 + Math.random() * 3600;
      }
      const blinking = now < blinkUntil;

      const key = `${blinking ? 1 : 0}|${gaze.map((g) => g.join(',')).join('|')}`;
      if (key !== lastKey) {
        lastKey = key;
        pre.innerHTML = drawFace(gaze, blinking);
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { rect = null; start(); } else stop();
    }, { rootMargin: '120px 0px' });
    io.observe(root);

    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotion = () => { if (reduceMotion.matches) { stop(); pre.innerHTML = drawFace([[0, 0], [0, 0]], false); } else start(); };

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('pointerdown', onClick, { passive: true });
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('visibilitychange', onVisibility);
    reduceMotion.addEventListener('change', onMotion);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('pointerdown', onClick);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('visibilitychange', onVisibility);
      reduceMotion.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`face-hero${className ? ` ${className}` : ''}`}
      role="img"
      aria-label="An ASCII-art portrait whose eyes follow your cursor and blink"
    >
      <pre
        ref={preRef}
        className="face-hero__pre"
        aria-hidden="true"
        // static, locally generated characters (escaped above) – no user input is ever rendered here
        dangerouslySetInnerHTML={{ __html: initialHtml }}
      />
    </div>
  );
}
