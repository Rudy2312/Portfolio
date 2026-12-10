import { useEffect, useRef } from 'react';

/*
 * Original stand-in for the React Bits Pro "Arc Cursor": a crackling electric arc that
 * trails the pointer. Swap for the Pro component once it's installed (see notes).
 */
export default function ArcCursor({ color = '#b7fa65', glow = '#b7fa65', lag = 0.1, branches = 0.35 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = canvas.getContext('2d');
    let dpr = 1;
    let raf = 0;
    const mouse = { x: -100, y: -100, seen: false };
    const tail = { x: -100, y: -100 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const bolt = (a, b, spread, depth) => {
      if (depth === 0) return [a, b];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const off = (Math.random() - 0.5) * spread;
      const mid = { x: mx - (dy / len) * off, y: my + (dx / len) * off };
      const left = bolt(a, mid, spread / 2, depth - 1);
      return [...left.slice(0, -1), ...bolt(mid, b, spread / 2, depth - 1)];
    };

    const stroke = (pts, width, alpha) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (!mouse.seen) return;
      tail.x += (mouse.x - tail.x) * lag;
      tail.y += (mouse.y - tail.y) * lag;
      const dist = Math.hypot(mouse.x - tail.x, mouse.y - tail.y);
      if (dist < 4) return;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;

      const spread = Math.min(70, dist * 0.45);
      const depth = dist > 120 ? 5 : 4;
      const main = bolt(tail, mouse, spread, depth);
      stroke(main, 3, 0.35);
      stroke(main, 1.4, 0.95);

      if (Math.random() < branches && main.length > 4) {
        const from = main[Math.floor(Math.random() * (main.length - 2)) + 1];
        const ang = Math.random() * Math.PI * 2;
        const reach = 14 + Math.random() * Math.min(60, dist * 0.4);
        const to = { x: from.x + Math.cos(ang) * reach, y: from.y + Math.sin(ang) * reach };
        stroke(bolt(from, to, reach * 0.7, 3), 1, 0.7);
      }
      ctx.globalAlpha = 1;
    };

    const onMove = (e) => {
      if (!mouse.seen) {
        tail.x = e.clientX;
        tail.y = e.clientY;
        mouse.seen = true;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.seen = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [color, glow, lag, branches]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: 59, pointerEvents: 'none' }}
    />
  );
}
