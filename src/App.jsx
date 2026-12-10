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
import RubberPortrait, { PORTRAIT_LINES } from './components/ui/RubberPortrait.tsx';
import ToolkitSection from './sections/Toolkit/ToolkitSection.jsx';
import WorkSection from './sections/Work/WorkSection.jsx';
import Contact from './sections/Contact/Contact.jsx';
import FooterSection from './components/FooterSection.tsx';

gsap.registerPlugin(ScrollTrigger);

const LOADER_SESSION_KEY = 'rudraksh-portfolio-loader-complete';

const ABOUT_STRENGTHS = ['REACT', 'FRONT-END & UI', 'FASTAPI / PYTHON', 'AI & COMPUTER VISION', 'RAPID PROTOTYPING'];

function About() {
  const [punchLine, setPunchLine] = useState(PORTRAIT_LINES.neutral);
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
              onLineChange={setPunchLine}
            />
          </div>
          <div className="about__copy reveal">
            <div className="about__eyebrow mono">
              <span className="about__eyebrow-dot" />
              CS STUDENT · DEVELOPER
            </div>
            <p className="about__lead">
              Hi, I’m Rudraksh. I build <em>web products</em> and <em>AI tools</em> that people actually use.
            </p>
            <p className="about__punch" aria-live="polite" aria-atomic="true">
              <span className="about__punch-text" key={punchLine}>{punchLine}</span>
            </p>
            <div className="about__strengths" aria-label="Core strengths">
              {ABOUT_STRENGTHS.map((item) => <span key={item}>{item}</span>)}
            </div>
            <a className="text-link" href="#work">SEE WHAT I'VE BUILT <ArrowUpRight size={16} /></a>
          </div>
        </div>
      </div>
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
        <WorkSection />
        <Journey />
      </main>
      <Contact />
      <FooterSection />
      <div className="fixed-note mono"><span>R / PORTFOLIO</span><span>SCROLL TO EXPLORE ↓</span></div>
    </>
  );
}
