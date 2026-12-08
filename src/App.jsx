import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, Asterisk } from 'lucide-react';
import Loader from './sections/Loading/Loader.jsx';
import Navbar from './sections/Navbar/Navbar.jsx';
import Hero from './sections/Landing/Hero.jsx';
import CustomCursor from './components/ui/CustomCursor.jsx';
import SectionLabel from './components/ui/SectionLabel.jsx';
import RubberPortrait from './components/ui/RubberPortrait.tsx';
import ToolkitSection from './sections/Toolkit/ToolkitSection.jsx';

gsap.registerPlugin(ScrollTrigger);

const LOADER_SESSION_KEY = 'rudraksh-portfolio-loader-complete';

const projects = [
  {
    number: '01', name: 'MarketPulse', category: 'FINANCIAL TECHNOLOGY', year: '2026',
    description: 'A trading analytics concept for the Indian market that brings market data, technical indicators and derivatives insights together in one focused workspace.',
    stack: ['REACT', 'FASTAPI', 'DATA VISUALIZATION'], art: 'market', status: 'IN DEVELOPMENT',
  },
  {
    number: '02', name: 'FarmShield AI', category: 'AI / COMPUTER VISION', year: '2026',
    description: 'An AI-powered crop-protection system that explores how computer vision can detect threats to crops from images.',
    stack: ['YOLO11N', 'PYTHON', 'FASTAPI', 'REACT'], art: 'farm', status: 'HACKATHON PROJECT',
  },
  {
    number: '03', name: 'Green Sense', category: 'RENEWABLE ENERGY', year: '2026',
    description: 'A renewable-energy microgrid prototype that explores smarter generation, distribution and sustainability.',
    stack: ['MICROGRID', 'RENEWABLE ENERGY', 'PROTOTYPING'], art: 'green', status: 'PROTOTYPE',
  },
  {
    number: '04', name: 'Customization Studio', category: 'INTERACTIVE WEB', year: '2026',
    description: 'A device-skin customization experience with live previews, theme exploration and a hands-on Pro Mode canvas.',
    stack: ['REACT', 'JAVASCRIPT', 'CSS', 'UI DESIGN'], art: 'studio', status: 'WEB EXPERIENCE',
  },
];

const EXPRESSION_TEXTS = {
  idle: {
    status: 'STATUS: FRIENDLY & CREATIVE ⚡',
    lead: 'Hi, I’m Rudraksh, a Computer Science student who loves turning ideas into products people actually use.',
    p1: 'From web experiences to AI experiments and engineering prototypes, I enjoy working out how things work, finding better ways to build them, and learning something new along the way.',
    p2: 'I care about the details: how a product feels, how an interaction responds, and how technology can turn an idea into something real.',
  },
  stretching: {
    status: 'STATUS: BEING STRETCHED TO THE LIMIT! 😱',
    lead: "Woah there! You're pulling my avatar all over the screen! 😱",
    p1: 'Hold on tightly or release to watch elasticity, rubber physics, and animated reactions spring into action!',
    p2: 'Interactive WebGL mesh deformation at work — pulling vertices in real time!',
  },
  angry: {
    status: 'STATUS: ANGRY CHIBI MODE ACTIVATED 😤💢',
    lead: 'Okay, who gave you permission to stretch my face like bubblegum?! 😤',
    p1: 'I was trying to present a clean, professional engineering portfolio here! Now look at me, steam is literally blowing out of my ears.',
    p2: "Don't worry though — even when angry, I still care deeply about building great products with smooth interactions!",
  },
  crying: {
    status: 'STATUS: DRAMATIC SNIFFLES & TEARS 😭💦',
    lead: 'Waaaaah! Why would you stretch my avatar so hard?! 😭',
    p1: 'I was just minding my own business building web experiences and AI prototypes, and now my face feels like stretched pizza dough...',
    p2: 'I need a minute to dry my tears... but hey, at least the tear animation turned out pretty cool!',
  },
  funny: {
    status: 'STATUS: DIZZY & CONFUSED 😵‍💫⭐',
    lead: 'Whoooooops! My head is spinning in full 360 degrees! 😵‍💫',
    p1: "The rubber physics calculations went wild and now I'm seeing cartoon stars orbiting around my head!",
    p2: 'Interactive experiences are all about delight and playfulness — turning standard web pages into memorable moments.',
  },
};

