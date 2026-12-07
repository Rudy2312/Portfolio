export default function SkillItem({
  skill,
  isActive,
  isSelected,
  onHover,
  onSelect,
}) {
  return (
    <button
      type="button"
      className={`toolkit-item${isActive ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}`}
      onMouseEnter={() => onHover(skill.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(skill.id)}
      onBlur={() => onHover(null)}
      onClick={() => onSelect(skill.id)}
      aria-pressed={isSelected}
    >
      <span className="toolkit-item__dot" aria-hidden="true" />
      <span className="toolkit-item__name">{skill.name}</span>
    </button>
  );
}
