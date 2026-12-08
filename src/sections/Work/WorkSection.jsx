import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionLabel from '../../components/ui/SectionLabel.jsx';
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
    id: 'tetra038',
    name: 'Tetra038',
    category: 'Artificial Intelligence · Innovation Sprint',
    year: '2026',
    status: '9th Rank · Tetrathon',
    role: 'AI & Product',
    description:
      'Conceived, built and pitched against the clock at Tetrathon, the Indo-French AI Innovation Sprint. An AI-driven solution shaped under real constraints, which went on to rank ninth in the competition.',
    tags: ['Artificial Intelligence', 'Python', 'Rapid Prototyping', 'Pitching'],
    repo: `${GITHUB_PROFILE}/Tetra038`,
    art: 'tetra',
  },
  {
    id: 'kanadshield',
    name: 'KanadShield',
    category: 'AI · Computer Vision',
    year: '2026',
    status: 'Hackathon Project',
    role: 'Full-Stack & ML',
    description:
      'An AI-powered crop-protection system that uses computer vision to identify threats to crops from a single photograph, placing early, actionable warning directly in the hands of farmers.',
    tags: ['YOLO11n', 'Python', 'FastAPI', 'React'],
    repo: `${GITHUB_PROFILE}/KanadShield`,
    art: 'kanad',
  },
  {
    id: 'suraksha',
    name: 'Suraksha',
    category: 'Cybersecurity · Data Visualisation',
    year: '2026',
    status: 'Web Application',
    role: 'Design & Development',
    description:
      'An interactive security dashboard that simulates cyber-attacks as they unfold, distilling complex threat activity into clear, legible insight that people can act upon.',
    tags: ['Cybersecurity', 'Dashboard', 'Data Visualisation', 'React'],
    repo: `${GITHUB_PROFILE}/Suraksha`,
    art: 'suraksha',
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
        <span className="case-art__label mono">AI SPRINT / RANK 09</span>
        <span className="case-art__word">TETRA<em>038</em></span>
      </div>
    );
  }
  if (type === 'kanad') {
    return (
      <div className="case-art case-art--kanad">
        <div className="kanad-frame">
          <svg className="kanad-leaf" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 8 C80 28 84 62 50 92 C16 62 20 28 50 8 Z" fill="currentColor" />
            <path d="M50 18 L50 86 M50 40 L36 30 M50 54 L66 42 M50 68 L38 60" stroke="#c7ef9c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
          <span className="kanad-scan" />
          <span className="kanad-corners" />
        </div>
        <span className="case-art__label mono">VISION MODEL / THREAT DETECTED</span>
        <span className="case-art__word">KANAD<em>SHIELD</em></span>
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

function CaseStudy({ project, index }) {
  const mediaRef = useRef(null);

  const trackCursor = (event) => {
    const media = mediaRef.current;
    if (!media) return;
    const rect = media.getBoundingClientRect();
    media.style.setProperty('--cx', `${event.clientX - rect.left}px`);
    media.style.setProperty('--cy', `${event.clientY - rect.top}px`);
  };

  return (
    <article className={`case reveal${index % 2 ? ' case--flip' : ''}`}>
      <a
        ref={mediaRef}
        className="case__media"
        href={project.repo}
        target="_blank"
        rel="noreferrer"
        onMouseMove={trackCursor}
        aria-label={`Open the ${project.name} repository on GitHub`}
      >
        <CaseArt type={project.art} name={project.name} />
        <span className="case__cursor mono" aria-hidden="true">VIEW REPO <ArrowUpRight size={13} /></span>
      </a>

      <div className="case__body">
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

        <a className="case__repo mono" href={project.repo} target="_blank" rel="noreferrer">
          <span>EXPLORE THE REPOSITORY</span>
          <i><ArrowUpRight size={16} /></i>
        </a>
      </div>
    </article>
  );
}

const LAB_WORDS = ['EXPERIMENTS', 'PROTOTYPES', 'PRODUCTS', 'IDEAS', 'OPEN SOURCE', 'HACKATHONS'];

export default function WorkSection() {
  return (
    <section className="work section-shell section-pad" id="work">
      <SectionLabel number="02" right="[ CASE STUDIES ]">A FEW THINGS I'VE MADE</SectionLabel>

      <header className="work-head">
        <h2 className="work-head__title reveal">
          FEATURED
          <br />
          <span>PROJECTS<b>.</b></span>
          <sup className="mono">({String(projects.length).padStart(2, '0')})</sup>
        </h2>
        <p className="work-head__note reveal">
          A curated selection of products, prototypes and experiments. Each one began with a real problem
          and ended as something that works, with every line of code open to explore.
        </p>
      </header>

      <div className="case-list" id="projects">
        {projects.map((project, index) => (
          <CaseStudy project={project} index={index} key={project.id} />
        ))}
      </div>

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
