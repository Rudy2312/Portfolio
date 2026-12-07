import { useCallback, useEffect, useRef, useState } from 'react';
import GooeyNav from './GooeyNav.jsx';
import './Navbar.css';

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Research', href: '#research' },
  { label: 'Contact', href: '#contact' },
];

export default function Navbar() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 640,
  );
  const ignoreScrollUntilRef = useRef(0);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      if (performance.now() < ignoreScrollUntilRef.current) return;

      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;

      if (scrollY < 40) {
        setActiveIndex(0);
        return;
      }

      if (winHeight + scrollY >= docHeight - 24) {
        setActiveIndex(NAV_ITEMS.length - 1);
        return;
      }

      const triggerY = winHeight * 0.38;
      let matchedIndex = 0;

      NAV_ITEMS.forEach((item, index) => {
        const el = document.getElementById(item.href.slice(1));
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          matchedIndex = index;
        }
      });

      setActiveIndex(matchedIndex);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateActiveFromScroll);
      }
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleChange = useCallback((index) => {
    ignoreScrollUntilRef.current = performance.now() + 900;
    setActiveIndex(index);
  }, []);

  return (
    <div className="site-navigation">
      <GooeyNav
        items={NAV_ITEMS}
        activeIndex={activeIndex}
        onChange={handleChange}
        theme="dark"
        size={isMobile ? 'sm' : 'md'}
        frame={true}
        color="#A3E635"
        activeTextColor="#101010"
        colors={['#A3E635']}
        particleCount={15}
        spread={56}
        animationTime={600}
        timeVariance={300}
        gooeyness={0.5}
        wobble={0.5}
        hoverEffect={true}
        style={{
          '--gn-frame': 'transparent',
          '--gn-frame-edge': 'rgba(255, 255, 255, 0.12)',
          '--gn-frame-highlight': 'rgba(255, 255, 255, 0.05)',
          '--gn-frame-shadow': 'none',
        }}
      />
    </div>
  );
}
