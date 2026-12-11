import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import AsteroidBeltPlanet from '../../components/ui/asteroid-belt-planet.tsx';
import { EMAIL } from '../../config/contact';
import './Contact.css';

gsap.registerPlugin(ScrollTrigger);

/* Every glyph is its own span so the scroll timeline can pull the text apart. */
function Chars({ text }) {
  return Array.from(text).map((char, i) => (
    <span className="ch" aria-hidden="true" key={`${char}-${i}`}>{char === ' ' ? ' ' : char}</span>
  ));
}

function ContactScene() {
  const sceneRef = useRef(null);
  const [planetReady, setPlanetReady] = useState(false);
  const [params] = useState(() => {
    const narrow = typeof window !== 'undefined' && window.innerWidth < 820;
    return narrow
      ? { ink: '#f4f2eb', background: '#101010', center: [0.5, 0.38], size: 0.82, rocks: 700 }
      : { ink: '#f4f2eb', background: '#101010', center: [0.78, 0.5], size: 0.78, rocks: 1600 };
  });

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;

    // Pre-warm AsteroidBeltPlanet during idle time so WebGL/shader setup
    // never causes a ~1s hitch when scrolling from Projects to Research.
    let idleId;
    let timerId;
    const warm = () => setPlanetReady(true);

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(warm, { timeout: 2000 });
    } else {
      timerId = window.setTimeout(warm, 1200);
    }

    return () => {
      if (idleId !== undefined && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray('.ch', scene);
      const blocks = gsap.utils.toArray('.contact-fly', scene);

      const tl = gsap.timeline({
        defaults: { ease: 'power2.in' },
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: '+=190%',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
        },
      });

      tl.to({}, { duration: 0.2 })
        // Pull each glyph into the asteroid belt around the planet.
        .to(chars, {
          x: (index, element) => {
            const rect = element.getBoundingClientRect();
            return window.innerWidth * 0.68 - (rect.left + rect.width / 2) + (Math.random() - 0.5) * 180;
          },
          y: (index, element) => {
            const rect = element.getBoundingClientRect();
            return window.innerHeight * 0.5 - (rect.top + rect.height / 2) + (Math.random() - 0.5) * 220;
          },
          rotation: () => (Math.random() - 0.5) * 540,
          scale: () => 0.12 + Math.random() * 0.22,
          opacity: 0,
          filter: 'blur(4px)',
          duration: 1.05,
          ease: 'power3.in',
          stagger: { amount: 0.75, from: 'start' },
        })
        .to(blocks, {
          x: () => window.innerWidth * 0.32,
          opacity: 0,
          filter: 'blur(5px)',
          duration: 0.75,
          ease: 'power2.in',
          stagger: 0.06,
        }, '<0.12')
        // hand over to the footer
        .to('.contact-veil', { opacity: 1, duration: 0.5, ease: 'none' }, '>-0.18');
    }, scene);

    return () => ctx.revert();
  }, []);

  return (
    <section className="contact-scene" id="contact" ref={sceneRef}>
      {planetReady && (
        <AsteroidBeltPlanet
          height="100%"
          className="contact-scene__planet"
          params={params}
          interactive
          shatter={false}
          renderScale={0.75}
          aria-label="A cratered planet circled by a belt of tumbling asteroids"
        />
      )}
      <div className="contact-copy">
        <p className="contact-label mono contact-fly">
          <i>04</i> HAVE SOMETHING IN MIND?
        </p>

        <a href={`mailto:${EMAIL}`} className="contact-title" aria-label="Make it matter. Send Rudraksh an email">
          <span className="contact-title__line"><Chars text="MAKE IT" /></span>
          <span className="contact-title__line contact-title__line--accent"><Chars text="MATTER." /></span>
        </a>

        <a className="contact-sub mono contact-fly" href={`mailto:${EMAIL}`}>
          <Chars text="GOOD IDEAS DESERVE GREAT ENGINEERING" />
        </a>
      </div>
      <div className="contact-veil" aria-hidden="true" />
    </section>
  );
}

export default function Contact() {
  return <ContactScene />;
}
