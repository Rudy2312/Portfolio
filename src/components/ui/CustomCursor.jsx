import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function CustomCursor() {
  const cursorRef = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced || !cursorRef.current) return undefined;

    const cursor = cursorRef.current;
    const moveX = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
    const moveY = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
    const onMove = (event) => {
      moveX(event.clientX);
      moveY(event.clientY);
    };
    const onEnter = (event) => {
      if (event.target.closest('a, button, [data-cursor="link"]')) cursor.classList.add('is-hovering');
    };
    const onLeave = (event) => {
      if (event.target.closest('a, button, [data-cursor="link"]')) cursor.classList.remove('is-hovering');
    };

    window.addEventListener('mousemove', onMove);
    document.addEventListener('mouseover', onEnter);
    document.addEventListener('mouseout', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onEnter);
      document.removeEventListener('mouseout', onLeave);
    };
  }, []);

  return <div className="custom-cursor" ref={cursorRef} aria-hidden="true"><span /></div>;
}
