import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import GradientText from './GradientText.jsx';
import TechText from './TechText.jsx';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger);

const DESCRIPTION =
  'I turn ideas into interactive web experiences — blending code, motion and real-time 3D to build interfaces that feel alive, not just functional.';
const DESCRIPTION_SEGMENTS = [
  { text: 'I turn ideas into' },
  { text: 'interactive web experiences', gradient: true },
  { text: '— blending code, motion and' },
  { text: 'real-time 3D', gradient: true },
  { text: 'to build interfaces that feel alive, not just functional.' },
];
const GRADIENT_COLORS = ['#5227FF', '#FF9FFC', '#B497CF'];
const HERO_COLORS = {
  heading: '#D2D1CC',
  accent: '#A3E635',
};

function HeroGradient({ children }) {
  return (
    <GradientText
      colors={GRADIENT_COLORS}
      animationSpeed={8}
      variant="flow"
      glow={0.4}
    >
      {children}
    </GradientText>
  );
}

export default function Hero({ isReady = true }) {
  const sectionRef = useRef(null);

  // Scroll-linked motion: slow background parallax + content easing out into the next section
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      const scrollTrigger = {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      };

      gsap.to('.hero-bg__parallax', { yPercent: 8, ease: 'none', scrollTrigger });
      gsap.to('.hero-content', {
        y: -56,
        opacity: 0.15,
        ease: 'none',
        scrollTrigger: { ...scrollTrigger, end: 'bottom 25%' },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // Entrance sequence — starts once the preloader has finished
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!isReady || !section) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo('.hero-bg', { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'power2.out', clearProps: 'opacity' }, 0)
        .fromTo('.hero-bg__img', { scale: 1.16 }, { scale: 1.04, duration: 3.2, ease: 'power2.out' }, 0)
        .fromTo(
          '.hero-tech-wordmark',
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.1, ease: 'power4.out', clearProps: 'transform,opacity' },
          0.2,
        )
        .fromTo(
          '.hero-word__in',
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.025, clearProps: 'transform,opacity' },
          0.75,
        )
        .fromTo(
          '.hero-fade',
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, stagger: 0.12, clearProps: 'transform,opacity' },
          1.15,
        );
    }, section);

    return () => ctx.revert();
  }, [isReady]);

  return (
    <section ref={sectionRef} className="hero-section" id="home">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-bg__parallax">
          <img
            className="hero-bg__img"
            src="/images/hero-angel-bg.png"
            alt=""
            decoding="async"
            fetchPriority="high"
          />
        </div>
        <div className="hero-bg__shade" />
      </div>

      <div className="hero-inner">
        <div className="hero-meta mono hero-fade">
          <span>PORTFOLIO / 2026</span>
          <a className="hero-meta__scroll" href="#about">
            SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero-content">
          <div className="hero-tech-wordmark" role="img" aria-label="Rudy">
            <div className="hero-tech-canvas" aria-hidden="true">
              {isReady && (
                <TechText
                  text="RUDY"
                  fontWeight={800}
                  fontSize={360}
                  align="left"
                  letterSpacing={-0.035}
                  color={HERO_COLORS.heading}
                  accentColor={HERO_COLORS.heading}
                  reveal="letter"
                  dashLength={4}
                  dashGap={2}
                  specks={15}
                  intro="none"
                  introDuration={2}
                  clickKick
                  draggable={false}
                  selection={false}
                  labels={false}
                  sweep={false}
                  guides={false}
                />
              )}
            </div>
          </div>

          <p className="hero-intro" aria-label={DESCRIPTION}>
            {DESCRIPTION_SEGMENTS.map((segment, segmentIndex) => {
              if (segment.gradient) {
                return (
                  <span key={segment.text} aria-hidden="true">
                    <span className="hero-word">
                      <span className="hero-word__in">
                        <HeroGradient>{segment.text}</HeroGradient>
                      </span>
                    </span>
                    {segmentIndex < DESCRIPTION_SEGMENTS.length - 1 ? ' ' : ''}
                  </span>
                );
              }

              const segmentWords = segment.text.split(' ');
              return segmentWords.map((word, wordIndex) => (
                <span key={`${segmentIndex}-${wordIndex}`} aria-hidden="true">
                  <span className="hero-word">
                    <span className="hero-word__in">{word}</span>
                  </span>
                  {wordIndex < segmentWords.length - 1 || segmentIndex < DESCRIPTION_SEGMENTS.length - 1 ? ' ' : ''}
                </span>
              ));
            })}
          </p>

          <div className="hero-specs mono hero-fade">
            <span>DEVELOPER / CREATOR</span>
            <span aria-hidden="true">·</span>
            <span>REAL-TIME 3D</span>
            <span aria-hidden="true">·</span>
            <HeroGradient>INTERACTIVE EXPERIENCES</HeroGradient>
            <span className="hero-specs__arrow" aria-hidden="true">↗</span>
          </div>
        </div>
      </div>
    </section>
  );
}
