import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SectionLabel from './ui/SectionLabel.jsx';
import './SkillsSection.css';

gsap.registerPlugin(ScrollTrigger);

const tools = [
  { name: 'Figma', logo: 'figma' },
  { name: 'Canva', logo: 'canva' },
  { name: 'YOLO', logo: 'yolo' },
  { name: 'React', logo: 'react' },
  { name: 'Three.js', logo: 'threejs' },
  { name: 'Blender', logo: 'blender' },
];

const categories = [
  {
    number: '01',
    name: 'Development',
    skills: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Git and GitHub'],
  },
  {
    number: '02',
    name: 'Creative and 3D',
    skills: ['Three.js', 'React Three Fiber', 'Blender', 'WebGL and GLSL', 'Motion Design', 'Interactive Prototyping'],
  },
  {
    number: '03',
    name: 'AI and Computer Vision',
    skills: ['Python', 'YOLO Object Detection', 'OpenCV', 'Model Integration', 'Image Processing', 'Experimentation and Research'],
  },
];

const knowledgeCards = [
  { label: 'Creative Coding', tone: 'lime' },
  { label: 'Computer Vision', tone: 'paper' },
  { label: 'WebGL Experiments', tone: 'grey' },
  { label: 'Interaction Design', tone: 'lime' },
  { label: 'Building in Public', tone: 'paper' },
];

function handleToolPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
  if (
    event.pointerType === 'touch'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) return;

  const { currentTarget, clientX, clientY } = event;
  const bounds = currentTarget.getBoundingClientRect();
  const x = (clientX - bounds.left) / bounds.width - 0.5;
  const y = (clientY - bounds.top) / bounds.height - 0.5;
  currentTarget.style.setProperty('--tilt-x', `${-y * 8}deg`);
  currentTarget.style.setProperty('--tilt-y', `${x * 8}deg`);
}

function resetToolTilt(event: ReactPointerEvent<HTMLDivElement>) {
  event.currentTarget.style.setProperty('--tilt-x', '0deg');
  event.currentTarget.style.setProperty('--tilt-y', '0deg');
}

export default function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const motionQuery = gsap.matchMedia();
    motionQuery.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap.fromTo('.skills__title, .skills__intro', {
          y: 24,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.skills__header', start: 'top 88%', once: true },
        });

        gsap.fromTo('.skills__tool-content', {
          y: 14,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.skills__tool-strip', start: 'top 90%', once: true },
        });

        gsap.fromTo('.skills__category, .skills__row', {
          y: 12,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.45,
          stagger: 0.035,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.skills__categories', start: 'top 88%', once: true },
        });

        gsap.to('.skills__knowledge-stack', {
          y: -16,
          ease: 'none',
          scrollTrigger: {
            trigger: '.skills__feature',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        });
      }, sectionRef);

      return () => context.revert();
    });

    return () => motionQuery.revert();
  }, []);

  return (
    <section className="skills section-pad" id="skills" ref={sectionRef}>
      <div className="section-shell skills__inner">
        <SectionLabel number="02" right="[ BUILD / DESIGN / EXPERIMENT ]">SKILLS</SectionLabel>

        <header className="skills__header">
          <div className="skills__heading-wrap">
            <h2 className="skills__title">SKILLS<span aria-hidden="true">.</span></h2>
            <svg className="skills__underline" viewBox="0 0 410 18" aria-hidden="true">
              <path d="M3 13C92 3 184 4 269 9c52 3 97 4 138 0" />
            </svg>
          </div>
          <p className="skills__intro">
            I combine code, design and computer vision to build interactive digital experiences that feel alive.
          </p>
        </header>

        <div className="skills__feature">
          <div className="skills__tools">
            <div className="skills__feature-label mono">
              <span>FEATURED TOOLS</span>
              <span>01 — 06</span>
            </div>
            <div className="skills__tool-strip" aria-label="Featured creative and development tools">
              {tools.map((tool) => (
                <div
                  className="skills__tool-tile"
                  key={tool.name}
                  role="img"
                  aria-label={`${tool.name} logo`}
                  onPointerMove={handleToolPointerMove}
                  onPointerLeave={resetToolTilt}
                >
                  <div className="skills__tool-content">
                    <img
                      src={`/images/skills/${tool.logo}.svg`}
                      alt=""
                      aria-hidden="true"
                      width="54"
                      height="54"
                      loading="lazy"
                      decoding="async"
                    />
                    <span>{tool.name}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="skills__annotation">Always learning. Always building.</p>
          </div>

          <aside className="skills__knowledge" aria-label="Knowledge areas">
            <svg className="skills__orbit" viewBox="0 0 120 90" aria-hidden="true">
              <path d="M20 49c5-25 34-39 62-28 25 10 34 35 17 51-18 17-52 7-63-14-10-19 8-38 28-37 18 1 27 16 21 29" />
              <circle cx="87" cy="24" r="4" />
              <path d="m83 18 4 6 7-1" />
            </svg>
            <ul className="skills__knowledge-stack">
              {knowledgeCards.map((card, index) => (
                <li className={`skills__knowledge-card skills__knowledge-card--${card.tone}`} key={card.label}>
                  <span className="mono">0{index + 1} / FIELD NOTE</span>
                  <strong>{card.label}</strong>
                </li>
              ))}
            </ul>
            <p className="skills__knowledge-note mono">A FEW THINGS ON MY MIND</p>
          </aside>
        </div>

        <div className="skills__categories">
          {categories.map((category) => (
            <article className="skills__category" key={category.name}>
              <div className="skills__category-heading">
                <span className="skills__category-number mono">{category.number}</span>
                <h3>{category.name}</h3>
              </div>
              <ul className="skills__list">
                {category.skills.map((skill) => (
                  <li className="skills__row" key={skill}>
                    <span className="skills__dot" aria-hidden="true" />
                    <span className="skills__name">{skill}</span>
                    <span className="skills__divider" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
