import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, Asterisk } from 'lucide-react';
import Loader from './sections/Loading/Loader.jsx';
import Navbar from './sections/Navbar/Navbar.jsx';
import Hero from './sections/Landing/Hero.jsx';
import SectionLabel from './components/ui/SectionLabel.jsx';
import RubberPortrait from './components/ui/RubberPortrait.tsx';
import FlowArt, { FlowSection } from './components/ui/StoryScroll.jsx';
import ToolkitSection from './sections/Toolkit/ToolkitSection.jsx';
import WorkSection from './sections/Work/WorkSection.jsx';
import Contact from './sections/Contact/Contact.jsx';

gsap.registerPlugin(ScrollTrigger);

const LOADER_SESSION_KEY = 'rudraksh-portfolio-loader-complete';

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
      <div className="site-grain" aria-hidden="true" />
      <Navbar />
      <FlowArt>
        <FlowSection aria-label="Home">
          <Hero isReady={!loading} />
        </FlowSection>
        <FlowSection aria-label="About">
          <About />
        </FlowSection>
        <FlowSection aria-label="Toolkit">
          <ToolkitSection />
        </FlowSection>
        <FlowSection aria-label="Work">
          <WorkSection />
        </FlowSection>
        <FlowSection aria-label="Journey">
          <Journey />
        </FlowSection>
      </FlowArt>
      <Contact />
    </>
  );
}