function About() {
  const [expression, setExpression] = useState('idle');

  const currentCopy = EXPRESSION_TEXTS[expression] || EXPRESSION_TEXTS.idle;

  return (
    <section className="about section-pad" id="about">
      <div className="section-shell">
        <SectionLabel number="01" right="A LITTLE ABOUT ME">THE HUMAN BEHIND THE SCREEN</SectionLabel>
        <div className="about__grid">
          <div className="about-visual reveal">
            <RubberPortrait
              src="/images/rudy-chibi-avatar.jpg"
              alt="Rudraksh, developer and creative technologist"
              className="about-rubber-portrait"
              expression={expression}
              onExpressionChange={setExpression}
            />
          </div>
          <div className="about__copy reveal">
            <div className={`about__status-badge mood--${expression}`}>
              <span className="about__status-dot" />
              <span className="mono">{currentCopy.status}</span>
            </div>
            <p className="about__lead keyframe-fade-in" key={`lead-${expression}`}>
              {currentCopy.lead}
            </p>
            <p className="keyframe-fade-in" key={`p1-${expression}`}>
              {currentCopy.p1}
            </p>
            <p className="keyframe-fade-in" key={`p2-${expression}`}>
              {currentCopy.p2}
            </p>
            <a className="text-link" href="#work">A FEW THINGS I'VE BUILT <ArrowUpRight size={16} /></a>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProjectArt({ type }) {
  if (type === 'market') return <div className="project-art project-art--market"><div className="market-top mono"><span>MARKET / PULSE</span><span>LIVE FEED — CONCEPT</span></div><div className="market-value">NIFTY<span>50</span></div><div className="market-chart"><svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 118 L40 105 L73 112 L106 73 L139 87 L173 48 L205 72 L239 66 L272 94 L305 57 L338 64 L371 30 L405 47 L438 22 L471 45 L505 17 L540 34 L570 10 L600 18" fill="none" stroke="currentColor" strokeWidth="3" /></svg></div><div className="market-bottom mono"><span>TECHNICAL ANALYTICS</span><span>▲ +1.28%</span></div></div>;
  if (type === 'farm') return <div className="project-art project-art--farm"><div className="farm-scan"><div className="farm-leaf">✳</div><div className="scan-corners" /></div><div className="farm-label mono"><span>VISION MODEL / 11N</span><span>OBJECT DETECTED</span></div><div className="farm-bottom">FASAL<span>RAKSHA</span></div></div>;
  if (type === 'green') return <div className="project-art project-art--green"><div className="green-sun" /><div className="green-lines"><i /><i /><i /><i /><i /></div><div className="green-label mono">ENERGY / IN BALANCE</div><div className="green-word">GREEN<br /><i>SENSE.</i></div></div>;
  return <div className="project-art project-art--studio"><div className="studio-swatch studio-swatch--one" /><div className="studio-swatch studio-swatch--two" /><div className="studio-swatch studio-swatch--three" /><div className="studio-device"><div className="studio-device__screen"><span>MAKE IT</span><b>YOURS.</b></div></div><div className="studio-label mono">PERSONALIZE / PLAY / CREATE</div></div>;
}

function Work() {
  return (
    <section className="work section-shell section-pad" id="work">
      <SectionLabel number="02" right="SELECTED EXPERIMENTS">A FEW THINGS I'VE MADE</SectionLabel>
      <div className="work__intro"><h2 className="work__headline reveal">SELECTED<br /><span>WORK</span><i>↘</i></h2><p className="work__note reveal">A collection of ideas, experiments and projects, each one a chance to learn, build and push a little further.</p></div>
      <div className="project-list" id="projects">
        {projects.map((project) => (
          <article className="project-card reveal" key={project.number}>
            <div className="project-card__top mono"><span>{project.number} / {project.category}</span><span>{project.year} <ArrowUpRight size={14} /></span></div>
            <ProjectArt type={project.art} />
            <div className="project-card__details">
              <div><div className="project-status mono">{project.status}</div><h3>{project.name}</h3><p>{project.description}</p></div>
              <div className="project-card__stack">{project.stack.map((tag) => <span className="mono" key={tag}>{tag}</span>)}</div>
            </div>
          </article>
        ))}
      </div>
      <div className="work__end mono"><span>MORE IDEAS LOADING...</span><Asterisk size={18} /></div>
    </section>
  );
}

function Journey() {
  const milestones = [
    ['2026', 'CASEQUEST — NATIONAL FINALIST', 'E-Summit ’26 · E-Cell, IIT Roorkee'],
    ['2026', 'SMART INDIA HACKATHON — 1ST PRIZE', 'Inter-level competition'],
    ['2026', 'TETRATHON — 9TH RANK', 'Indo-French AI Innovation Sprint'],
    ['2026', 'BHARATIYA ANTARIKSH HACKATHON', 'Participant · ISRO'],
  ];
  return (
    <section className="journey section-shell section-pad" id="research">
      <SectionLabel number="03" right="MILESTONES & MOMENTS">THE JOURNEY SO FAR</SectionLabel>
      <div className="journey__heading" id="experience"><h2 className="reveal">ALWAYS IN<br /><span>PROGRESS.</span></h2><p className="reveal">Not a finish line, just proof that curiosity can take you places.</p></div>
      <div className="timeline" id="achievements">{milestones.map(([year, title, detail], index) => <div className="timeline__item reveal" key={title}><span className="timeline__year mono">{year} / 0{index + 1}</span><div className="timeline__content"><h3>{title}</h3><p>{detail}</p></div><Asterisk size={18} /></div>)}</div>
      <div className="journey__quote reveal" id="certifications"><span className="mono">A PERSONAL RULE / 001</span><p>Stay curious.<br /><em>Build the thing.</em><br />Learn from it.</p></div>
    </section>
  );
}

function GithubIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function Contact() {
  return (
    <footer className="contact section-shell" id="contact">
      <SectionLabel number="04" right="THE NEXT CHAPTER STARTS HERE">HAVE SOMETHING IN MIND?</SectionLabel>
      <div className="contact__main"><p className="mono">OPEN TO COLLABORATIONS / IDEAS / CONVERSATIONS</p><a href="mailto:YOUR_EMAIL@example.com" className="contact__title">LET'S<br /><span>TALK</span><i><ArrowUpRight size={64} strokeWidth={1.1} /></i></a></div>
      <div className="contact__bottom"><div className="contact__socials"><a href="https://github.com/" target="_blank" rel="noreferrer"><GithubIcon size={17} /> GITHUB <ArrowUpRight size={13} /></a><a href="https://www.linkedin.com/" target="_blank" rel="noreferrer"><LinkedinIcon size={17} /> LINKEDIN <ArrowUpRight size={13} /></a><a href="mailto:YOUR_EMAIL@example.com">EMAIL <ArrowUpRight size={13} /></a></div><div className="contact__credit mono"><span>DESIGNED & BUILT WITH CURIOSITY.</span><span>© RUDRAKSH 2026</span><a href="#home">BACK TO TOP ↑</a></div></div>
    </footer>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const finishLoading = useCallback(() => {
    try {
      window.sessionStorage.setItem(LOADER_SESSION_KEY, 'true');
    } catch (error) {
      console.error('Unable to save the portfolio loader session flag.', error);
    }
    setLoading(false);
  }, []);

  useLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(LOADER_SESSION_KEY) === 'true') {
        setLoading(false);
      }
    } catch (error) {
      console.error('Unable to read the portfolio loader session flag.', error);
    }
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (loading) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal').forEach((element) => {
        gsap.fromTo(element, { y: 34, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.85, ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        });
      });
    });
    return () => ctx.revert();
  }, [loading]);

  return (
    <>
      {loading && <Loader onDone={finishLoading} />}
      <CustomCursor />
      <div className="site-grain" aria-hidden="true" />
      <Navbar />
      <main>
        <Hero isReady={!loading} />
        <About />
        <ToolkitSection />
        <Work />
        <Journey />
      </main>
      <Contact />
      <div className="fixed-note mono"><span>R / PORTFOLIO</span><span>SCROLL TO EXPLORE ↓</span></div>
    </>
  );
}
