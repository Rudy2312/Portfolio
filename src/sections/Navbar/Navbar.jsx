import { useEffect, useState } from 'react';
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
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 640,
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="site-navigation">
      <GooeyNav
        items={NAV_ITEMS}
        initialActiveIndex={0}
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
