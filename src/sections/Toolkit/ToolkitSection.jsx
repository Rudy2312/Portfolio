import { useEffect, useMemo, useState } from 'react';
import SectionLabel from '../../components/ui/SectionLabel.jsx';
import SkillGroup from './SkillGroup.jsx';
import SkillDetailPanel from './SkillDetailPanel.jsx';
import ToolkitWireframe from './ToolkitWireframe.jsx';
import { SKILL_CATEGORIES, SKILLS_DATA } from './skillsData.js';
import './ToolkitSection.css';

export default function ToolkitSection() {
  const [selectedId, setSelectedId] = useState('react');
  const [hoveredId, setHoveredId] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onMotion);
    return () => mq.removeEventListener?.('change', onMotion);
  }, []);

  const activeId = hoveredId || selectedId;
  const activeIndex = useMemo(
    () => Math.max(0, SKILLS_DATA.findIndex((s) => s.id === activeId)),
    [activeId],
  );
  const activeSkill = SKILLS_DATA[activeIndex] || SKILLS_DATA[0];

  return (
    <section className="toolkit section-pad" id="skills">
      <div className="section-shell toolkit__inner">
        <SectionLabel number="03" right="TECHNICAL STACK">TOOLKIT</SectionLabel>

        <div className="toolkit__header">
          <div className="toolkit__intro">
            <h2 className="toolkit__heading reveal">Tools I build with</h2>
            <p className="toolkit__subtitle reveal">
              Focused on interactive 3D, intelligent systems, and creative development.
            </p>
          </div>

          <ToolkitWireframe reducedMotion={reducedMotion} />
        </div>

        <div className="toolkit__body">
          <div className="toolkit__groups" role="list" aria-label="Technical skills by category">
            {SKILL_CATEGORIES.map((cat) => (
              <SkillGroup
                key={cat.id}
                number={cat.number}
                label={cat.label}
                skills={SKILLS_DATA.filter((s) => s.category === cat.id)}
                activeId={activeId}
                selectedId={selectedId}
                onHover={setHoveredId}
                onSelect={setSelectedId}
              />
            ))}
          </div>

          <div className="toolkit__aside">
            <SkillDetailPanel
              skill={activeSkill}
              index={activeIndex}
              total={SKILLS_DATA.length}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
