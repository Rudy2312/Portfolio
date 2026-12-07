export default function SkillDetailPanel({ skill, index, total }) {
  if (!skill) return null;

  return (
    <aside className="toolkit-detail" aria-live="polite">
      <div className="toolkit-detail__top mono">
        <span className="toolkit-detail__status">
          <span className="toolkit-detail__dot" aria-hidden="true" />
          {skill.category}
        </span>
        <span>
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>

      <h3 className="toolkit-detail__name">{skill.name}</h3>
      <p className="toolkit-detail__desc">{skill.description}</p>
    </aside>
  );
}
