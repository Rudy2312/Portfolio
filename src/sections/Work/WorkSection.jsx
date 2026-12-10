import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionLabel from '../../components/ui/SectionLabel.jsx';
import CardSwap, { Card } from '../../components/ui/CardSwap/CardSwap.jsx';
import SlideCommit from '../../components/ui/SlideCommit/SlideCommit.jsx';
import AnimatedContent from '../../components/ui/AnimatedContent.jsx';
import './WorkSection.css';

export const GITHUB_PROFILE = 'https://github.com/Rudy2312';

/*
 * Edit project copy, tags and repository links here.
 * `repo` should be the exact GitHub URL of each repository.
 */
const projects = [
  {
    id: 'roshani',
    name: 'Roshani',
    category: 'Renewable Energy · Microgrid',
    year: '2026',
    status: 'Prototype',
    role: 'Engineering & Build',
    description:
      'A renewable-energy microgrid prototype that rethinks how clean power is generated, balanced and distributed, engineered with sustainability as a first principle rather than an afterthought.',
    tags: ['Microgrid', 'Renewable Energy', 'Systems Design', 'Prototyping'],
    repo: `${GITHUB_PROFILE}/Roshani`,
    art: 'roshani',
  },
  {
    id: 'fasalraksha',
    name: 'FasalRaksha',
    category: 'AI · Computer Vision · AgriTech',
    year: '2026',
    status: '9th Rank · Tetrathon',
    role: 'YOLO & Product',
    description:
      'FasalRaksha is an AI-powered, non-invasive crop-protection platform built for real-time animal intrusion monitoring. I prioritized the YOLO animal detection experience: live webcam tracking, bounding-box overlays, species and confidence recognition, estimated distance and risk assessment, followed by intelligent LED, sound or water-spray recommendations.',
    tags: ['YOLO', 'Computer Vision', 'React', 'TensorFlow.js', 'AgriTech'],
    repo: 'https://github.com/Dishti-ec/TETRA038',
    art: 'tetra',
  },
  {
    id: 'vriddhaksha',
    name: 'VRIDDHAKSHA',
    category: 'Ahmedabad Cybersecurity Hackathon',
    year: '2026',
    status: 'Hackathon Project',
    role: 'Frontend & Product',
    description:
      'A cyber-safety platform designed to help people—especially older adults—recognize and respond to online fraud. It brings together scam-detection demos, cybercrime reporting, case tracking, emergency support, family safety tools, and fraud-awareness resources.',
    tags: ['React', 'TypeScript', 'Cyber Safety', 'Scam Detection', 'Case Tracking'],
    repo: 'https://github.com/Dishti-ec/Kanadshield',
    art: 'vriddhaksha',
  },
  {
    id: 'custom-blossom',
    name: 'Custom Blossom',
    category: 'Web Personalization · Academic Project',
    year: '2026',
    status: 'Educational Prototype',
    role: 'Full-Stack & UI',
    description:
      'A college group project for Tinkering and Mentoring that makes everyday tech accessories personal. Custom Blossom combines a responsive storefront, live design previews, theme and text customization, and an Express/MongoDB commerce backend.',
    tags: ['React', 'Node.js', 'Express', 'MongoDB', 'Firebase'],
    repo: 'https://github.com/Rudy2312/Custom-Blossom-',
    art: 'blossom',
  },
];

function CaseArt({ type, name }) {
  if (type === 'roshani') {
    return (
      <div className="case-art case-art--roshani">
        <div className="roshani-rings"><i /><i /><i /><i /></div>
        <div className="roshani-sun" />
        <div className="roshani-grid" />
        <span className="case-art__label mono">ENERGY / IN BALANCE</span>
        <span className="case-art__word">{name}</span>
      </div>
    );
  }
  if (type === 'tetra') {
    return (
      <div className="case-art case-art--tetra">
        <svg className="tetra-shape" viewBox="0 0 200 200" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            <path d="M100 22 L172 150 L28 150 Z" />
            <path d="M100 22 L112 118 M172 150 L112 118 M28 150 L112 118" strokeDasharray="3 4" />
          </g>
          <g fill="currentColor">
            <circle cx="100" cy="22" r="3.2" /><circle cx="172" cy="150" r="3.2" />
            <circle cx="28" cy="150" r="3.2" /><circle cx="112" cy="118" r="3.2" />
          </g>
        </svg>
        <span className="case-art__label mono">YOLO DETECTOR / LIVE MONITORING</span>
        <span className="case-art__word">FASAL<em>RAKSHA</em></span>
      </div>
    );
  }
  if (type === 'vriddhaksha') {
    return (
      <div className="case-art case-art--vriddhaksha">
        <div className="cyber-shield-frame">
          <svg className="cyber-shield" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 8 84 22v25c0 22-13 37-34 47C29 84 16 69 16 47V22L50 8Z" fill="currentColor" />
            <path d="m35 50 10 10 21-23" stroke="#c5e1ff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="cyber-scan" />
          <span className="cyber-corners" />
        </div>
        <span className="case-art__label mono">CYBER SAFETY / FRAUD PROTECTION</span>
        <span className="case-art__word">VRIDDHA<em>KSHA</em></span>
      </div>
    );
  }
  if (type === 'blossom') {
    return (
      <div className="case-art case-art--blossom">
        <div className="blossom-mark" aria-hidden="true">
          <i /><i /><i /><i /><i /><b />
        </div>
        <span className="case-art__label mono">DESIGN / PERSONALIZE / PREVIEW</span>
        <span className="case-art__word">CUSTOM<em>BLOSSOM</em></span>
      </div>
    );
  }
  return (
    <div className="case-art case-art--suraksha">
      <div className="radar">
        <i className="radar__ring" /><i className="radar__ring" /><i className="radar__ring" />
        <i className="radar__sweep" />
        <i className="radar__blip" /><i className="radar__blip" /><i className="radar__blip" />
      </div>
      <span className="case-art__label mono">THREAT MAP / LIVE SIMULATION</span>
      <span className="case-art__word">{name}</span>
    </div>
  );
}

