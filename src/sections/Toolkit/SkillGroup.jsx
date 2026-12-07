import SkillItem from './SkillItem.jsx';

export default function SkillGroup({
  number,
  label,
  skills,
  activeId,
  selectedId,
  onHover,
  onSelect,
}) {
  return (
    <div className="toolkit-group" role="listitem">
      <div className="toolkit-group__meta mono">
        <span className="toolkit-group__num">{number}</span>
        <span>{label}</span>
      </div>

      <div className="toolkit-group__items">
        {skills.map((skill) => (
          <SkillItem
            key={skill.id}
            skill={skill}
            isActive={activeId === skill.id}
            isSelected={selectedId === skill.id}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
