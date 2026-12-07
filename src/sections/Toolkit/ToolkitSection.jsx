import { useEffect, useMemo, useState } from 'react';
import SectionLabel from '../../components/ui/SectionLabel.jsx';
import SkillOrbit from './SkillOrbit.jsx';
import SkillDetailPanel from './SkillDetailPanel.jsx';
import { SKILL_CATEGORIES, SKILLS_DATA, TOOLKIT_CONFIG } from './skillsData.js';
import './ToolkitSection.css';

export default function ToolkitSection() {
  const [selectedId, setSelectedId] = useState('threejs');
  const [hoveredId, setHoveredId] = useState(null);
  const [viewportWidth, setViewportWidth] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth : 1440),
  );
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReducedMotion(mq.matches);

    window.addEventListener('resize', onResize, { passive: true });
    mq.addEventListener?.('change', onMotion);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener?.('change', onMotion);
    };
  }, []);

  const isMobile = viewportWidth <= 768;
  const orbitRadius = viewportWidth <= 1100 ? TOOLKIT_CONFIG.orbitRadius * 0.84 : TOOLKIT_CONFIG.orbitRadius;

  const activeId = hoveredId || selectedId;
  const activeIndex = useMemo(
    () => Math.max(0, SKILLS_DATA.findIndex((s) => s.id === activeId)),
    [activeId],
  );
  const activeSkill = SKILLS_DATA[activeIndex] || SKILLS_DATA[0];

  return (
    <section className="toolkit section-pad" id="skills">
      <div className="toolkit__grid-bg" aria-hidden="true" />
      <div className="section-shell toolkit__inner">
        <SectionLabel number="03" right="INTERACTIVE STACK">TOOLKIT</SectionLabel>

        <div className="toolkit__layout">
          <div className="toolkit__left">
            <h2 className="toolkit__heading reveal">
              TOOLS I<br />
              <span>BUILD WITH.</span>
            </h2>
            <p className="toolkit__subtitle reveal">
              Focused on interactive 3D, intelligent systems, and creative development.
            </p>

            <SkillDetailPanel
              skill={activeSkill}
              index={activeIndex}
              total={SKILLS_DATA.length}
            />

            {/* Accessible HTML & keyboard-focusable index for all skills */}
            <div className="toolkit__categories" role="list" aria-label="Technical skills by category">
              {SKILL_CATEGORIES.map((category) => {
                const items = SKILLS_DATA.filter((s) => s.category === category);
                return (
                  <div className="toolkit__category" key={category} role="listitem">
                    <span className="toolkit__cat-label mono">{category}</span>
                    <div className="toolkit__cat-items">
                      {items.map((skill) => {
                        const isActive = activeId === skill.id;
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            className={`toolkit__tag mono${isActive ? ' is-active' : ''}`}
                            onMouseEnter={() => setHoveredId(skill.id)}
                            onMouseLeave={() => setHoveredId(null)}
                            onFocus={() => setHoveredId(skill.id)}
                            onBlur={() => setHoveredId(null)}
                            onClick={() => setSelectedId(skill.id)}
                            aria-pressed={selectedId === skill.id}
                          >
                            {skill.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="toolkit__right">
            {!isMobile ? (
              <SkillOrbit
                skills={SKILLS_DATA}
                selectedId={selectedId}
                hoveredId={hoveredId}
                orbitRadius={orbitRadius}
                reducedMotion={reducedMotion}
                onHover={setHoveredId}
                onSelect={setSelectedId}
              />
            ) : (
              <div className="toolkit__mobile-cards">
                {SKILL_CATEGORIES.map((category) => {
                  const items = SKILLS_DATA.filter((s) => s.category === category);
                  return (
                    <div className="toolkit__mobile-card" key={category}>
                      <div className="toolkit__mobile-card-head mono">{category}</div>
                      <div className="toolkit__mobile-chips">
                        {items.map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className={`toolkit__chip-3d${selectedId === skill.id ? ' is-selected' : ''}`}
                            onClick={() => setSelectedId(skill.id)}
                            aria-pressed={selectedId === skill.id}
                          >
                            <span className="toolkit-chip-3d__dot" aria-hidden="true" />
                            <span>{skill.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
