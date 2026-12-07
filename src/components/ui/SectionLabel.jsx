export default function SectionLabel({ number, children, right }) {
  return (
    <div className="section-label mono">
      <span><i>{number}</i> / {children}</span>
      {right && <span className="section-label__right">{right}</span>}
    </div>
  );
}