function ProjectDetails({ project, index, total }) {
  return (
    <div className="case__body swap-details" key={project.id}>
      <div className="case__index">
        <span className="case__number">{String(index + 1).padStart(2, '0')}</span>
        <span className="mono">{project.category.toUpperCase()}</span>
      </div>

      <h3 className="case__title">{project.name}<span>.</span></h3>
      <p className="case__description">{project.description}</p>
      <p className="case__tags mono">{project.tags.join(', ').toUpperCase()}</p>

      <dl className="case__meta">
        <div><dt className="mono">YEAR</dt><dd>{project.year}</dd></div>
        <div><dt className="mono">ROLE</dt><dd>{project.role}</dd></div>
        <div><dt className="mono">STATUS</dt><dd>{project.status}</dd></div>
      </dl>

      <div className="swap-actions">
        <SlideCommit
          className="swap-slide"
          label="Slide to open repository"
          doneLabel="Opening GitHub"
          errorLabel="Couldn't open"
          width={300}
          height={56}
          radius={28}
          trackColor="#181818"
          handleColor="#b7fa65"
          successColor="#f4f2eb"
          holdMs={1800}
          onConfirm={() => {
            window.location.href = project.repo;
          }}
        />
        <div className="swap-nav" role="group" aria-label="Browse projects">
          <span className="mono swap-nav__count">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  );
}

function ProjectStack() {
  const swapRef = useRef(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  const handleChange = (index) => {
    activeRef.current = index;
    setActive(index);
  };

  // Clicking a card behind brings it to the front; clicking the front card opens its repo in current tab.
  const handleCardClick = (index) => {
    if (index === activeRef.current) {
      window.location.href = projects[index].repo;
    }
  };

  return (
    <AnimatedContent className="swap-stage" id="projects" distance={80} duration={1} blur={8} threshold={0.12}>
      <div className="swap-info">
        <ProjectDetails project={projects[active]} index={active} total={projects.length} />
        <div className="swap-controls">
          <span className="mono swap-hint">DRAG, CLICK OR USE ARROWS</span>
        </div>
      </div>

      <div className="swap-cards">
        <CardSwap
          ref={swapRef}
          width={460}
          height={340}
          delay={5000}
          cardDistance={56}
          verticalDistance={64}
          onChange={handleChange}
          onCardClick={handleCardClick}
        >
          {projects.map((project) => (
            <Card key={project.id} className="swap-card">
              <CaseArt type={project.art} name={project.name} />
            </Card>
          ))}
        </CardSwap>
      </div>
    </AnimatedContent>
  );
}

const LAB_WORDS = ['EXPERIMENTS', 'PROTOTYPES', 'PRODUCTS', 'IDEAS', 'OPEN SOURCE', 'HACKATHONS'];

export default function WorkSection() {
  return (
    <section className="work section-shell section-pad" id="work">
      <SectionLabel number="02" right="[ CASE STUDIES ]">A FEW THINGS I'VE MADE</SectionLabel>

      <AnimatedContent className="work-head" distance={60} duration={0.9} stagger={0.12} threshold={0.15}>
        <h2 className="work-head__title">
          FEATURED
          <br />
          <span>PROJECTS<b>.</b></span>
          <sup className="mono">({String(projects.length).padStart(2, '0')})</sup>
        </h2>
        <p className="work-head__note">
          A curated selection of products, prototypes and experiments. Each one began with a real problem
          and ended as something that works, with every line of code open to explore.
        </p>
      </AnimatedContent>

      <ProjectStack />

      <div className="work-more reveal">
        <div className="work-more__marquee mono" aria-hidden="true">
          <div>
            {[...LAB_WORDS, ...LAB_WORDS].map((word, i) => <span key={`${word}-${i}`}>{word} <b>✳</b></span>)}
          </div>
        </div>
        <div className="work-more__body">
          <p className="mono">CURRENTLY IN THE LAB</p>
          <h3 className="work-more__title">MANY MORE<br /><span>TO COME.</span></h3>
          <p className="work-more__note">
            New ideas are always taking shape. Follow along on GitHub to see what is being built next.
          </p>
          <a className="case__repo mono" href={GITHUB_PROFILE} target="_blank" rel="noreferrer">
            <span>FOLLOW THE WORK ON GITHUB</span>
            <i><ArrowUpRight size={16} /></i>
          </a>
        </div>
      </div>
    </section>
  );
}
